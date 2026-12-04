# Agenda congruence: does parliament talk about what the public cares about?

For each country we compare two rankings of the same 13 topics:

- **Public**: % of people naming the topic one of the two most important issues facing their country (YouGov EuroTrack, quarterly).
- **Parliament**: % of parliamentary speeches on that topic (ParlaCAP: ParlaMint speeches labelled with Comparative Agendas Project major topics).

Then we compute the Spearman rank correlation (1 = same priorities, 0 = unrelated), the gap per topic, and whether one side moves first.

## Run

```bash
pip install pandas scipy matplotlib
python agenda/congruence.py              # uses the files in data/raw, writes out/
python agenda/fetch_parlacap_counts.py   # optional: re-downloads the parliament counts
```

## Data (all real, nothing simulated)

| Data | Source | Coverage | Status |
|---|---|---|---|
| Public top issues | YouGov EuroTrack, datasets behind the charts of [this tracker](https://yougov.com/en-gb/articles/54878-europe-public-opinion-tracker-top-national-issues) | UK, FR, DE, DK Aug 2016 to Sep 2026; IT, ES from Jun 2021 | real, copied exactly (checksums verified) |
| Parliament topics | ParlaCAP, [unofficial Hugging Face mirror](https://huggingface.co/datasets/Isabell1209/ParlaCAP.data.parquet), 1.86 M speeches | UK 2015 to 2022, FR mid-2017 to mid-2022, IT 2013 to 2022 (small sample), ES 2016 to 2023, DK 2016 to mid-2022 | real, counted through the HF dataset server |
| Topic correspondence | `mapping.csv` (hand-made, 13 rows, confidence per row) | | our choice, documented |

Overlap used: UK 2016H2 to 2022H2, FR 2017H2 to 2022H1, DK 2016H2 to 2022H1, ES 2021H1 to 2023H1, IT 2021H1 to 2022H1. Half-years with fewer than 500 coded speeches are dropped.

## Results (first run)

| Country | Spearman rho, 13 topics | p-value | Half-years |
|---|---|---|---|
| Denmark | 0.55 | 0.05 | 12 |
| Spain | 0.53 | 0.06 | 5 |
| UK | 0.46 | 0.12 | 13 |
| Italy | 0.44 | 0.13 | 3 |
| France | 0.28 | 0.35 | 10 |

- Priorities are **moderately aligned everywhere, least in France**. With 13 topics, single-country correlations are not statistically significant: present them as descriptive.
- **Biggest gap: immigration in France.** 2019 to 2022, 25% of French respondents named it a top issue, while 0.9% of National Assembly speeches were on it. The UK shows the same pattern, weaker (15% vs 3.9%).
- Parliaments over-talk "Law and Crime" everywhere. Partly an artefact: that CAP topic also covers courts and legal procedure.
- **Who moves first?** Within each country and topic, changes in public concern and parliament attention move together in the same half-year (rho 0.21) and parliament half a year earlier correlates as much (0.22) as the public half a year earlier (0.13). No clear leader: say "they move together", not "the public drives parliament".

Files in `out/`: `congruence_by_country.csv`, `congruence_by_half.csv`, `gaps.csv`, `lead_lag.csv`, `panel.csv`, `attention_for_web.json` (parl_att and pub_att for immigration and energy, same fields as `web/data.js`), and three charts.

## Limits to state in the article

- **Germany has no parliament data here** (ParlaCAP has no Bundestag). Next step: Bundestag open data or GermaParl, classified with the ParlaCAP model.
- The mirror is a **subset** of ParlaCAP (1.86 M of about 8 M speeches); Italy is thin (about 1,000 speeches per half-year). The official corpus is on CLARIN.SI.
- CAP labels come from a classifier, not from humans.
- Four mappings are weak (terrorism, rich-poor gap, EU relations, infrastructure): results are also given on the 9 solid topics only.
- YouGov samples are online panels of about 1,000 to 2,000 adults per country. The French Aug-16 wave is dropped: YouGov's chart repeats the UK figures there.
- Eurobarometer (QA3a, same question) only publishes PDF annexes; it is the natural cross-check and would add Germany and more EU countries on the public side.
