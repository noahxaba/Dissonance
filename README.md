# hickathon-team57


Team 57 at the Hi!PARIS Hi!ckathon 2026 (ENSTA Paris, 27 to 30 November 2026).
Theme: **AI and democracy**. We predict two emotion scores (valence and arousal)
for parliamentary speeches, then use them to say something about democratic debate.

**Our research question: "Does emotion rise before elections?"**
We look at how valence and arousal in parliamentary speeches change as a national
election approaches, and whether it is the same in every parliament.

## Team and roles

| Who | Role | Label |
|---|---|---|
| Madhav | Model and leaderboard | `role: model (Madhav)` |
| Prakhar | Data, validation and planning | `role: data & planning (Prakhar)` |
| Vitor | Statistics and bias, election analysis | `role: stats & bias (Vitor)` |
| Tristan | Web page (mockup) | `role: web (Tristan)` |
| Noah | Coordination, article, White Book, video, pitch | `role: coordination (Noah)` |

Pairs, so nobody is ever blocked: Madhav and Prakhar review each other's code,
Vitor feeds the numbers to Noah, Tristan and Noah build the web page + pitch story together.

## How we track work

- **One GitHub issue per task.** The owner is in the title (`[Name]`) and in the role label.
- **Due dates** are in the title and in a `due: <day>` label. All times are Paris time. `urgent` marks what blocks others.
- **Board:** move your card To do → In progress → Done (see the Projects tab).
- Post results (scores, findings, links) as a comment on the issue, so everyone can find them.
- Check-in every 3 to 4 hours, 10 minutes: done / next / blocked.

## Key deadlines (Paris time)

| When | What |
|---|---|
| Fri 27, 23:59 | HFactory access for all, targets and metric confirmed, baselines + first submission, **date check on every speech** |
| Sat 28, 10:00 | Election dates table for every country covered |
| Sat 28, 12:00 | Validation scheme + main model validated |
| Sat 28, 18:00 | Team meeting: product idea and pitch outline frozen |
| Sat 28, 22:00 | Bias table, election charts, web page v1, article draft, video script v1 |
| Sun 29, 10:00 | Article and White Book final, rehearsal of the live code check on 10,000 rows |
| **Sun 29, 14:00** | **Everything submitted on HFactory (target)** |
| **Sun 29, 16:00** | **Hard deadline** |
| Sun 29, 16:00 to 17:00 | Live code check with the jury |
| Mon 30 | Live pitch if we are among the 12 finalists |

## Rules to remember

- No pre-trained models, no AutoML. Generative AI tools in free versions only. No personal GPU, no scraping.
- Do not reconstruct the targets or test data from public sources.
- Every code file starts with an LGPL v3 licence header mentioning the Hi!ckathon.
- Never attribute intentions or emotions to a named person: we talk about institutions, topics and periods.
- Article: 2 pages max. White Book: 1 page max. Video: 2:30 to 3:00, no editing. Leaderboard: 10 submissions max.
