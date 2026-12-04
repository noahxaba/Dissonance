"""Agenda congruence: does parliament talk about what the public cares about?

Inputs (all REAL data, nothing simulated):
  data/raw/yougov/<CC>.tsv      YouGov EuroTrack "top two issues facing the country",
                                % of respondents naming each of 13 issues, quarterly,
                                Aug 2016 to Sep 2026 (IT, ES from Jun 2021).
  data/raw/parlacap/speeches_by_topic_halfyear.csv
                                Parliament speeches per CAP major topic and half-year
                                (ParlaCAP via fetch_parlacap_counts.py), to mid-2022.
  mapping.csv                   YouGov issue -> CAP topic, with a confidence level.

Outputs (out/):
  panel.csv                 one row per country, half-year, topic
  congruence_by_country.csv Spearman rho between public and parliament priorities
  congruence_by_half.csv    same, per half-year
  gaps.csv                  which topics parliament under / over-represents
  lead_lag.csv              does public concern move before parliament attention?
  attention_for_web.json    parl_att / pub_att in the format of web/data.js
  *.png                     charts

Run:  python agenda/congruence.py
"""
import json
import os

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
from scipy.stats import spearmanr

HERE = os.path.dirname(os.path.abspath(__file__))
RAW = os.path.join(HERE, "data", "raw")
OUT = os.path.join(HERE, "out")
MIN_SPEECHES = 500          # drop half-years with fewer coded speeches (corpus edges)
GAP_POINTS = 3.0            # |gap| above this many points = under / over-represented
PARL_CODE = {"GB": "UK"}    # ParlaCAP uses GB for the UK parliament
COUNTRIES = ["UK", "FR", "IT", "ES", "DK"]   # DE: no ParlaCAP data (see README)
MONTHS = {m: i + 1 for i, m in enumerate(
    ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"])}


def half_of(wave: str) -> str:
    mon, yy = wave.split("-")
    return f"20{yy}H{1 if MONTHS[mon] <= 6 else 2}"


def load_public(mapping: pd.DataFrame) -> pd.DataFrame:
    rows = []
    for cc in COUNTRIES + ["DE"]:
        df = pd.read_csv(os.path.join(RAW, "yougov", f"{cc}.tsv"), sep="\t")
        df.columns = [c.replace("Un-employment", "Unemployment") for c in df.columns]
        if cc == "FR":
            # The Aug-16 row of the French chart repeats the UK figures except two
            # cells (Relationship with EU 32% in France is implausible): drop it.
            df = df[df.wave != "Aug-16"]
        long = df.melt(id_vars="wave", var_name="public_issue", value_name="pub_pct")
        long["country"] = cc
        long["half"] = long.wave.map(half_of)
        rows.append(long)
    pub = pd.concat(rows)
    pub = pub.merge(mapping[["public_issue", "cap_topic", "confidence"]], on="public_issue")
    return (pub.groupby(["country", "half", "public_issue", "cap_topic", "confidence"],
                        as_index=False)
               .agg(pub_pct=("pub_pct", "mean"), n_waves=("wave", "nunique")))


def load_parliament() -> pd.DataFrame:
    par = pd.read_csv(os.path.join(RAW, "parlacap", "speeches_by_topic_halfyear.csv"))
    par["country"] = par.country.replace(PARL_CODE)
    tot = par.groupby(["country", "half"]).n_speeches.transform("sum")
    par["parl_pct"] = 100 * par.n_speeches / tot
    par["n_total"] = tot
    return par[par.n_total >= MIN_SPEECHES]


def spearman(x, y):
    r, p = spearmanr(x, y)
    return pd.Series({"rho": round(r, 3), "p_value": round(p, 4), "n_topics": len(x)})


def main():
    os.makedirs(OUT, exist_ok=True)
    mapping = pd.read_csv(os.path.join(HERE, "mapping.csv"))
    pub, par = load_public(mapping), load_parliament()
    panel = pub.merge(par, on=["country", "half", "cap_topic"], how="inner")
    # Normalised shares: each side sums to 100 over the 13 mapped topics, so the
    # two are comparable (YouGov % sum to ~200 because people pick two issues).
    for col, new in [("pub_pct", "pub_norm"), ("parl_pct", "parl_norm")]:
        panel[new] = 100 * panel[col] / panel.groupby(["country", "half"])[col].transform("sum")
    panel = panel.sort_values(["country", "half", "cap_topic"])
    panel.round(3).to_csv(os.path.join(OUT, "panel.csv"), index=False)

    # 1. Static congruence: average priorities over the overlap, rank-correlate.
    avg = panel.groupby(["country", "public_issue", "cap_topic", "confidence"], as_index=False)[
        ["pub_pct", "parl_pct", "pub_norm", "parl_norm"]].mean()
    res = []
    for cc, g in avg.groupby("country"):
        halves = panel[panel.country == cc].half.unique()
        for subset, gg in [("all 13 topics", g), ("high/medium mapping only", g[g.confidence != "low"])]:
            s = spearman(gg.pub_norm, gg.parl_norm)
            res.append({"country": cc, "topics": subset, **s,
                        "period": f"{min(halves)} to {max(halves)}", "n_halves": len(halves)})
    cong = pd.DataFrame(res)
    cong.to_csv(os.path.join(OUT, "congruence_by_country.csv"), index=False)

    by_half = (panel.groupby(["country", "half"])
                    .apply(lambda g: spearman(g.pub_norm, g.parl_norm), include_groups=False)
                    .reset_index())
    by_half.to_csv(os.path.join(OUT, "congruence_by_half.csv"), index=False)

    # 2. Gaps: positive = the public cares more than parliament talks about it.
    avg["gap_points"] = avg.pub_norm - avg.parl_norm
    avg["verdict"] = np.select([avg.gap_points > GAP_POINTS, avg.gap_points < -GAP_POINTS],
                               ["under-represented in parliament", "over-represented in parliament"],
                               "aligned")
    avg.sort_values(["country", "gap_points"], ascending=[True, False]).round(2).to_csv(
        os.path.join(OUT, "gaps.csv"), index=False)

    # 3. Dynamics: within each country-topic, remove the average level, then ask
    # whether public concern at t correlates with parliament attention at t+k.
    # k > 0 means the public moves first. Pooled over countries and topics.
    p = panel.copy()
    p["t"] = p.half.str[:4].astype(int) * 2 + (p.half.str[-1] == "2")
    for col in ["pub_norm", "parl_norm"]:
        p[col + "_dm"] = p[col] - p.groupby(["country", "cap_topic"])[col].transform("mean")
    lag_rows = []
    for k in [-2, -1, 0, 1, 2]:
        q = p[["country", "cap_topic", "t", "pub_norm_dm"]].copy()
        q["t"] += k
        m = q.merge(p[["country", "cap_topic", "t", "parl_norm_dm"]], on=["country", "cap_topic", "t"])
        r, pv = spearmanr(m.pub_norm_dm, m.parl_norm_dm)
        lag_rows.append({"lag_halfyears": k, "meaning": ("public leads" if k > 0 else
                         "parliament leads" if k < 0 else "same half-year"),
                         "rho": round(r, 3), "p_value": round(pv, 4), "n_pairs": len(m)})
    pd.DataFrame(lag_rows).to_csv(os.path.join(OUT, "lead_lag.csv"), index=False)

    # 4. Numbers for the website (web/data.js): immigration and energy.
    periods = {"2015-2018": (2015, 2018), "2019-2022": (2019, 2022)}
    web = []
    for theme, topic in [("immigration", "Immigration"), ("energy", "Energy")]:
        for label, (a, b) in periods.items():
            sel = panel[(panel.cap_topic == topic) & panel.half.str[:4].astype(int).between(a, b)]
            for cc, g in sel.groupby("country"):
                web.append({"country": cc, "theme": theme, "period": label,
                            "parl_att": round(g.parl_pct.mean(), 1),
                            "pub_att": round(g.pub_pct.mean(), 1),
                            "halves": f"{g.half.min()}-{g.half.max()}",
                            "n_speeches": int(g.n_total.sum()),
                            "source": "ParlaCAP speeches; YouGov EuroTrack top-two issues",
                            "simulated": False})
    with open(os.path.join(OUT, "attention_for_web.json"), "w") as f:
        json.dump(web, f, indent=1)

    charts(avg, panel, pub)
    print(cong.to_string(index=False))
    print(pd.DataFrame(lag_rows).to_string(index=False))


def charts(avg, panel, pub):
    cs = sorted(avg.country.unique())
    fig, axes = plt.subplots(1, len(cs), figsize=(4 * len(cs), 4.2), sharex=True, sharey=True)
    for ax, cc in zip(axes, cs):
        g = avg[avg.country == cc]
        r = spearmanr(g.pub_norm, g.parl_norm)[0]
        ax.scatter(g.parl_norm, g.pub_norm, s=25, color="#3b6ea5")
        for _, row in g.iterrows():
            ax.annotate(row.public_issue, (row.parl_norm, row.pub_norm), fontsize=7,
                        xytext=(3, 2), textcoords="offset points")
        lim = max(avg.pub_norm.max(), avg.parl_norm.max()) * 1.05
        ax.plot([0, lim], [0, lim], color="#999", lw=0.8, ls="--")
        ax.set_title(f"{cc}  (Spearman rho = {r:.2f})", fontsize=10)
        ax.set_xlabel("Parliament: share of speeches (%)")
    axes[0].set_ylabel("Public: share of top-issue mentions (%)")
    fig.suptitle("Above the dashed line: the public cares more than parliament talks about it", fontsize=10)
    fig.tight_layout()
    fig.savefig(os.path.join(OUT, "congruence_scatter.png"), dpi=150)
    plt.close(fig)

    for topic, issue in [("Immigration", "Immigration"), ("Energy", "Energy supplies")]:
        fig, axes = plt.subplots(1, len(cs), figsize=(4 * len(cs), 3.4), sharey=False)
        for ax, cc in zip(axes, cs):
            pp = pub[(pub.country == cc) & (pub.public_issue == issue)].sort_values("half")
            pa = panel[(panel.country == cc) & (panel.cap_topic == topic)].sort_values("half")
            ax.plot(pp.half, pp.pub_pct, color="#c4532d", label="Public: % naming it a top issue")
            ax2 = ax.twinx()
            ax2.plot(pa.half, pa.parl_pct, color="#3b6ea5", label="Parliament: % of speeches")
            ax.set_title(cc, fontsize=10)
            ax.tick_params(axis="x", labelrotation=90, labelsize=6)
            ax.set_xticks(pp.half[::2])
        axes[0].set_ylabel("Public (%)", color="#c4532d")
        fig.suptitle(f"{topic}: public concern (red, left axis) vs parliament attention (blue, right axis)",
                     fontsize=10)
        fig.tight_layout()
        fig.savefig(os.path.join(OUT, f"timeseries_{topic.lower()}.png"), dpi=150)
        plt.close(fig)


if __name__ == "__main__":
    main()
