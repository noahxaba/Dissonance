# Model pipeline: valence and arousal

One script trains, validates and writes the submission files for both targets.
Everything you may need to change is in `config.py`.

## 1. Before the first run (5 minutes)

Open `config.py` and check every line marked `ASSUMPTION` against the HFactory Guidelines:

| Setting | What to put |
|---|---|
| `X_TRAIN_FILE`, `Y_TRAIN_FILE`, `X_TEST_FILE` | the real file names on HFactory |
| `ID_COL` | the column shared by features and targets (`None` = align by row order) |
| `TARGETS` | the real target column names |
| `MAIN_METRIC` | the leaderboard metric: `r2`, `pearson` or `rmse` |
| `SAMPLE_SUBMISSION_FILE` | the sample file if there is one: we then copy its ids, order and columns |
| `SUBMISSION_*` | column names and separator of the submission file |

## 2. Run it on HFactory

```bash
pip install lightgbm scikit-learn pandas scipy   # only if missing
cd model
python pipeline.py --quick --data-dir /path/to/data   # 10,000 rows, about 1 minute: checks that everything runs
python pipeline.py --data-dir /path/to/data           # full run
```

Useful options: `--targets valence`, `--models ridge lgbm`, `--nrows 200000`, `--no-test`.
No real data at hand? `python make_fake_data.py fake_data` then `python pipeline.py --quick --data-dir fake_data`.

## 3. What comes out (in `outputs/`)

- `cv_results.csv`: R2, RMSE and Pearson of every model, from the same 5 folds.
- `best_models.json`: the best model per target on `MAIN_METRIC`.
- `submission_<target>_<model>.csv`: one ready file per target and per model.

## 4. Rules for submitting (10 submissions only)

1. Submit only the model that is best in `cv_results.csv`, never one picked from the leaderboard.
2. Submit only if it beats our previous best cross-validation score.
3. Write each submission (date, model, CV score, leaderboard score) as a comment on the model issue.
4. If the leaderboard score is far below the CV score, tell the team: it often means a mismatch
   (wrong format, wrong row order, or a split that leaks).

## How it works, in plain words

- **Baselines first.** `mean` predicts the average: any real model must beat it. `ridge` is a linear model.
- **LightGBM** is a forest of boosted trees. It stops adding trees when a slice of the
  *training* fold stops improving, so the validation fold is never peeked at.
- **K-fold cross-validation:** the data is cut into 5 parts, each part is predicted by a model
  that never saw it. The 5 scores together say how well we will do on unseen speeches.
- **Test predictions** are the average of the 5 fold models.
- **blend** averages ridge and LightGBM: often a small free gain.
- **Leak check:** the script prints the 5 features most correlated with each target and warns above 0.95.
- If speeches from the same speaker or debate could end up in both train and test, set `GROUP_COL`
  so a group never sits on both sides of a fold.
