# Hi!ckathon 2026 - Team 57 - model pipeline
# Copyright (C) 2026 Team 57, Hi!PARIS Hi!ckathon 2026
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU Lesser General Public License as published by the Free
# Software Foundation, either version 3 of the License, or (at your option) any
# later version. It is distributed WITHOUT ANY WARRANTY. See
# <https://www.gnu.org/licenses/>.
"""Create small FAKE files with the same shape as the real ones, to test the pipeline.

    python make_fake_data.py fake_data
    python pipeline.py --quick --data-dir fake_data

The scores on fake data mean nothing. This only checks that the code runs end to end.
"""
import os
import sys

import numpy as np
import pandas as pd

out = sys.argv[1] if len(sys.argv) > 1 else "fake_data"
os.makedirs(out, exist_ok=True)
rng = np.random.RandomState(0)
n_train, n_test, n_feat = 12_000, 3_000, 60
cols = [f"glove_mean_{i:02d}" for i in range(n_feat)]


def make(n, start):
    X = pd.DataFrame(rng.randn(n, n_feat).astype(np.float32), columns=cols)
    X.insert(0, "id", np.arange(start, start + n))
    X.loc[rng.rand(n) < 0.02, cols[3]] = np.nan  # a few missing values
    return X


Xtr, Xte = make(n_train, 0), make(n_test, n_train)
f = Xtr[cols].fillna(0).values
y = pd.DataFrame({
    "id": Xtr["id"],
    "valence": np.tanh(f[:, 0]) + 0.5 * f[:, 1] * f[:, 2] + 0.3 * rng.randn(n_train),
    "arousal": 0.8 * f[:, 4] + np.abs(f[:, 5]) + 0.5 * rng.randn(n_train),
}).sample(frac=1, random_state=1)  # shuffled, to test the id join
Xtr.to_csv(f"{out}/x_train_final.csv", index=False)
y.to_csv(f"{out}/y_train_final.csv", index=False)
Xte.to_csv(f"{out}/x_test_final.csv", index=False)
print(f"Fake data written to {out}/")
