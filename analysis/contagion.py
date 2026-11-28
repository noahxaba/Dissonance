# Hi!ckathon 2026 - Team 57 - parliament to social media contagion analysis
# Copyright (C) 2026 Team 57, Hi!PARIS Hi!ckathon 2026
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU Lesser General Public License as published by the Free
# Software Foundation, either version 3 of the License, or (at your option) any
# later version. It is distributed WITHOUT ANY WARRANTY. See
# <https://www.gnu.org/licenses/>.
"""Does tension in parliament spread to social media?

Question: when the emotional tension of parliamentary speeches rises on a theme,
does it also rise in public posts on the same theme, and with what delay?

Steps
1. One "ruler" (TF-IDF + Ridge, trained only on parliament speeches and their
   true labels, no pre-trained model) scores valence and arousal of every text,
   so parliament and social posts sit on the SAME scale.
2. Each text gets a theme (column or keyword list) and, if dated, a period.
3. Texts are aggregated into cells (country x theme [x period]). A cell's tension
   index = share of texts that are both negative and agitated.
4. Cross-section (no dates needed): are the themes that are tense in a parliament
   also the tense ones online in that country? Spearman, permutation p-value.
5. Time (dates needed): lagged correlation of the two tension series, per country,
   with a circular-shift permutation test and Benjamini-Hochberg correction.
6. Placebos: mismatched themes and shuffled periods should show nothing.

Only aggregates are produced: no person is ever identified.

Usage
    python contagion.py --inspect path/to/file.csv   # look at the real columns first
    python contagion.py --demo                       # synthetic data with a planted effect
    python contagion.py --data-dir /path/to/data     # real run (edit config_contagion.py)
    python contagion.py --data-dir ... --nrows 10000 # quick run
"""
import argparse
import json
import os
import sys

import numpy as np
import pandas as pd
from scipy.stats import spearmanr
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import Ridge
from sklearn.model_selection import KFold

import config_contagion as C


def log(msg):
    print(f"[contagion] {msg}", flush=True)


# ============================================================ 0. inspect
def inspect_file(path, n=5):
    """Print the columns of a CSV and guess which ones hold dates, countries or text."""
    head = pd.read_csv(path, nrows=200)
    print(f"{path}: {head.shape[1]} columns")
    hints = ("date", "time", "year", "month", "parl", "chamber", "country", "lang",
             "source", "house", "text", "theme", "topic", "id", "session")
    for col in head.columns:
        if any(h in col.lower() for h in hints) or not pd.api.types.is_numeric_dtype(head[col]):
            sample = head[col].dropna().astype(str).head(3).str.slice(0, 60).tolist()
            print(f"  {col!r:40} {str(head[col].dtype):8} {sample}")
    print(f"(numeric columns: {sum(pd.api.types.is_numeric_dtype(head[c]) for c in head.columns)})")


# ============================================================ 1. loading
def _read(path, cols, nrows):
    header = pd.read_csv(path, nrows=0).columns
    missing = [c for c in cols if c not in header]
    if missing:
        sys.exit(f"Columns {missing} not in {path}. Run --inspect and fix config_contagion.py")
    return pd.read_csv(path, usecols=cols, nrows=nrows)


def load_parliament(data_dir, nrows):
    cols = [c for c in [C.PARL_ID_COL, C.PARL_COUNTRY_COL, C.PARL_DATE_COL,
                        C.PARL_TEXT_COL, C.PARL_THEME_COL] if c]
    if not C.PARL_LABELS_FILE:
        cols += C.TARGETS
    df = _read(os.path.join(data_dir, C.PARL_FILE), list(dict.fromkeys(cols)), nrows)
    if C.PARL_LABELS_FILE:
        y = pd.read_csv(os.path.join(data_dir, C.PARL_LABELS_FILE))
        df = df.merge(y[[C.PARL_ID_COL] + C.TARGETS], on=C.PARL_ID_COL, how="inner")
    return standardise(df, C.PARL_COUNTRY_COL, C.PARL_DATE_COL, C.PARL_TEXT_COL, C.PARL_THEME_COL)


def load_social(data_dir, nrows):
    score_cols = list((C.SOCIAL_SCORE_COLS or {}).values())
    cols = [c for c in [C.SOCIAL_COUNTRY_COL, C.SOCIAL_DATE_COL, C.SOCIAL_TEXT_COL,
                        C.SOCIAL_THEME_COL] if c] + score_cols
    df = _read(os.path.join(data_dir, C.SOCIAL_FILE), list(dict.fromkeys(cols)), nrows)
    df = df.rename(columns={v: k for k, v in (C.SOCIAL_SCORE_COLS or {}).items()})
    return standardise(df, C.SOCIAL_COUNTRY_COL, C.SOCIAL_DATE_COL, C.SOCIAL_TEXT_COL, C.SOCIAL_THEME_COL)


def standardise(df, country_col, date_col, text_col, theme_col):
    """Rename to common names: country, date, text, theme."""
    out = df.rename(columns={country_col: "country", text_col: "text"})
    out["country"] = out["country"].map(lambda v: C.COUNTRY_MAP.get(v, v)).astype(str)
    out["text"] = out["text"].fillna("").astype(str)
    if date_col:
        out["date"] = pd.to_datetime(out[date_col], errors="coerce")
        bad = out["date"].isna().mean()
        if bad > 0.05:
            log(f"warning: {bad:.0%} of dates could not be read")
    if theme_col:
        out["theme"] = out[theme_col].astype(str)
    return out


# ============================================================ 2. the common ruler
def make_ruler():
    return TfidfVectorizer(ngram_range=(1, 2), max_features=50_000, min_df=3,
                           max_df=0.95, sublinear_tf=True, lowercase=True)


def fit_ruler(parl, social, out_dir):
    """Train TF-IDF + Ridge on parliament text, score parliament (out-of-fold) and social posts.

    Also writes the ruler's error per country: if it is much worse in one parliament,
    comparisons involving that country are less trustworthy (the bias check of idea 3).
    """
    report = []
    kf = KFold(n_splits=5, shuffle=True, random_state=C.SEED)
    for target in C.TARGETS:
        y = parl[target].values
        oof = np.zeros(len(parl))
        for tr, va in kf.split(parl):
            vec = make_ruler()
            Xtr = vec.fit_transform(parl["text"].iloc[tr])
            model = Ridge(alpha=3.0).fit(Xtr, y[tr])
            oof[va] = model.predict(vec.transform(parl["text"].iloc[va]))
        parl[f"{target}_ruler"] = oof
        for country, g in parl.groupby("country"):
            err = g[f"{target}_ruler"] - g[target]
            report.append(dict(target=target, country=country, n=len(g),
                               r2=1 - (err ** 2).mean() / g[target].var(),
                               mean_error=err.mean(), rmse=np.sqrt((err ** 2).mean())))
        if social is not None and target not in social:
            vec = make_ruler()
            model = Ridge(alpha=3.0).fit(vec.fit_transform(parl["text"]), y)
            social[target] = model.predict(vec.transform(social["text"]))
            if target == C.TARGETS[0]:
                coverage = (vec.transform(social["text"]).getnnz(axis=1) > 0).mean()
                log(f"social texts sharing vocabulary with the ruler: {coverage:.0%}")
    rep = pd.DataFrame(report)
    rep.to_csv(os.path.join(out_dir, "ruler_quality_by_country.csv"), index=False)
    log("ruler quality by country (out-of-fold):\n" + rep.round(3).to_string(index=False))
    if C.PARL_SCORE_SOURCE == "ruler":
        for target in C.TARGETS:
            parl[target] = parl[f"{target}_ruler"]
    return parl, social


# ============================================================ 3. themes, periods, cells
def assign_themes(df):
    if "theme" in df:
        return df
    low = df["text"].str.lower()
    hits = pd.DataFrame({t: sum(low.str.count(k) for k in kws) for t, kws in C.THEME_KEYWORDS.items()})
    df["theme"] = np.where(hits.max(axis=1) > 0, hits.idxmax(axis=1), "other")
    return df


def add_tension(df, thresholds):
    v_cut, a_cut = thresholds
    df["tense"] = ((df[C.TARGETS[0]] < v_cut) & (df[C.TARGETS[1]] > a_cut)).astype(float)
    return df


def aggregate(df, by):
    cells = (df.groupby(by)
               .agg(n=("tense", "size"), tension=("tense", "mean"),
                    valence=(C.TARGETS[0], "mean"), arousal=(C.TARGETS[1], "mean"))
               .reset_index())
    return cells[cells["n"] >= C.MIN_TEXTS_PER_CELL]


# ============================================================ 4. cross-section
def cross_section(parl, social, rng):
    """Within each country, are the tense themes in parliament also the tense themes online?"""
    p = aggregate(parl[parl.theme != "other"], ["country", "theme"])
    s = aggregate(social[social.theme != "other"], ["country", "theme"])
    m = p.merge(s, on=["country", "theme"], suffixes=("_parl", "_soc"))
    if len(m) < 5:
        log("cross-section: fewer than 5 matched cells, skipped")
        return None, m
    # demean by country: we compare themes WITHIN a country, so national levels
    # (or a ruler that reads one language as more negative) cannot create the correlation
    for side in ("parl", "soc"):
        m[f"tension_{side}_dm"] = m[f"tension_{side}"] - m.groupby("country")[f"tension_{side}"].transform("mean")
    rho = spearmanr(m["tension_parl_dm"], m["tension_soc_dm"]).correlation
    # permutation: shuffle social values across themes inside each country
    null = []
    for _ in range(C.N_PERMUTATIONS):
        shuffled = m.groupby("country")["tension_soc_dm"].transform(lambda x: rng.permutation(x.values))
        null.append(spearmanr(m["tension_parl_dm"], shuffled).correlation)
    null = np.array(null)
    pval = (1 + np.sum(np.abs(null) >= abs(rho))) / (1 + len(null))
    res = dict(n_cells=len(m), n_countries=m.country.nunique(), spearman_within_country=rho,
               p_permutation=pval, pooled_spearman_levels=spearmanr(m.tension_parl, m.tension_soc).correlation)
    log(f"cross-section: rho={rho:.3f}, p={pval:.4f} on {len(m)} cells")
    return res, m


# ============================================================ 5. time
def lagged_corr(x, y, lag):
    """corr(x_t, y_{t+lag}). lag > 0 means x (parliament) leads y (social)."""
    if lag > 0:
        x, y = x[:-lag], y[lag:]
    elif lag < 0:
        x, y = x[-lag:], y[:lag]
    ok = ~(np.isnan(x) | np.isnan(y))
    if ok.sum() < 6 or np.std(x[ok]) == 0 or np.std(y[ok]) == 0:
        return np.nan
    return np.corrcoef(x[ok], y[ok])[0, 1]


def build_series(parl, social):
    """One row per country x theme x period, both sides, demeaned and differenced."""
    for df in (parl, social):
        df["period"] = df["date"].dt.to_period(C.PERIOD)
    p = aggregate(parl.dropna(subset=["period"]), ["country", "theme", "period"])
    s = aggregate(social.dropna(subset=["period"]), ["country", "theme", "period"])
    rows = []
    for (country, theme), gp in p.groupby(["country", "theme"]):
        gs = s[(s.country == country) & (s.theme == theme)]
        if gs.empty:
            continue
        idx = pd.period_range(min(gp.period.min(), gs.period.min()),
                              max(gp.period.max(), gs.period.max()), freq=C.PERIOD)
        a = gp.set_index("period")["tension"].reindex(idx)
        b = gs.set_index("period")["tension"].reindex(idx)
        # first differences: we correlate CHANGES, so two series that both just
        # trend upward over the years do not look related (spurious correlation)
        rows.append(pd.DataFrame(dict(country=country, theme=theme, period=idx,
                                      parl=a.diff().values, soc=b.diff().values)))
    return pd.concat(rows, ignore_index=True) if rows else pd.DataFrame()


def series_corr(series, lag, shift_soc=None):
    """Average lagged correlation over the themes of one country (optionally with shifted social series)."""
    vals = []
    for i, (_, g) in enumerate(series.groupby("theme")):
        y = g["soc"].values if shift_soc is None else np.roll(g["soc"].values, shift_soc[i])
        vals.append(lagged_corr(g["parl"].values, y, lag))
    vals = [v for v in vals if not np.isnan(v)]
    return np.mean(vals) if vals else np.nan


def time_analysis(series, rng):
    """Per country and lag: mean correlation + circular-shift permutation p-value."""
    out = []
    for country, g in series.groupby("country"):
        n_themes = g.theme.nunique()
        lengths = g.groupby("theme").size().values
        for lag in range(-C.MAX_LAG, C.MAX_LAG + 1):
            r = series_corr(g, lag)
            if np.isnan(r):
                continue
            # null: rotate each social series by a random amount (keeps its autocorrelation,
            # breaks its alignment with parliament)
            null = [series_corr(g, lag, rng.integers(C.MAX_LAG + 1, np.maximum(lengths - C.MAX_LAG, C.MAX_LAG + 2)))
                    for _ in range(min(C.N_PERMUTATIONS, 300))]
            null = np.array([v for v in null if not np.isnan(v)])
            p = (1 + np.sum(np.abs(null) >= abs(r))) / (1 + len(null))
            out.append(dict(country=country, lag=lag, corr=r, p_perm=p, n_themes=n_themes))
    res = pd.DataFrame(out)
    if res.empty:
        return res
    # the pre-registered hypothesis is lag 0 and lag +1; other lags are exploratory
    res["primary"] = res.lag.isin([0, 1])
    res["q_bh"] = np.nan
    prim = res.primary
    res.loc[prim, "q_bh"] = bh(res.loc[prim, "p_perm"].values)
    res["significant"] = res.q_bh < C.FDR_ALPHA
    return res


def bh(p):
    """Benjamini-Hochberg adjusted p-values (q-values)."""
    p = np.asarray(p)
    order = np.argsort(p)
    q = p[order] * len(p) / np.arange(1, len(p) + 1)
    q = np.minimum.accumulate(q[::-1])[::-1]
    out = np.empty_like(q)
    out[order] = np.minimum(q, 1)
    return out


def placebo_themes(series):
    """Correlate parliament theme A with social theme B != A, same country and lag +1.

    If this is as strong as the matched-theme correlation, the effect is a general
    mood (or a shared calendar), not a theme-specific spread.
    """
    vals = []
    for country, g in series.groupby("country"):
        themes = g.theme.unique()
        for a in themes:
            for b in themes:
                if a == b:
                    continue
                ga = g[g.theme == a].set_index("period")["parl"]
                gb = g[g.theme == b].set_index("period")["soc"]
                j = pd.concat([ga, gb], axis=1, join="inner")
                vals.append(lagged_corr(j.iloc[:, 0].values, j.iloc[:, 1].values, 1))
    vals = [v for v in vals if not np.isnan(v)]
    return float(np.mean(vals)) if vals else np.nan


# ============================================================ 6. charts
def plot_results(cross, time_res, out_dir):
    try:
        import matplotlib
        matplotlib.use("Agg")
        import matplotlib.pyplot as plt
    except ImportError:
        log("matplotlib missing, no charts")
        return
    if cross is not None and len(cross):
        fig, ax = plt.subplots(figsize=(6, 5))
        for country, g in cross.groupby("country"):
            ax.scatter(g.tension_parl_dm, g.tension_soc_dm, label=country, s=40)
        ax.axhline(0, color="grey", lw=0.5)
        ax.axvline(0, color="grey", lw=0.5)
        ax.set_xlabel("Tension in parliament (vs country average)")
        ax.set_ylabel("Tension on social media (vs country average)")
        ax.set_title("Each dot = one theme in one country")
        ax.legend(fontsize=8)
        fig.tight_layout()
        fig.savefig(os.path.join(out_dir, "cross_section.png"), dpi=150)
        plt.close(fig)
    if time_res is not None and len(time_res):
        piv = time_res.pivot(index="country", columns="lag", values="corr")
        fig, ax = plt.subplots(figsize=(7, 0.6 * len(piv) + 1.5))
        lim = np.nanmax(np.abs(piv.values))
        im = ax.imshow(piv.values, cmap="RdBu_r", vmin=-lim, vmax=lim, aspect="auto")
        ax.set_xticks(range(len(piv.columns)), piv.columns)
        ax.set_yticks(range(len(piv.index)), piv.index)
        ax.set_xlabel(f"Lag in periods ({C.PERIOD}). > 0: parliament moves first")
        ax.set_title("Correlation of tension changes, parliament vs social media")
        sig = time_res[time_res.significant == True]  # noqa: E712
        for _, r in sig.iterrows():
            ax.text(list(piv.columns).index(r.lag), list(piv.index).index(r.country), "*",
                    ha="center", va="center", fontsize=16)
        fig.colorbar(im, ax=ax, shrink=0.8)
        fig.tight_layout()
        fig.savefig(os.path.join(out_dir, "lag_heatmap.png"), dpi=150)
        plt.close(fig)


# ============================================================ 7. demo data
def make_demo(rng, n_parl=12_000, n_soc=12_000):
    """Synthetic texts with a planted effect, to check the code finds it.

    FR: social tension copies parliament tension one month later.
    UK: no link at all. The analysis should flag FR at lag +1 and nothing for UK.
    """
    angry = ["outrage", "scandal", "shameful", "disaster", "furious", "betrayal", "attack"]
    happy = ["proud", "welcome", "success", "grateful", "progress", "hope", "thank"]
    calm = ["the", "committee", "report", "article", "amendment", "minister", "today",
            "proposal", "member", "house", "point", "question", "budget", "law"]
    months = pd.period_range("2019-01", "2023-12", freq="M")
    themes = list(C.THEME_KEYWORDS)[:6]
    latent = {(c, t): np.clip(0.3 + 0.25 * np.sin(np.arange(len(months)) / rng.uniform(1.5, 4) + rng.uniform(0, 6))
                              + rng.normal(0, 0.12, len(months)), 0.02, 0.95)
              for c in ("FR", "UK") for t in themes}

    def texts(n, side):
        rows = []
        for _ in range(n):
            c, t, m = rng.choice(["FR", "UK"]), rng.choice(themes), rng.integers(len(months))
            lat = latent[(c, t)]
            if side == "soc":
                lat = np.roll(lat, 1) if c == "FR" else rng.permutation(lat)
            p_angry = lat[m]
            words = list(rng.choice(calm, 25)) + [C.THEME_KEYWORDS[t][0]] * 2
            k = rng.binomial(8, p_angry)
            words += list(rng.choice(angry, k)) + list(rng.choice(happy, 8 - k))
            rng.shuffle(words)
            rows.append(dict(country=c, date=months[m].to_timestamp() + pd.Timedelta(days=int(rng.integers(28))),
                             text=" ".join(words),
                             valence=(8 - 2 * k) / 8 + rng.normal(0, 0.2),
                             arousal=k / 8 + 0.3 * abs((8 - 2 * k) / 8) + rng.normal(0, 0.2)))
        return pd.DataFrame(rows)

    parl = texts(n_parl, "parl")
    soc = texts(n_soc, "soc").drop(columns=C.TARGETS)  # social posts have no labels
    return parl, soc


# ============================================================ main
def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--inspect", metavar="CSV", help="print the columns of a CSV and stop")
    ap.add_argument("--demo", action="store_true", help="run on synthetic data with a planted effect")
    ap.add_argument("--data-dir", default=".")
    ap.add_argument("--nrows", type=int, default=None)
    ap.add_argument("--no-social", action="store_true",
                    help="plan B: parliament only (ruler quality + tension by country x theme)")
    ap.add_argument("--out-dir", default=C.OUTPUT_DIR)
    args = ap.parse_args(argv)

    if args.inspect:
        inspect_file(args.inspect)
        return
    rng = np.random.default_rng(C.SEED)
    os.makedirs(args.out_dir, exist_ok=True)

    if args.demo:
        C.MIN_TEXTS_PER_CELL = 10  # the demo has ~17 texts per country x theme x month
        parl, social = make_demo(rng)
    else:
        parl = load_parliament(args.data_dir, args.nrows)
        social = None if args.no_social else load_social(args.data_dir, args.nrows)
    log(f"parliament: {len(parl)} speeches, {parl.country.nunique()} countries"
        + ("" if social is None else f" | social: {len(social)} posts, {social.country.nunique()} countries"))

    parl, social = fit_ruler(parl, social, args.out_dir)
    thresholds = (parl[C.TARGETS[0]].quantile(C.TENSION_VALENCE_Q), parl[C.TARGETS[1]].quantile(C.TENSION_AROUSAL_Q))
    parl = add_tension(assign_themes(parl), thresholds)
    aggregate(parl, ["country", "theme"]).to_csv(os.path.join(args.out_dir, "parliament_tension_by_theme.csv"), index=False)
    if social is None:
        log("no social data: wrote parliament tension by country x theme only")
        return

    social = add_tension(assign_themes(social), thresholds)
    summary = {"thresholds": {"valence_below": float(thresholds[0]), "arousal_above": float(thresholds[1])}}

    cross_res, cross = cross_section(parl, social, rng)
    cross.to_csv(os.path.join(args.out_dir, "cross_section_cells.csv"), index=False)
    summary["cross_section"] = cross_res

    time_res = None
    if "date" in parl and "date" in social:
        series = build_series(parl, social)
        if len(series):
            time_res = time_analysis(series, rng)
            time_res.to_csv(os.path.join(args.out_dir, "lag_correlations.csv"), index=False)
            log("lagged correlations (lag > 0: parliament first):\n"
                + time_res.round(3).to_string(index=False))
            summary["placebo_mismatched_themes_lag1"] = placebo_themes(series)
            summary["matched_themes_lag1_mean"] = float(time_res[time_res.lag == 1]["corr"].mean())
            log(f"placebo (mismatched themes, lag +1): {summary['placebo_mismatched_themes_lag1']:.3f} "
                f"vs matched: {summary['matched_themes_lag1_mean']:.3f}")
    else:
        log("no dates on one side: time analysis skipped, cross-section only")

    plot_results(cross, time_res, args.out_dir)
    with open(os.path.join(args.out_dir, "summary.json"), "w") as f:
        json.dump(summary, f, indent=2, default=float)
    log(f"done, results in {args.out_dir}/")


if __name__ == "__main__":
    main()
