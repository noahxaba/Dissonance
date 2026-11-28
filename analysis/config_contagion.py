# Hi!ckathon 2026 - Team 57 - parliament to social media contagion analysis
# Copyright (C) 2026 Team 57, Hi!PARIS Hi!ckathon 2026
#
# This program is free software: you can redistribute it and/or modify it under
# the terms of the GNU Lesser General Public License as published by the Free
# Software Foundation, either version 3 of the License, or (at your option) any
# later version. It is distributed WITHOUT ANY WARRANTY. See
# <https://www.gnu.org/licenses/>.
"""Every setting of the contagion analysis, in one place.

Lines marked ASSUMPTION are guesses: the variable dictionary describes no
date, parliament or language column, so check the real CSV headers first
(`python contagion.py --inspect path/to/file.csv`).
"""

# ---------------------------------------------------------------- parliament side
PARL_FILE = "x_train_final.csv"        # speeches (features and/or text)
PARL_LABELS_FILE = "y_train_final.csv" # ASSUMPTION: true valence/arousal. None if they are columns of PARL_FILE
PARL_ID_COL = "id"                     # ASSUMPTION: key shared by PARL_FILE and PARL_LABELS_FILE
PARL_COUNTRY_COL = "parliament"        # ASSUMPTION: parliament / chamber / country column. REQUIRED
PARL_DATE_COL = "date"                 # ASSUMPTION: speech date. None = no time analysis (cross-section only)
PARL_TEXT_COL = "text_en"              # English text (named in the dictionary as a resource). Needed for the "ruler"
PARL_THEME_COL = None                  # theme column if the data has one, else themes come from THEME_KEYWORDS

# Where parliament scores come from:
#   "labels" = the true valence/arousal of TRAIN speeches (most reliable)
#   "ruler"  = the same text ruler that scores social posts (same scale on both sides, out-of-fold)
PARL_SCORE_SOURCE = "ruler"

# ---------------------------------------------------------------- social side (Vox Populi or other)
SOCIAL_FILE = "vox_populi.csv"         # ASSUMPTION: content unknown, ask the coaches
SOCIAL_COUNTRY_COL = "country"         # ASSUMPTION. Values must match PARL_COUNTRY_COL (see COUNTRY_MAP)
SOCIAL_DATE_COL = "date"               # ASSUMPTION
SOCIAL_TEXT_COL = "text"               # ASSUMPTION: English text, or translated to English
SOCIAL_THEME_COL = None
SOCIAL_SCORE_COLS = None               # e.g. {"valence": "v", "arousal": "a"} if the file already has scores

# Map both sides to one country code. Fill from the real values.
COUNTRY_MAP = {
    # "Assemblee nationale": "FR", "Senat": "FR", "House of Commons": "UK",
    # "Congress": "US", "Bundestag": "DE", "Camera": "IT",
}

# ---------------------------------------------------------------- scores and tension
TARGETS = ["valence", "arousal"]       # ASSUMPTION: names of the label columns
# Tension index of a cell = share of texts that are BOTH negative and agitated.
# Thresholds are quantiles of the parliament distribution, applied to both sides (same ruler).
TENSION_VALENCE_Q = 0.33               # valence below this quantile = negative
TENSION_AROUSAL_Q = 0.67               # arousal above this quantile = agitated

# ---------------------------------------------------------------- themes
# Placeholder lists, to replace with the organisers' 10 target themes. Lowercase English words.
THEME_KEYWORDS = {
    "immigration": ["immigration", "migrant", "asylum", "border", "refugee"],
    "economy": ["inflation", "tax", "budget", "deficit", "wage", "unemployment"],
    "health": ["hospital", "health", "doctor", "covid", "pandemic", "vaccine"],
    "climate": ["climate", "emission", "carbon", "energy", "renewable"],
    "security": ["police", "crime", "terror", "security", "violence"],
    "pensions": ["pension", "retirement", "retire"],
    "education": ["school", "teacher", "education", "university", "student"],
    "europe": ["european union", "brussels", "eu ", "europe"],
    "war_ukraine": ["ukraine", "russia", "war", "nato", "military"],
    "housing": ["housing", "rent", "home", "mortgage"],
}

# ---------------------------------------------------------------- analysis
PERIOD = "M"                           # "W" week, "M" month, "Q" quarter
MAX_LAG = 3                            # in periods. Positive lag = parliament leads social media
MIN_TEXTS_PER_CELL = 30                # cells with fewer texts are dropped (too noisy)
N_PERMUTATIONS = 1000                  # for permutation p-values
FDR_ALPHA = 0.05                       # Benjamini-Hochberg across countries x themes
SEED = 2026
OUTPUT_DIR = "outputs_contagion"
