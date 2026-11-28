/* =====================================================================
   CONTENT: every text shown on the site lives here.
   Change a sentence between the quotes, save, refresh the page.
   Keep the quotes "..." and the commas at the end of lines.
   ===================================================================== */
window.CONTENT = {
  siteTitle: "Dissonance",
  tagline: "Parliament vs Public: mapping the representation gap in Europe",

  hero: {
    kicker: "Dissonance · Parliament vs Public",
    title: "Does your parliament talk about what you care about?",
    subtitle:
      "We compare what national parliaments say with what the public thinks, theme by theme, and show the gap on a map.",
    tryButton: "Try it: immigration in the UK",
    secondaryButton: "Explore the map",
  },

  nav: {
    map: "Map",
    country: "Country",
    lab: "Simulation lab",
    report: "Company report",
    data: "Data register",
    method: "Method",
  },

  simulatedBadge: "Simulated",
  simulatedNote:
    "Values on this page are simulated to show how the system works. They say nothing about any real country.",

  themes: {
    immigration: {
      label: "Immigration",
      proposition: "Immigration levels in {country} should be reduced",
    },
    energy: {
      label: "Energy",
      proposition: "{country} should generate more of its electricity from nuclear power",
    },
  },

  // {country} is replaced by the country name (or by mapCountryWord on the map).
  mapCountryWord: "[country]",

  countries: {
    UK: "United Kingdom",
    FR: "France",
    DE: "Germany",
    IT: "Italy",
  },

  measures: {
    gap: {
      label: "Gap",
      help: "Aligned, misrepresented or unrepresented.",
    },
    attention: {
      label: "Attention gap",
      help: "Public attention minus parliament attention, in points.",
    },
    stanceParl: {
      label: "Stance: parliament",
      help: "Support minus opposition to the proposition, in parliament speeches.",
    },
    stancePublic: {
      label: "Stance: public",
      help: "Support minus opposition to the proposition, in surveys.",
    },
    valence: {
      label: "Valence",
      help: "How positive or negative parliament language is (from -1 to +1).",
    },
    arousal: {
      label: "Arousal",
      help: "How calm or heated parliament language is (from 0 to 1).",
    },
  },

  verdicts: {
    aligned: {
      label: "Aligned",
      text: "Parliament and public lean the same way and give the theme similar attention.",
    },
    misrepresented: {
      label: "Misrepresented",
      text: "Parliament leans one way, the public leans the other.",
    },
    unrepresented: {
      label: "Unrepresented",
      text: "The public cares a lot, parliament barely discusses it.",
    },
    uncertain: {
      label: "Too close to call",
      text: "The difference is within the margin of error. We do not call a gap.",
    },
  },

  country: {
    intro: "Government, opposition and public, side by side.",
    attentionTitle: "Attention",
    attentionParl: "Parliament: share of speeches on the theme",
    attentionPublic: "Public: share of people naming it a top issue",
    stanceTitle: "Position on the proposition",
    stanceNote: "Stance is not sentiment. An angry speech can support a policy.",
    temperatureTitle: "Temperature of the language",
    government: "Government",
    opposition: "Opposition",
    public: "Public",
    support: "Support",
    oppose: "Oppose",
    neutral: "Neutral",
    sampleSize: "Sample",
    speeches: "speeches",
    respondents: "survey respondents",
    quotesTitle: "What was said",
    quotesPlaceholder:
      "Real quotes from parliamentary transcripts (ParlaMint) will appear here. We never invent quotes.",
  },

  lab: {
    title: "Simulation lab",
    intro:
      "Move the sliders and watch the verdict change. This is how we test that the method reacts the right way.",
    publicSupport: "Public support (%)",
    publicOppose: "Public opposition (%)",
    parlAttention: "Parliament attention (% of speeches)",
    publicAttention: "Public attention (% naming it a top issue)",
    sampleSize: "Survey sample size",
    botShare: "Bot share in the social stream (%)",
    botNote:
      "Bots push the social signal away from the survey. That is why surveys, not social media, are our anchor for the public.",
    socialSignal: "Social media signal (simulated)",
    surveySignal: "Survey signal",
    marginOfError: "Margin of error",
    reset: "Reset to map values",
  },

  report: {
    title: "Company report",
    intro:
      "Pick a sector, countries and themes. The report shows the measured gap and documented past cases. It describes what happened. It does not recommend actions and does not forecast.",
    sector: "Sector",
    sectors: ["Logistics", "Energy and utilities", "Agri-food", "Construction", "Tech and AI"],
    countries: "Countries",
    themes: "Themes",
    generate: "Build the report",
    gapSection: "Measured gap",
    casesSection: "Comparable past cases",
    casesEmpty:
      "No case verified yet. Each case is checked by a person, with its sources, date and differences from today. We never invent cases.",
    disclaimer: "No advice and no forecast. We say \"this happened in these cases\", not \"this will happen to you\".",
  },

  data: {
    title: "Data register",
    intro: "Every dataset, marked real or simulated, with its source and assumptions.",
    colData: "Data",
    colStatus: "Status",
    colSource: "Source or method",
    real: "Real",
    simulated: "Simulated",
    planned: "Planned",
  },

  method: {
    title: "Method",
    paragraphs: [
      "For each country and theme we fix one proposition, for example \"Immigration levels in the UK should be reduced\". Every speech is labelled support, oppose, neutral or irrelevant.",
      "Attention compares the share of parliament speeches on a theme with the share of people who name it a top issue in surveys.",
      "Temperature uses valence (positive or negative language) and arousal (calm or heated language), predicted by our model.",
      "A gap is called only when the difference is larger than the margin of error. Otherwise we say it is too close to call.",
      "Colours are orange and blue on purpose: red and green would invite a \"good against bad\" reading.",
    ],
  },

  footer:
    "Dissonance · Team 57 · Hi!PARIS Hi!ckathon 2026. Parliament data: ParlaMint (CC BY 4.0). Map: Natural Earth.",
};
