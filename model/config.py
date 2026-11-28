# Hi!ckathon 2026 - Team 57 - model pipeline
# Copyright (C) 2026 Team 57, Hi!PARIS Hi!ckathon 2026
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU Lesser General Public License as published by the Free
# Software Foundation, either version 3 of the License, or (at your option) any
# later version. It is distributed WITHOUT ANY WARRANTY. See
# <https://www.gnu.org/licenses/>.
"""All the settings of the pipeline, in one place.

Change THIS file when the HFactory Guidelines tell us the real names.
Every value marked ASSUMPTION is a guess that must be checked.
"""

# ---------------------------------------------------------------- files
DATA_DIR = "."                         # folder that holds the CSV files
X_TRAIN_FILE = "x_train_final.csv"     # features of the training speeches
Y_TRAIN_FILE = "y_train_final.csv"     # ASSUMPTION: targets file. Set to None if targets are columns of X_TRAIN_FILE
X_TEST_FILE = "x_test_final.csv"       # ASSUMPTION: features of the test speeches
SAMPLE_SUBMISSION_FILE = None          # e.g. "sample_submission.csv". If set, we copy its ids, order and columns
OUTPUT_DIR = "outputs"                 # where results and submissions are written

# ---------------------------------------------------------------- columns
ID_COL = "id"                          # ASSUMPTION: column shared by X and y. Set to None to align by row order
TARGETS = ["valence", "arousal"]       # ASSUMPTION: target column names in the targets file
GROUP_COL = None                       # optional: e.g. a speaker or session column, to keep it on one side of each fold
DROP_COLS = []                         # columns never used as features (text, dates, ids...)

# ---------------------------------------------------------------- validation
N_FOLDS = 5
SEED = 42
MAIN_METRIC = "r2"                     # ASSUMPTION: "r2", "pearson" or "rmse". Must match the leaderboard metric

# ---------------------------------------------------------------- models
MODELS = ["mean", "ridge", "lgbm"]     # "blend" (ridge + lgbm average) is added automatically when both run
RIDGE_ALPHA = 10.0
LGBM_PARAMS = dict(
    n_estimators=3000,          # upper bound, early stopping picks the real number
    learning_rate=0.03,
    num_leaves=31,
    min_child_samples=40,
    subsample=0.8, subsample_freq=1,
    colsample_bytree=0.5,
    reg_lambda=1.0,
    n_jobs=-1,
    verbose=-1,
)
EARLY_STOPPING_ROUNDS = 100

# ---------------------------------------------------------------- submission format
# One file per target, named with the pattern below. {target} and {model} are filled in.
SUBMISSION_FILENAME = "submission_{target}_{model}.csv"
SUBMISSION_ID_COL = "id"               # ASSUMPTION. Set to None to write predictions without an id column
SUBMISSION_PRED_COL = "{target}"       # ASSUMPTION: e.g. "prediction", "y_pred" or "{target}"
SUBMISSION_SEP = ","
SUBMISSION_INDEX = False

# ---------------------------------------------------------------- quick mode (live code check, laptop tests)
QUICK_NROWS = 10_000
QUICK_N_FOLDS = 3
QUICK_LGBM_ESTIMATORS = 300
