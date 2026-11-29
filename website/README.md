# Dissonance

**What people ask for. What parliament talks about.**

Dissonance measures the gap between what citizens care about and what their parliament debates, country by country and issue by issue, across Europe and over thirty years. A second view shows companies how much political friction an activity meets in each country.

Prototype built for the Hi!ckathon #7 (HEC Paris × Institut Polytechnique de Paris, Hi! PARIS Center), theme "AI & Democracy".

> **All figures on this site are simulated.** They show how the tool works, not real results. No member of parliament is ever named.

---

## See the site

**Locally:** double-click `index.html`. It opens in your browser; an internet connection is needed for the fonts and the 3D map engine.

**Online with Vercel:**
1. On vercel.com, click **Add New › Project** and import the GitHub repository.
2. Set **Root Directory** to `website`, **Framework Preset** to `Other`, and leave the build command and output directory empty.
3. Click **Deploy**. Or, from this folder, run `npx vercel --prod`.

`_extras/` (pitch PDF, logo sources, older single-file version) is excluded from the deployment by `.vercelignore`.

**Online with GitHub Pages:**
1. Push this folder to a GitHub repository.
2. In the repository, go to **Settings › Pages**.
3. Under **Branch**, choose `main` and the root folder `/`, then **Save**.
4. After a minute, the site is live at `https://<your-account>.github.io/<repository-name>/`.

## What is in the folder

| File | What it does | Edit it to… |
|---|---|---|
| `index.html` | The page structure: opening screen, citizens view, companies view, footer | change headlines, sections, wording |
| `css/style.css` | The look of the site (colours, type, tiles, buttons with the lamp) | change colours, sizes, spacing |
| `css/intro.css` | The look of the opening screen | change the opening layout or timing of the fades |
| `js/app.js` | Everything that moves: simulated data, the 3D map, the year slider, the detail tiles, the rankings | change topics, companies, data, behaviour |
| `js/intro.js` | The opening animation: the D writes itself, its two half-bars miss each other, then it trembles | change the animation |
| `js/europe-data.js` | The shapes of the 30 countries on the map | normally never |
| `assets/logo/` | The Dissonance logo (white and black, SVG and PNG) | — |

## Common changes

**Colours.** At the top of `css/style.css`, in the `:root { … }` block:
- `--ink`, `--muted`, `--tile`: text and grey surfaces;
- `--ig1` to `--ig4`: the reds (parliament **ignores** an issue);
- `--ov1` to `--ov4`: the blues (parliament **over-debates** it);
- `--tune`: the pale green (parliament and public **in tune**);
- `--s0` to `--s4`: the scale used for polarisation and for companies.

**Issues (topics).** In `js/app.js`, the `TOPICS` list. Each issue has an `id`, a `name`, a typical gap (`base`), a typical polarisation (`pol`) and the survey question used for polarisation (`prop`).

**Companies.** In `js/app.js`, the `COMPANIES` list (each company has three business lines).

**Years.** In `js/app.js`, the `YEARS` list (one stop every five years, 1996 to 2026).

**Replacing the simulated data with real data.** The simulated numbers are generated in `js/app.js` (look for `GAP`, `POL` and `FR`). Each country/issue needs, per year:
- `traj`: the score from 0 to 100;
- for the gap: `people` (% of citizens naming the issue a top concern), `parl` (% of parliamentary speeches), `under` (true if parliament ignores the issue, false if it over-debates it);
- for polarisation: `split` (% for, % against, % undecided);
- the sample sizes come from the `basis()` function.

**The opening animation.** In `js/intro.js`, inside `begin()`: the durations (in milliseconds) of each step, the strength of the tremble (`tremble()`, value `11` for the half-bars, `4` and `0.9` for the whole letter) and the short dissonant chord (`chord()`; delete the `chord();` line to remove the sound).

## Rules to keep

- Never name a member of parliament, or attribute an intention or opinion to one.
- Keep "Simulated data" visible as long as figures are simulated.
- Describe the political climate; never give advice to companies.
- Do not commit the hackathon dataset to this repository: it must be deleted after the contest.

## Credits

- Map shapes: [Natural Earth](https://www.naturalearthdata.com/) (public domain).
- Fonts: Inter and Inter Tight (SIL Open Font License), via Google Fonts.
- 3D engine: [three.js](https://threejs.org/) r128 (MIT), via cdnjs.

## License

The present code is developed during a contest called « HI!CKATHON » organized at the request of HEC Paris and Institut Polytechnique de Paris, in the context of the Hi ! PARIS Center.

GNU LGPL v3. When you create the GitHub repository, you can add the full license text with **Add file › Create new file › LICENSE › Choose a license template › GNU Lesser General Public License v3.0**.
