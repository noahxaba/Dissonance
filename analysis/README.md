# Does tension in parliament spread to social media?

`contagion.py` measures whether the emotional tension of parliamentary speeches on a theme
moves together with the tension of public posts on the same theme, country by country,
and whether parliament moves first. Settings are in `config_contagion.py`.

## Run it

```bash
pip install scikit-learn scipy pandas matplotlib       # only if missing
python contagion.py --demo                              # synthetic data, about 20 s
python contagion.py --inspect /path/x_train_final.csv   # see the real columns
python contagion.py --data-dir /path/to/data            # real run
python contagion.py --data-dir /path/to/data --no-social  # plan B: parliament only
```

The demo plants a known effect (France: social tension copies parliament one month later;
UK: no link). The script finds it: France lag +1, r = 0.72, q = 0.013; UK nothing significant;
mismatched-theme placebo -0.17. That is how we know the code works before the real data.

## What must be true in the data (check first)

| Needed | Why | Status |
|---|---|---|
| Parliament / country of each speech | to compare like with like | **not in the variable dictionary**, check the CSV |
| Date of each speech | for the time analysis (without it: cross-section only) | **not in the variable dictionary**, check the CSV |
| English text `text_en` | the common ruler reads text | named in the dictionary as a resource, check it is a column |
| Social posts with country, date, text | the other side of the comparison | **Vox Populi: content unknown**, ask the coaches |

## Method, in plain words

1. **One ruler for everyone.** A TF-IDF + Ridge model is trained only on parliament speeches and
   their true valence/arousal labels (no pre-trained model, so it follows the rules). It scores
   parliament speeches (out-of-fold, so it never grades a speech it learned from) and social
   posts. Same ruler, same scale on both sides. Our LightGBM in `model/` cannot do this: it
   needs the 300+ precomputed features, which social posts do not have.
2. **Ruler quality per country** (`ruler_quality_by_country.csv`): if it errs much more in one
   parliament, comparisons with that country are weaker. This is the bias check of the project.
3. **Tension index** of a cell (country x theme x period) = share of texts that are both negative
   (valence in the bottom third of parliament) and agitated (arousal in the top third).
   Cells with fewer than 30 texts are dropped.
4. **Cross-section** (no dates needed): within each country, are the themes that are tense in
   parliament also tense online? Values are demeaned by country, so a ruler that reads one
   language as more negative cannot create the result. Spearman + permutation test.
5. **Time** (dates needed): we correlate month-to-month **changes** (not levels, which would make
   any two rising trends look related) at lags -3 to +3. Lag > 0 means parliament moves first;
   lag < 0 means social media moves first. The p-value comes from rotating the social series
   (keeps its rhythm, breaks the alignment). Lags 0 and +1 are fixed in advance as our hypothesis
   and corrected for multiple tests (Benjamini-Hochberg); other lags are exploratory.
6. **Placebo**: parliament theme A vs social theme B. If that is as strong as A vs A, we are
   seeing a general mood or a shared news calendar, not a theme spreading.

## Limits to state in the paper

- Correlation, not causation: a third event (a scandal, an attack) can heat both at once.
  Lag +1 is consistent with parliament leading, not proof of it.
- The ruler learned on formal speeches; on short informal posts it is less reliable.
  We report how much social vocabulary it recognises and compare ranks, not raw levels.
- Themes come from keyword lists until we have the organisers' 10 themes.
- Aggregates only. No speaker or account is ever named or scored on its own.
