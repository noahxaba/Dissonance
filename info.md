# Dissonance — immigration study handoff

This handoff is for the developer continuing the Dissonance website. The study compares the tone of parliamentary speech and YouTube comments around selected immigration votes in France, Italy, and the United Kingdom. It also compares survey support with parliamentary votes where a sufficiently close question exists. Preserve the current layout, map, topic switch, and date control. The existing 2025 study dates are separate from the prototype timeline. Keep the other topics explicitly marked as simulated.

## What is live in the local working tree

- The edited static site is in `dissonance-site/`. The repository also contains a separate `website/` directory. Check the deployment root and upstream changes before integrating.
- The immigration map has three metric modes: **Valence**, **Arousal**, and **Political alignment**. Its study data come from `dissonance-site/js/immigration-data.js`. This file contains aggregate results only.
- For the emotion modes, the map and detail labels show the Wasserstein distance as a percentage of its 0–1 scale. Green means the posterior median of YouTube minus parliamentary mean is positive, red means it is negative, and darker colours indicate a larger distribution gap. The sign can be uncertain even when the gap is appreciable.
- Political alignment uses a signed difference in **percentage points**, with green for more support in the survey, red for more support in Parliament, and zero as neutral. Countries without comparable data are grey. The old composite of emotion gaps is no longer the political alignment measure.
- The existing country details have basic paired histogram bars. Improve these in place using the requirements below. Keep historic charts and rankings for the simulated prototype topics. Immigration has no estimated historical time series.

## Source data and policy cases

| Country | Main vote used for tone comparison | Official votes for / against | Main YouTube sample |
|---|---|---:|---:|
| France | 8 July 2025, National Assembly vote 2958 on extending administrative detention for certain convicted foreigners | 303 / 168 | 411 comments across 12 videos |
| Italy | 15 May 2025, Chamber of Deputies vote 481/57, conversion of Decree 37/2025 on use of the Albania centres | 126 / 80 | 243 comments across 24 videos |
| United Kingdom | 12 May 2025, Commons division 2019, a binding annual cap on non-visitor visas | 94 / 315 | 826 comments across 16 videos |

The UK has another division from the same debate, 2017, on a strategy for safe asylum routes (90 for, 318 against). It is a distinct proposal. The UK emotion gap uses **six excerpts linked to division 2019**. There are 15 records for division 2017, and the two case extracts overlap at least once. Avoid pooling them for the main gap. France and Italy each had one abstention in the corresponding official results. The political denominator is votes for plus votes against.

YouTube candidates were sourced through the official API. Each primary case pools comments posted within seven days before, on the day of, and within seven days after the vote. The supplemental search looked up videos as far as 90 days from the vote, while comments for related events were collected around their respective events. The French expanded set includes reaction to the August constitutional decision on detention. The Italian expanded set includes the March Albania decree announcement, reporting on the centres in April, and the August European court decision. The new UK videos are inside the primary window. Collection used top-level comments, stripped handles and obvious contact strings, and did not export commenter names or account identifiers. The Bayesian input de-duplicates normalized text within a country/video.

| Country | Original raw vote-window comments | Original related-event raw comments | Original emotion-filtered vote / related | New scored comments | Final expanded comments / videos |
|---|---:|---:|---:|---:|---:|
| France | 1,317 | 456 | 411 / 175 | 20 related | 606 / 20 |
| Italy | 1,107 | 1,195 | 243 / 287 | 125 related | 655 / 34 |
| United Kingdom | 3,615 | — | 563 / — | 263 in vote window | 826 / 16 |

The original filtered vote-window counts before / day / after were France 345 / 8 / 58, Italy 70 / 18 / 155, UK 16 / 379 / 168. The initial affect dataset contained 1,679 comments. The supplemental 408 scored comments brought the expanded count to **2,087 comments in 70 videos**. The final vote-window fit contains **1,480** comments. The goal of 1,000 usable comments per country was not reached.

Public-opinion inputs are separate: ESS Round 11 (2023–24) responses on admission from poorer countries outside Europe and perceived economic/cultural effects, and YouGov 2025 aggregates on immigration levels, effects, reducing admissions, and related tradeoffs. These questions provide context and generally do not match the policy text. Free-text comments supply public emotion estimates, and survey responses supply political support estimates.

## Text scoring

1. An early mDeBERTa stance experiment tested two hypotheses per policy, one for support and one for opposition. It was exploratory. The old site pipeline also had a lexical demonstration mode. Neither provides the political map values.
2. The YouTube emotion gate uses `MoritzLaurer/mDeBERTa-v3-base-xnli-multilingual-nli-2mil7` and localized English, French, and Italian hypotheses about whether the writer expresses emotion. Keep comments with entailment probability **at least 0.70**. This is a model confidence cutoff for detecting an emotional expression. It is separate from the arousal score. The cutoff is exploratory and has not been calibrated against a manually labelled sample.
3. Valence and arousal use the original **Mendes and Martins XLM-RoBERTa Large MSE** checkpoint. The model predicts both values from text on the authors' 0–1 scale using hard sigmoid. It was used for both streams. The outputs describe the text and should not be presented as a diagnosis, political stance, or inferred feelings of a whole population. [Paper](https://arxiv.org/abs/2302.14021) · [Checkpoint and code](https://github.com/gmendes9/multilingual_va_prediction#models).
4. Parliamentary excerpts up to 200 tokens were scored whole. Longer ones were divided at sentence boundaries, targeting blocks of about 85 tokens, with one sentence of overlap when feasible. Oversized individual sentences were split by token offsets. A speech's score is the mean of block scores weighted by newly covered tokens. Peak arousal is recorded separately. The Italian eight-excerpt pilot found mean absolute whole-vs-block differences of 0.021 (valence) and 0.030 (arousal). The British eight-excerpt pilot found 0.042 and 0.027. Both pilots used excerpts that fit whole, so they are limited evidence about long speeches. Segment verification checked throughput, textual coverage, and the token limit.

| Country | Broad parliamentary sessions | Broad excerpts | Excerpts linked to the main vote | Original filtered YouTube mean valence / arousal |
|---|---:|---:|---:|---:|
| France | 5 | 3,063 | 79 | 0.353 / 0.551 |
| Italy | 5 | 286 | 73 | 0.378 / 0.603 |
| United Kingdom | 8 | 897 | 6 | 0.341 / 0.492 |

The broad corpus has 4,246 excerpts, including 778 segmented and 3,468 scored whole. The separate vote-linked corpus has 173 records across four cases, including 93 segmented and 80 scored whole. The UK corpus is collected as paragraphs, France and Italy as interventions. Procedural and short excerpts remain marked in the broad corpus. The supplemental public lot alone had mean valence/arousal of 0.318/0.491 in France, 0.326/0.627 in Italy, and 0.349/0.487 in the UK. These descriptive means differ from Bayesian, video-weighted estimates.

## Bayesian distributions and distance

- Bin valence and arousal separately into ten equal-width bins from 0 to 1, with the final bin including 1.
- Fit a hierarchical Dirichlet–multinomial by country and metric. The country reference has a Dirichlet(1,…,1) prior. Each video's bin probabilities have prior Dirichlet(κ × country reference). The prior on κ is log-normal with median 10 and log standard deviation 1. Sensitivity runs used medians 3 and 30. Across expanded YouTube fits these alternatives changed per-video posterior means by at most 0.01655 in total variation. Maximum split R-hat in the main fits was 1.021, in UK valence.
- The public mixture averages video distributions **at each posterior draw**, with equal video weights as the headline estimate. The equal-comment variant is a sensitivity comparison. The strongest weighting effect in the vote window was French arousal, with 0.071 total variation between weighting schemes. The France and Italy vote-window fits were recomputed using only comments from that case, including when an uploader's video appears in multiple events. UK primary and expanded inputs coincide.
- For Parliament, the broad corpus uses the same hierarchical model by session within country. Maximum split R-hat was 1.005, and prior sensitivity was at most 0.015 total variation. In the vote-linked corpus, use a separate symmetric Dirichlet(1,…,1) prior for each case because there are too few independent debates to estimate between-session variation reliably.
- Store 6,000 posterior draws per fit. Compute **Wasserstein-1** for each paired draw over the shared bin midpoints. For 0.1-wide bins, this is 0.1 times the sum of the absolute cumulative mass differences over the nine internal bin boundaries. Report the median and central 95% credible interval. Retain the signed mean difference as a separate statistic. Intervals are conditional on the sampling and model assumptions.

| Country | Valence gap [95% CrI] | Arousal gap [95% CrI] | Median YouTube minus Parliament mean: valence / arousal |
|---|---:|---:|---:|
| France | 0.111 [0.080–0.145] | 0.033 [0.019–0.057] | −0.100 / −0.010 |
| Italy | 0.063 [0.042–0.085] | 0.064 [0.045–0.083] | +0.009 / +0.008 |
| United Kingdom | 0.145 [0.076–0.249] | 0.070 [0.032–0.152] | −0.127 / −0.028 |

The 95% intervals for signed arousal mean differences include zero for all three countries. The UK estimates have wide intervals due in part to the six parliamentary excerpts. The sample represents emotion-filtered comments on the selected videos and the available parliamentary excerpts. It does not support national population inference, causal claims about the vote changing emotions, or comparisons across years. The expanded corpus is a secondary view of related events and is not used for the main same-vote gap.

## Political alignment

For each comparable survey question, subtract the mean parliamentary percentage in favour from the survey percentage in support, counting each equivalent proposal once. The country indicator is the mean of those differences, with equal weight per comparable question. Show the coverage and the source dates. Do not use a broad immigration question to score a narrow policy.

- **United Kingdom +18.0 pp:** 41% favoured a fixed cap on arrivals in a 2025 YouGov poll, and 94 of 409 valid votes (23.0%) favoured the binding cap on non-visitor visas. There is one policy-level comparison. The wording and scope differ, and the site discloses that distinction. [YouGov report](https://lordsbusiness.parliament.uk/Document/100076/Pdf?subType=Standard) · [Official vote](https://votes.parliament.uk/votes/commons/division/2019).
- **France −10.4 pp (broad estimate):** average survey support was 53.5% across reducing admissions (56%) and halting admissions with required departures (51%). Average support across the detention and Mayotte citizenship votes was 63.9%. [YouGov EuroTrack](https://ygo-assets-websites-editorial-emea.yougov.net/documents/Eurotrack_immigration_compiled.pdf) · [Detention vote](https://www.assemblee-nationale.fr/dyn/17/scrutins/2958) · [Mayotte vote](https://www.assemblee-nationale.fr/dyn/17/scrutins/738).
- **Italy −11.2 pp (broad estimate):** average survey support was 50.5% across reducing admissions (50%) and halting admissions with required departures (51%). Average support across the Albania centres and citizenship votes was 61.7%. [YouGov EuroTrack](https://ygo-assets-websites-editorial-emea.yougov.net/documents/Eurotrack_immigration_compiled.pdf) · [Albania vote](https://documenti.camera.it/apps/votazioni/votazionitutte/schedaVotazione.asp?RifVotazione=481_57&legislatura=19&tipo=dettaglio) · [Citizenship bill](https://www.camera.it/leg19/126?idDocumento=2402&leg=19).

France and Italy use an explicitly labelled thematic fallback because no equivalent survey–vote pair was verified. The map shows these estimates for coverage. The questions and votes are weighted equally within their respective sources, and their measures differ. The resulting gaps describe contrasts between selected measures and are less directly comparable than the UK policy-level pair.

## Website task: make the distributions easy to understand

Please add or refine the distribution charts in the **existing immigration country detail panel**. Use the current visual language and keep the overview and map controls intact.

1. Show **two compact paired histograms**, one for valence and one for arousal. Use the ten common score bins and plot the posterior mean probability for each bin, with one bar per source, labelled **YouTube comments** and **Parliamentary excerpts**. Make the y-axis a percentage *of the estimated distribution* and the x-axis the score from 0 to 1. Keep the y-scale consistent across countries for each metric. Use a clear legend, accessible contrast, and two series styles that remain distinguishable without colour. Support mobile layouts and keyboard or screen-reader access to the values.
2. Add a short explainer next to the charts. Suggested copy: **“Valence is the emotional tone of the text, from negative to positive. Arousal is how calm or intense it sounds. For example, a calm complaint and an angry complaint can both have negative valence, but the angry one has higher arousal.”** A short chart-reading hint can say **“Taller bars mean more of the sample falls in that score range. Greater separation between the two series means their distributions differ more.”**
3. Give each chart one headline value, the **gap and its 95% credible interval**. For the gap, % refers to the 0–1 distance scale. For the bars, % refers to probability in a score range. Explain this distinction in a short tooltip or expandable “How we measure it” note. Keep per-bin uncertainty optional, such as an accessible tooltip or expandable chart details, so the default view stays readable.
4. Show sample counts and the vote date under the country title. Use short caveats near the relevant data. Label the public sample as **comments with detected emotion**. Use the matched vote window by default. If showing the expanded sample, make the scope explicit and keep the same-vote gap tied to the original window.
5. Keep survey/vote coverage and the political gap on the political alignment view. Never reuse the emotion histograms as evidence of political support. Check France, Italy, UK, a grey country, and a simulated topic on both desktop and mobile.

## Files and reproduction

The analysis workspace is the sibling directory `../parliament_vs_public/` relative to this repository. The deployment should use only safe, aggregated values embedded in or exported to the site. Do not deploy raw comments, credentials, full research datasets, or model weights.

| Source or output | Path under the analysis directory |
|---|---|
| Source notes, survey wording and aggregate survey responses | `reports/data_sources.md`, `backend/immigration_questions.json`, `backend/yougov_immigration_2025.json`, `data/ess_responses.json` |
| Videos, collection provenance and original text exports | `data/youtube_comments_2025/manifest.json`, `data/youtube_comments_2025/related_events/manifest.json`, country/window CSVs |
| Emotion-filtered and scored public comments | `data/youtube_comments_2025/emotion_filtered/`, `data/youtube_comments_2025/valence_arousal_scores.csv`, `data/youtube_comments_2025/valence_arousal_scores_supplemental.csv` |
| Vote totals, case definitions and speech scores | `data/parliamentary_cases/restrictions_2025/cases.json`, `votes.csv`, `speeches_scored.csv`, `speech_blocks_scored.csv` in that directory |
| Broad parliamentary data | `data/immigration_speeches_2025/manifest.json`, `speeches_scored.csv`, `speech_blocks_scored.csv` in that directory |
| Bayesian YouTube results | `data/youtube_comments_2025/video_distributions.json`, `aggregate_distributions.json`, `distribution_gaps.json`, and the corresponding posterior NPZ files in that directory |
| Bayesian Parliament results | `parliament_distributions.json` and `parliament_distribution_draws.npz` in each parliamentary corpus directory |

Relevant scripts, in pipeline order: `collect_youtube_comments.py`, `score_youtube_emotions.py`, `score_youtube_valence_arousal.py`, `import_immigration_speeches.py`, `score_parliament_valence_arousal.py`, `estimate_youtube_distributions.py`, `estimate_parliament_distributions.py`, `aggregate_youtube_distributions.py`, and `calculate_distribution_gaps.py`. They are under `../parliament_vs_public/scripts/`. The supplemental affect CSV was scored separately using the same checkpoint and cutoff.

To preview the existing static version, from the repository root run:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory dissonance-site
```

Then open `http://127.0.0.1:8765/`. The map uses the site's existing Three.js dependency.
