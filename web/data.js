/* =====================================================================
   DATA: the numbers behind the map. One line = one country, theme, period.
   All values below are SIMULATED placeholders. Replace them with real
   results when they are ready, and set simulated: false on that line.

   Column meaning (all percentages are 0 to 100):
   parl_att   share of parliament speeches on the theme
   pub_att    share of the public naming the theme a top issue
   Propositions (texts in content.js):
     immigration: "Immigration levels in [country] should be reduced"
     energy:      "[country] should generate more of its electricity from nuclear power" (ESS question)
   gov_sup / gov_opp   government-side speeches supporting / opposing the proposition
   opp_sup / opp_opp   opposition-side speeches supporting / opposing
   gov_share  share of theme speeches given by the government side (0 to 1)
   pub_sup / pub_opp   survey respondents supporting / opposing
   valence    parliament language, -1 (negative) to +1 (positive)
   arousal    parliament language, 0 (calm) to 1 (heated)
   n_speeches, n_survey   sample sizes
   ===================================================================== */
window.DATA = {
  periods: ["2019-2022", "2015-2018"],

  rows: [
    // ---------- Immigration ----------
    { country: "UK", theme: "immigration", period: "2019-2022", parl_att: 4,  pub_att: 38, gov_sup: 64, gov_opp: 14, opp_sup: 22, opp_opp: 50, gov_share: 0.55, pub_sup: 56, pub_opp: 24, valence: -0.31, arousal: 0.71, n_speeches: 3120, n_survey: 1650, simulated: true },
    { country: "FR", theme: "immigration", period: "2019-2022", parl_att: 9,  pub_att: 22, gov_sup: 20, gov_opp: 46, opp_sup: 41, opp_opp: 33, gov_share: 0.50, pub_sup: 58, pub_opp: 22, valence: -0.24, arousal: 0.66, n_speeches: 2410, n_survey: 1010, simulated: true },
    { country: "DE", theme: "immigration", period: "2019-2022", parl_att: 11, pub_att: 16, gov_sup: 18, gov_opp: 52, opp_sup: 35, opp_opp: 38, gov_share: 0.52, pub_sup: 34, pub_opp: 41, valence: -0.12, arousal: 0.48, n_speeches: 2980, n_survey: 1520, simulated: true },
    { country: "IT", theme: "immigration", period: "2019-2022", parl_att: 12, pub_att: 19, gov_sup: 58, gov_opp: 20, opp_sup: 30, opp_opp: 44, gov_share: 0.55, pub_sup: 52, pub_opp: 28, valence: -0.28, arousal: 0.69, n_speeches: 1870, n_survey: 1020, simulated: true },

    { country: "UK", theme: "immigration", period: "2015-2018", parl_att: 9,  pub_att: 30, gov_sup: 60, gov_opp: 16, opp_sup: 28, opp_opp: 44, gov_share: 0.55, pub_sup: 61, pub_opp: 21, valence: -0.27, arousal: 0.64, n_speeches: 3400, n_survey: 1600, simulated: true },
    { country: "FR", theme: "immigration", period: "2015-2018", parl_att: 10, pub_att: 18, gov_sup: 30, gov_opp: 38, opp_sup: 44, opp_opp: 28, gov_share: 0.50, pub_sup: 55, pub_opp: 25, valence: -0.20, arousal: 0.58, n_speeches: 2200, n_survey: 1000, simulated: true },
    { country: "DE", theme: "immigration", period: "2015-2018", parl_att: 15, pub_att: 41, gov_sup: 14, gov_opp: 58, opp_sup: 33, opp_opp: 40, gov_share: 0.52, pub_sup: 49, pub_opp: 33, valence: -0.18, arousal: 0.57, n_speeches: 3550, n_survey: 1500, simulated: true },
    { country: "IT", theme: "immigration", period: "2015-2018", parl_att: 13, pub_att: 33, gov_sup: 26, gov_opp: 44, opp_sup: 62, opp_opp: 14, gov_share: 0.55, pub_sup: 60, pub_opp: 22, valence: -0.33, arousal: 0.74, n_speeches: 1950, n_survey: 1030, simulated: true },

    // ---------- Energy ----------
    { country: "UK", theme: "energy", period: "2019-2022", parl_att: 7,  pub_att: 24, gov_sup: 30, gov_opp: 40, opp_sup: 66, opp_opp: 10, gov_share: 0.55, pub_sup: 70, pub_opp: 14, valence: -0.15, arousal: 0.55, n_speeches: 2700, n_survey: 1650, simulated: true },
    { country: "FR", theme: "energy", period: "2019-2022", parl_att: 10, pub_att: 14, gov_sup: 55, gov_opp: 18, opp_sup: 60, opp_opp: 15, gov_share: 0.50, pub_sup: 66, pub_opp: 16, valence: -0.05, arousal: 0.44, n_speeches: 2300, n_survey: 1010, simulated: true },
    { country: "DE", theme: "energy", period: "2019-2022", parl_att: 5,  pub_att: 29, gov_sup: 38, gov_opp: 30, opp_sup: 52, opp_opp: 22, gov_share: 0.52, pub_sup: 61, pub_opp: 20, valence: -0.10, arousal: 0.52, n_speeches: 2650, n_survey: 1520, simulated: true },
    { country: "IT", theme: "energy", period: "2019-2022", parl_att: 8,  pub_att: 17, gov_sup: 50, gov_opp: 22, opp_sup: 57, opp_opp: 17, gov_share: 0.55, pub_sup: 63, pub_opp: 18, valence: -0.08, arousal: 0.47, n_speeches: 1500, n_survey: 1020, simulated: true },

    { country: "UK", theme: "energy", period: "2015-2018", parl_att: 6,  pub_att: 6,  gov_sup: 28, gov_opp: 44, opp_sup: 58, opp_opp: 16, gov_share: 0.55, pub_sup: 52, pub_opp: 26, valence: 0.02, arousal: 0.38, n_speeches: 2100, n_survey: 1600, simulated: true },
    { country: "FR", theme: "energy", period: "2015-2018", parl_att: 8,  pub_att: 7,  gov_sup: 40, gov_opp: 30, opp_sup: 50, opp_opp: 20, gov_share: 0.50, pub_sup: 48, pub_opp: 28, valence: 0.05, arousal: 0.35, n_speeches: 1900, n_survey: 1000, simulated: true },
    { country: "DE", theme: "energy", period: "2015-2018", parl_att: 12, pub_att: 9,  gov_sup: 34, gov_opp: 36, opp_sup: 46, opp_opp: 26, gov_share: 0.52, pub_sup: 45, pub_opp: 30, valence: 0.08, arousal: 0.40, n_speeches: 3100, n_survey: 1500, simulated: true },
    { country: "IT", theme: "energy", period: "2015-2018", parl_att: 6,  pub_att: 5,  gov_sup: 42, gov_opp: 28, opp_sup: 48, opp_opp: 22, gov_share: 0.55, pub_sup: 50, pub_opp: 24, valence: 0.01, arousal: 0.37, n_speeches: 1400, n_survey: 1030, simulated: true },
  ],

  /* Rules that decide the verdict. The team can tune these numbers. */
  rules: {
    // Misrepresented: parliament and public lean opposite ways,
    // and their net stances differ by at least this many points.
    minStanceGap: 25,
    // A side "leans" only if |support - oppose| is at least this.
    minLean: 8,
    // Unrepresented: public attention minus parliament attention, in points.
    minAttentionGap: 15,
    // Below these sample sizes the map shows "low data" hatching.
    minSpeeches: 300,
    minSurvey: 500,
  },

  /* The data register shown on the "Data register" tab. status: real | simulated | planned */
  register: [
    { data: "UK, French, Italian debates to 2022", status: "planned", source: "ParlaMint 5.0 and ParlaCAP (CC BY 4.0)" },
    { data: "German debates", status: "planned", source: "Bundestag open data or GermaParl (licence to check)" },
    { data: "Parliament stance per speech", status: "simulated", source: "Target-aware stance classifier, accuracy to be published per language" },
    { data: "Valence and arousal of speeches", status: "simulated", source: "Team 57 model (Hi!ckathon leaderboard) and ParlaSent; validated on hand labels" },
    { data: "Public attention (top issues)", status: "planned", source: "Eurobarometer via GESIS; YouGov tracker for the UK" },
    { data: "Public stance", status: "simulated", source: "Surveys where a question matches; otherwise simulated distributions with stated assumptions" },
    { data: "Social posts and engagement", status: "simulated", source: "Synthetic posts with known stance, volume and bot bursts" },
    { data: "Company case library", status: "planned", source: "10 to 15 hand-checked cases, never invented" },
  ],
};
