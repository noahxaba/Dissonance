# Hi!ckathon 2026 - Team 57 - model pipeline
# Copyright (C) 2026 Team 57, Hi!PARIS Hi!ckathon 2026
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU Lesser General Public License as published by the Free
# Software Foundation, either version 3 of the License, or (at your option) any
# later version. It is distributed WITHOUT ANY WARRANTY. See
# <https://www.gnu.org/licenses/>.
"""Train, validate and predict valence and arousal.

Usage (from the folder that holds this file):
    python pipeline.py                  # full run: all rows, 5 folds
    python pipeline.py --quick          # 10,000 rows, 3 folds, small LightGBM (live check, tests)
    python pipeline.py --models ridge lgbm --targets valence
    python pipeline.py --data-dir /path/to/data

What it does, for each target:
  1. K-fold cross-validation of every model, with the same folds and the same metrics
     (R2, RMSE, Pearson), so the comparison is fair.
  2. Test predictions = average of the K fold models (no refit, no extra leakage risk).
  3. One submission file per target and per model in OUTPUT_DIR, plus a results table.
Then submit ONLY the model with the best cross-validation score.
"""

import argparse
import json
import os
import sys
import time
import warnings

import numpy as np
import pandas as pd
from scipy.stats import pearsonr
from sklearn.impute import SimpleImputer
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_squared_error, r2_score
from sklearn.model_selection import GroupKFold, KFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

import config as C

# Keep the log readable: hide library deprecation and constant-input warnings.
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", message=".*eval_set.*")
warnings.filterwarnings("ignore", message=".*constant.*")


def log(msg):
    print(f"[{time.strftime('%H:%M:%S')}] {msg}", flush=True)


# ============================================================== loading

def read_csv_light(path, nrows=None, keep_as_is=()):
    """Read a big CSV chunk by chunk and store numbers as float32 (half the memory)."""
    if not os.path.exists(path):
        raise FileNotFoundError(f"File not found: {path}. Check DATA_DIR and the file names in config.py")
    chunks = []
    for chunk in pd.read_csv(path, nrows=nrows, chunksize=50_000, low_memory=False):
        for col in chunk.columns:
            if col in keep_as_is:
                continue
            if pd.api.types.is_float_dtype(chunk[col]) or pd.api.types.is_integer_dtype(chunk[col]):
                chunk[col] = chunk[col].astype(np.float32)
        chunks.append(chunk)
    df = pd.concat(chunks, ignore_index=True)
    log(f"Loaded {os.path.basename(path)}: {df.shape[0]:,} rows x {df.shape[1]:,} columns, "
        f"{df.memory_usage(deep=True).sum() / 1e9:.2f} GB in memory")
    return df


def load_train(data_dir, nrows, targets):
    keep = tuple(c for c in [C.ID_COL, C.GROUP_COL] if c)
    X = read_csv_light(os.path.join(data_dir, C.X_TRAIN_FILE), nrows=nrows, keep_as_is=keep)

    if C.Y_TRAIN_FILE is None:
        missing = [t for t in targets if t not in X.columns]
        if missing:
            raise KeyError(f"Targets {missing} not in {C.X_TRAIN_FILE}. Set Y_TRAIN_FILE in config.py")
        y = X[targets].copy()
        X = X.drop(columns=[t for t in C.TARGETS if t in X.columns])
    else:
        y_df = read_csv_light(os.path.join(data_dir, C.Y_TRAIN_FILE), keep_as_is=keep)
        missing = [t for t in targets if t not in y_df.columns]
        if missing:
            raise KeyError(f"Targets {missing} not in {C.Y_TRAIN_FILE}. Columns are: {list(y_df.columns)[:20]}")
        if C.ID_COL and C.ID_COL in X.columns and C.ID_COL in y_df.columns:
            y_df = y_df.drop_duplicates(C.ID_COL).set_index(C.ID_COL)
            y = y_df.reindex(X[C.ID_COL].values)[targets].reset_index(drop=True)
            n_missing = int(y.isna().all(axis=1).sum())
            if n_missing:
                log(f"WARNING: {n_missing:,} training rows have no target (id not found in {C.Y_TRAIN_FILE})")
        else:
            log("No shared id column: aligning X and y by row order")
            if nrows is None and len(y_df) != len(X):
                raise ValueError(f"X has {len(X):,} rows but y has {len(y_df):,}: cannot align by row order")
            y = y_df[targets].iloc[: len(X)].reset_index(drop=True)
    return X, y


def feature_columns(X):
    """Numeric columns only, minus ids, groups, dropped and constant columns."""
    excluded = set(C.DROP_COLS) | set(C.TARGETS) | {c for c in [C.ID_COL, C.GROUP_COL] if c}
    non_numeric = [c for c in X.columns if c not in excluded and not pd.api.types.is_numeric_dtype(X[c])]
    if non_numeric:
        log(f"Ignoring {len(non_numeric)} non-numeric columns: {non_numeric[:10]}")
    cols = [c for c in X.columns if c not in excluded and c not in non_numeric]
    constant = [c for c in cols if X[c].nunique(dropna=True) <= 1]
    if constant:
        log(f"Ignoring {len(constant)} constant columns")
    return [c for c in cols if c not in constant]


# ============================================================== metrics

def scores(y_true, y_pred):
    pearson = pearsonr(y_true, y_pred)[0] if np.std(y_pred) > 1e-12 else 0.0
    return dict(
        r2=r2_score(y_true, y_pred),
        rmse=float(np.sqrt(mean_squared_error(y_true, y_pred))),
        pearson=float(pearson),
    )


def leakage_check(X, y, cols, target):
    """A feature that predicts the target almost perfectly is usually a leak, not a discovery."""
    corr = X[cols].corrwith(y).abs().sort_values(ascending=False)
    top = corr.head(5)
    log(f"Top 5 features most correlated with {target}: " +
        ", ".join(f"{k}={v:.2f}" for k, v in top.items()))
    if len(top) and top.iloc[0] > 0.95:
        log(f"WARNING: {top.index[0]} has correlation {top.iloc[0]:.2f} with {target}. Possible leak, check it")


# ============================================================== models

def make_model(name, quick):
    if name == "ridge":
        return make_pipeline(SimpleImputer(strategy="median"), StandardScaler(), Ridge(alpha=C.RIDGE_ALPHA))
    if name == "lgbm":
        import lightgbm as lgb
        params = dict(C.LGBM_PARAMS, random_state=C.SEED)
        if quick:
            params["n_estimators"] = C.QUICK_LGBM_ESTIMATORS
        return lgb.LGBMRegressor(**params)
    raise ValueError(f"Unknown model: {name}")


def fit_predict(name, X_tr, y_tr, X_val, X_test, quick):
    """Fit one model on one fold. Returns (validation predictions, test predictions, info)."""
    if name == "mean":
        m = float(np.mean(y_tr))
        return np.full(len(X_val), m), (np.full(len(X_test), m) if X_test is not None else None), {}

    model = make_model(name, quick)
    info = {}
    if name == "lgbm":
        import lightgbm as lgb
        # Early stopping on a slice of the TRAINING fold, never on the validation fold:
        # otherwise the CV score is too optimistic.
        rng = np.random.RandomState(C.SEED)
        inner = rng.rand(len(X_tr)) < 0.1
        model.fit(X_tr[~inner], y_tr[~inner],
                  eval_set=[(X_tr[inner], y_tr[inner])],
                  callbacks=[lgb.early_stopping(C.EARLY_STOPPING_ROUNDS, verbose=False)])
        info["best_iteration"] = int(model.best_iteration_ or model.n_estimators)
    else:
        model.fit(X_tr, y_tr)
    pred_val = model.predict(X_val)
    pred_test = model.predict(X_test) if X_test is not None else None
    return pred_val, pred_test, info


# ============================================================== cross-validation

def make_folds(n, groups, n_folds):
    if groups is not None:
        return list(GroupKFold(n_splits=n_folds).split(np.zeros(n), groups=groups))
    return list(KFold(n_splits=n_folds, shuffle=True, random_state=C.SEED).split(np.zeros(n)))


def run_target(target, X, y, X_test, cols, models, n_folds, groups, quick):
    mask = y.notna().values
    Xv = X.loc[mask, cols].values.astype(np.float32)
    yv = y[mask].values.astype(np.float64)
    g = groups[mask] if groups is not None else None
    Xt = X_test[cols].values.astype(np.float32) if X_test is not None else None
    log(f"=== {target}: {len(yv):,} rows, {len(cols)} features, {n_folds} folds ===")
    leakage_check(X.loc[mask, cols], y[mask], cols, target)

    folds = make_folds(len(yv), g, n_folds)
    oof, test_pred, results = {}, {}, []
    for name in models:
        t0 = time.time()
        try:
            oof[name] = np.zeros(len(yv))
            test_pred[name] = np.zeros(len(Xt)) if Xt is not None else None
            fold_scores, infos = [], []
            for k, (tr, va) in enumerate(folds):
                p_val, p_test, info = fit_predict(name, Xv[tr], yv[tr], Xv[va], Xt, quick)
                oof[name][va] = p_val
                if Xt is not None:
                    test_pred[name] += p_test / n_folds
                fold_scores.append(scores(yv[va], p_val)[C.MAIN_METRIC])
                infos.append(info)
            s = scores(yv, oof[name])
            s.update(model=name, target=target,
                     fold_std=float(np.std(fold_scores)), seconds=round(time.time() - t0, 1))
            if name == "lgbm":
                s["mean_best_iteration"] = int(np.mean([i["best_iteration"] for i in infos]))
            results.append(s)
            log(f"{name:6s} R2={s['r2']:.4f}  RMSE={s['rmse']:.4f}  Pearson={s['pearson']:.4f}  "
                f"({C.MAIN_METRIC} std across folds {s['fold_std']:.4f}, {s['seconds']}s)")
        except Exception as e:  # one model failing must not stop the others
            log(f"ERROR in model {name} for {target}: {type(e).__name__}: {e}")
            oof.pop(name, None)
            test_pred.pop(name, None)

    if "ridge" in oof and "lgbm" in oof:
        name = "blend"
        oof[name] = (oof["ridge"] + oof["lgbm"]) / 2
        test_pred[name] = (test_pred["ridge"] + test_pred["lgbm"]) / 2 if Xt is not None else None
        s = scores(yv, oof[name])
        s.update(model=name, target=target)
        results.append(s)
        log(f"{name:6s} R2={s['r2']:.4f}  RMSE={s['rmse']:.4f}  Pearson={s['pearson']:.4f}")
    return results, test_pred


# ============================================================== submission

def write_submission(target, model, preds, X_test, out_dir, sample):
    pred_col = C.SUBMISSION_PRED_COL.format(target=target)
    if sample is not None:
        sub = sample.copy()
        id_col = C.SUBMISSION_ID_COL if C.SUBMISSION_ID_COL in sub.columns else None
        if id_col and C.ID_COL and C.ID_COL in X_test.columns:
            s = pd.Series(preds, index=X_test[C.ID_COL].values)
            sub[pred_col] = s.reindex(sub[id_col].values).values
        else:
            if len(sub) != len(preds):
                raise ValueError(f"Sample submission has {len(sub)} rows, test has {len(preds)}")
            sub[pred_col] = preds
    else:
        sub = pd.DataFrame({pred_col: preds})
        if C.SUBMISSION_ID_COL:
            ids = X_test[C.ID_COL].values if (C.ID_COL and C.ID_COL in X_test.columns) else np.arange(len(preds))
            sub.insert(0, C.SUBMISSION_ID_COL, ids)
    if sub[pred_col].isna().any():
        raise ValueError(f"{int(sub[pred_col].isna().sum())} missing predictions in the {target} submission")
    path = os.path.join(out_dir, C.SUBMISSION_FILENAME.format(target=target, model=model))
    sub.to_csv(path, sep=C.SUBMISSION_SEP, index=C.SUBMISSION_INDEX)
    return path


# ============================================================== main

def main(argv=None):
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--quick", action="store_true", help="10,000 rows, 3 folds, small LightGBM")
    p.add_argument("--nrows", type=int, default=None, help="read only the first N training rows")
    p.add_argument("--models", nargs="+", default=C.MODELS, choices=["mean", "ridge", "lgbm"])
    p.add_argument("--targets", nargs="+", default=C.TARGETS)
    p.add_argument("--data-dir", default=C.DATA_DIR)
    p.add_argument("--out-dir", default=C.OUTPUT_DIR)
    p.add_argument("--no-test", action="store_true", help="cross-validation only, no submission files")
    args = p.parse_args(argv)

    nrows = args.nrows or (C.QUICK_NROWS if args.quick else None)
    n_folds = C.QUICK_N_FOLDS if args.quick else C.N_FOLDS
    os.makedirs(args.out_dir, exist_ok=True)
    log(f"Settings: rows={'all' if nrows is None else nrows}, folds={n_folds}, models={args.models}, "
        f"targets={args.targets}, main metric={C.MAIN_METRIC}")

    X, y = load_train(args.data_dir, nrows, args.targets)
    cols = feature_columns(X)
    groups = X[C.GROUP_COL].values if C.GROUP_COL else None

    X_test, sample = None, None
    if not args.no_test:
        test_path = os.path.join(args.data_dir, C.X_TEST_FILE)
        if os.path.exists(test_path):
            keep = tuple(c for c in [C.ID_COL] if c)
            X_test = read_csv_light(test_path, keep_as_is=keep)
            missing = [c for c in cols if c not in X_test.columns]
            if missing:
                log(f"WARNING: {len(missing)} feature columns are missing in test, dropped: {missing[:10]}")
                cols = [c for c in cols if c in X_test.columns]
        else:
            log(f"No test file at {test_path}: cross-validation only")
        if C.SAMPLE_SUBMISSION_FILE:
            sample = pd.read_csv(os.path.join(args.data_dir, C.SAMPLE_SUBMISSION_FILE), sep=C.SUBMISSION_SEP)

    all_results = []
    for target in args.targets:
        results, test_pred = run_target(target, X, y[target], X_test, cols,
                                        args.models, n_folds, groups, args.quick)
        all_results += results
        if X_test is not None:
            for model, preds in test_pred.items():
                path = write_submission(target, model, preds, X_test, args.out_dir, sample)
                log(f"Wrote {path}")

    table = pd.DataFrame(all_results)
    table.to_csv(os.path.join(args.out_dir, "cv_results.csv"), index=False)
    ascending = C.MAIN_METRIC == "rmse"
    print("\n========== CROSS-VALIDATION RESULTS ==========")
    print(table[["target", "model", "r2", "rmse", "pearson"]].round(4).to_string(index=False))
    best = {}
    for target, grp in table.groupby("target"):
        row = grp.sort_values(C.MAIN_METRIC, ascending=ascending).iloc[0]
        best[target] = dict(model=row["model"], **{C.MAIN_METRIC: round(float(row[C.MAIN_METRIC]), 4)})
        print(f"Best for {target} on {C.MAIN_METRIC}: {row['model']} ({row[C.MAIN_METRIC]:.4f})")
    with open(os.path.join(args.out_dir, "best_models.json"), "w") as f:
        json.dump(best, f, indent=2)
    log("Done.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
