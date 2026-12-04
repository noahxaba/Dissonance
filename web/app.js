/* =====================================================================
   APP LOGIC. You should not need to edit this file:
   texts are in content.js, numbers in data.js, colours in styles.css.
   ===================================================================== */
(function () {
  "use strict";
  const C = window.CONTENT, D = window.DATA, M = window.MAP_SHAPES;
  const COUNTRIES = ["UK", "FR", "DE", "IT"];
  const THEMES = Object.keys(C.themes);
  const MEASURES = Object.keys(C.measures);
  const $ = (s) => document.querySelector(s);
  const el = (tag, attrs = {}, html = "") => {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
    if (html) e.innerHTML = html;
    return e;
  };
  const prop = (theme, c) => C.themes[theme].proposition.replace(/\{country\}/g, c ? C.countries[c] : C.mapCountryWord);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- State (kept in the URL so a link opens the same view) ---------- */
  const params = new URLSearchParams(location.search);
  const state = {
    theme: THEMES.includes(params.get("t")) ? params.get("t") : THEMES[0],
    measure: MEASURES.includes(params.get("m")) ? params.get("m") : "gap",
    period: D.periods.includes(params.get("p")) ? params.get("p") : D.periods[0],
    country: COUNTRIES.includes(params.get("c")) ? params.get("c") : "UK",
  };
  function saveState() {
    const q = new URLSearchParams({ t: state.theme, m: state.measure, p: state.period, c: state.country });
    history.replaceState(null, "", "?" + q.toString() + location.hash);
  }

  /* ---------- Colours read from styles.css ---------- */
  const css = getComputedStyle(document.documentElement);
  const v = (name) => css.getPropertyValue(name).trim();
  const hex2rgb = (h) => { h = h.replace("#", ""); if (h.length === 3) h = h.split("").map((x) => x + x).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
  const mix = (a, b, t) => { const A = hex2rgb(a), B = hex2rgb(b); return "rgb(" + A.map((x, i) => Math.round(x + (B[i] - x) * t)).join(",") + ")"; };
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  function diverging(x, lo, hi, negColor, posColor) {
    const mid = v("--mid");
    if (x >= 0) return mix(mid, posColor, clamp(x / hi, 0, 1));
    return mix(mid, negColor, clamp(x / lo, 0, 1));
  }
  const verdictColor = (k) => v("--" + k);

  /* ---------- Core method: computing the gap ---------- */
  function getRow(country, theme, period) {
    return D.rows.find((r) => r.country === country && r.theme === theme && r.period === period);
  }
  function parlNet(r) {
    return r.gov_share * (r.gov_sup - r.gov_opp) + (1 - r.gov_share) * (r.opp_sup - r.opp_opp);
  }
  function moeNet(sup, opp, n) { // 95% margin of error on (support - oppose), in points
    const s = sup / 100, o = opp / 100;
    return 196 * Math.sqrt(Math.max(s + o - (s - o) ** 2, 0) / n);
  }
  function moeShare(p, n) { const x = p / 100; return 196 * Math.sqrt(x * (1 - x) / n); }

  function rawVerdict(pNet, pubNet, attGap) {
    const R = D.rules;
    const opposite = Math.sign(pNet) !== Math.sign(pubNet);
    if (opposite && Math.abs(pNet) >= R.minLean && Math.abs(pubNet) >= R.minLean && Math.abs(pNet - pubNet) >= R.minStanceGap)
      return "misrepresented";
    if (attGap >= R.minAttentionGap) return "unrepresented";
    return "aligned";
  }
  // The verdict must survive the margin of error, otherwise it is "uncertain".
  function evaluate(r, o = {}) {
    const x = Object.assign({}, r, o);
    const pN = parlNet(x), pubN = x.pub_sup - x.pub_opp, att = x.pub_att - x.parl_att;
    const mN = moeNet(x.pub_sup, x.pub_opp, x.n_survey), mA = moeShare(x.pub_att, x.n_survey);
    const base = rawVerdict(pN, pubN, att);
    let robust = true;
    for (const dn of [-mN, 0, mN]) for (const da of [-mA, 0, mA]) if (rawVerdict(pN, pubN + dn, att + da) !== base) robust = false;
    const low = x.n_speeches < D.rules.minSpeeches || x.n_survey < D.rules.minSurvey;
    return { key: robust ? base : "uncertain", lean: base, parlNet: pN, pubNet: pubN, attGap: att, moeNet: mN, moeAtt: mA, low, row: x };
  }

  /* ---------- Measures shown on the map ---------- */
  const fmtSigned = (x, d = 0) => (x > 0 ? "+" : x < 0 ? "−" : "") + Math.abs(x).toFixed(d);
  function measureValue(measure, r) {
    const e = evaluate(r);
    switch (measure) {
      case "gap": return { color: verdictColor(e.key), text: C.verdicts[e.key].label };
      case "attention": return { color: diverging(e.attGap, -30, 30, v("--aligned"), v("--unrepresented")), text: fmtSigned(e.attGap) + " pts" };
      case "stanceParl": return { color: diverging(e.parlNet, -60, 60, v("--neg"), v("--pos")), text: fmtSigned(e.parlNet) };
      case "stancePublic": return { color: diverging(e.pubNet, -60, 60, v("--neg"), v("--pos")), text: fmtSigned(e.pubNet) };
      case "valence": return { color: diverging(r.valence, -0.5, 0.5, v("--neg"), v("--pos")), text: fmtSigned(r.valence, 2) };
      case "arousal": return { color: mix(v("--mid"), v("--ink"), clamp((r.arousal - 0.2) / 0.7, 0, 1)), text: r.arousal.toFixed(2) };
    }
  }
  function legendHTML(measure) {
    const ramp = (a, b, c, l, r) => `<div class="ramp"><span>${l}</span><div class="ramp-bar" style="background:linear-gradient(90deg,${a},${b},${c})"></div><span>${r}</span></div>`;
    switch (measure) {
      case "gap": return ["aligned", "misrepresented", "unrepresented", "uncertain"].map((k) => `<span><i class="sw" style="background:${verdictColor(k)}"></i>${C.verdicts[k].label}</span>`).join("");
      case "attention": return ramp(v("--aligned"), v("--mid"), v("--unrepresented"), "Parliament talks more", "Public cares more");
      case "stanceParl":
      case "stancePublic": return ramp(v("--neg"), v("--mid"), v("--pos"), "Oppose", "Support");
      case "valence": return ramp(v("--neg"), v("--mid"), v("--pos"), "Negative", "Positive");
      case "arousal": return ramp(v("--mid"), mix(v("--mid"), v("--ink"), 0.5), v("--ink"), "Calm", "Heated");
    }
  }

  /* ---------- Static texts ---------- */
  function fillTexts() {
    document.querySelectorAll("[data-text]").forEach((n) => { n.textContent = C[n.dataset.text]; });
    document.querySelectorAll("[data-nav]").forEach((n) => { n.textContent = C.nav[n.dataset.nav]; });
    $("#hero-kicker").textContent = C.hero.kicker;
    $("#hero-title").textContent = C.hero.title;
    $("#hero-subtitle").textContent = C.hero.subtitle;
    $("#try-it").textContent = C.hero.tryButton;
    $("#explore").textContent = C.hero.secondaryButton;
    $("#country-intro").textContent = C.country.intro;
    $("#lab-title").textContent = C.lab.title;
    $("#lab-intro").textContent = C.lab.intro;
    $("#lab-reset").textContent = C.lab.reset;
    $("#report-title").textContent = C.report.title;
    $("#report-intro").textContent = C.report.intro;
    $("#data-title").textContent = C.data.title;
    $("#data-intro").textContent = C.data.intro;
    $("#method-title").textContent = C.method.title;
    $("#method-body").innerHTML = C.method.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("");
    $("#footer").textContent = C.footer;
    document.title = C.siteTitle + " · " + C.tagline;
  }

  /* ---------- Map ---------- */
  function buildMap() {
    const svg = $("#map-svg");
    svg.setAttribute("viewBox", `0 0 ${M.W} ${M.H}`);
    let s = `<defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="rgba(255,255,255,.55)" stroke-width="2"/></pattern></defs>`;
    s += `<path class="other" d="${M.other}"/>`;
    for (const c of COUNTRIES) s += `<path class="ctry" id="shape-${c}" data-c="${c}" d="${M.main[c]}" tabindex="0" role="button" aria-label="${esc(C.countries[c])}"/>`;
    for (const c of COUNTRIES) s += `<path class="hatch" id="hatch-${c}" d="${M.main[c]}" fill="url(#hatch)"/>`;
    for (const c of COUNTRIES) { const [x, y] = M.labels[c]; s += `<text class="lbl" x="${x}" y="${y}" text-anchor="middle">${c}</text><text class="lbl lbl-sub" id="lbl-${c}" x="${x}" y="${y + 17}" text-anchor="middle"></text>`; }
    svg.innerHTML = s;
    svg.addEventListener("click", (e) => { const c = e.target.dataset && e.target.dataset.c; if (c) openCountry(c, true); });
    svg.addEventListener("keydown", (e) => { const c = e.target.dataset && e.target.dataset.c; if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openCountry(c, true); } });
  }
  function renderMap() {
    let anySim = false;
    for (const c of COUNTRIES) {
      const r = getRow(c, state.theme, state.period);
      const shape = $("#shape-" + c), lbl = $("#lbl-" + c), hatch = $("#hatch-" + c);
      if (!r) { shape.style.fill = v("--land"); lbl.textContent = "no data"; hatch.style.display = "none"; continue; }
      const mv = measureValue(state.measure, r), e = evaluate(r);
      shape.style.fill = mv.color;
      lbl.textContent = mv.text;
      hatch.style.display = r.simulated || e.low ? "" : "none";
      shape.classList.toggle("sel", c === state.country);
      anySim = anySim || r.simulated;
    }
    $("#legend").innerHTML = legendHTML(state.measure);
    $("#measure-help").textContent = C.measures[state.measure].help + " Hatching marks simulated or low data.";
    $("#map-proposition").innerHTML = `Proposition: <b>“${esc(prop(state.theme))}”</b>`;
    document.querySelectorAll(".badge-sim").forEach((b) => (b.hidden = !anySimulated()));
    document.querySelectorAll("#theme-seg button").forEach((b) => b.classList.toggle("on", b.dataset.t === state.theme));
  }
  function anySimulated() { return D.rows.some((r) => r.simulated); }
  function buildControls() {
    const seg = $("#theme-seg");
    for (const t of THEMES) {
      const b = el("button", { type: "button", "data-t": t, role: "tab" }, esc(C.themes[t].label));
      b.onclick = () => { state.theme = t; renderAll(); };
      seg.appendChild(b);
    }
    const ms = $("#measure-select");
    for (const m of MEASURES) ms.appendChild(el("option", { value: m }, esc(C.measures[m].label)));
    ms.value = state.measure;
    ms.onchange = () => { state.measure = ms.value; renderAll(); };
    const ps = $("#period-select");
    for (const p of D.periods) ps.appendChild(el("option", { value: p }, esc(p)));
    ps.value = state.period;
    ps.onchange = () => { state.period = ps.value; renderAll(); };
  }

  /* ---------- Country view ---------- */
  function bar(label, value, max, color, suffix = "%") {
    return `<div class="barrow"><span>${esc(label)}</span><div class="track"><div class="fill" style="width:${clamp((value / max) * 100, 0, 100)}%;background:${color}"></div></div><span class="val">${Math.round(value)}${suffix}</span></div>`;
  }
  function stack(label, sup, opp) {
    const neu = Math.max(0, 100 - sup - opp);
    return `<div class="stackrow"><span>${esc(label)}</span><div class="stack" title="${sup}% / ${neu}% / ${opp}%"><span style="width:${sup}%;background:${v("--pos")}"></span><span style="width:${neu}%;background:${v("--mid")}"></span><span style="width:${opp}%;background:${v("--neg")}"></span></div></div>`;
  }
  function gauge(x, lo, hi, left, right, grad) {
    const pct = clamp(((x - lo) / (hi - lo)) * 100, 0, 100);
    return `<div class="gauge" style="background:${grad}"><span class="dot" style="left:${pct}%"></span></div><div class="gauge-scale"><span>${left}</span><span>${right}</span></div>`;
  }
  function verdictBox(e, opts = {}) {
    const V = C.verdicts[e.key];
    let stat = "";
    if (e.lean === "unrepresented" || (e.key === "uncertain" && e.attGap > 0 && e.lean !== "misrepresented"))
      stat = `<span class="v-stat">${Math.round(e.row.pub_att)}% vs ${Math.round(e.row.parl_att)}%</span><span>public naming it a top issue vs share of speeches</span>`;
    else if (e.lean === "misrepresented")
      stat = `<span class="v-stat">${fmtSigned(e.parlNet)} vs ${fmtSigned(e.pubNet)}</span><span>net stance, parliament vs public</span>`;
    else
      stat = `<span class="v-stat">${fmtSigned(e.parlNet)} vs ${fmtSigned(e.pubNet)}</span><span>net stance, parliament vs public</span>`;
    const textColor = e.key === "uncertain" ? v("--ink") : "#fff";
    return `<div class="verdict" style="background:${verdictColor(e.key)};color:${textColor}">
      ${opts.title ? `<span style="font-size:.85rem;opacity:.9">${esc(opts.title)}</span>` : ""}
      <span class="v-label">${esc(V.label)}</span>
      <p class="v-text">${esc(V.text)}</p>
      ${stat}
      ${e.low ? `<p class="v-text"><b>Low data:</b> sample below our threshold.</p>` : ""}
    </div>`;
  }
  function renderCountry() {
    const c = state.country, r = getRow(c, state.theme, state.period);
    $("#country-title").textContent = `${C.countries[c]} · ${C.themes[state.theme].label}`;
    $("#country-picker").innerHTML = COUNTRIES.map((k) => `<button type="button" class="chip ${k === c ? "on" : ""}" data-c="${k}">${esc(C.countries[k])}</button>`).join("");
    $("#country-picker").querySelectorAll("button").forEach((b) => (b.onclick = () => openCountry(b.dataset.c, false)));
    if (!r) { $("#country-verdict").innerHTML = ""; $("#country-cards").innerHTML = `<div class="empty">No data for this selection.</div>`; return; }
    const e = evaluate(r), K = C.country;
    $("#country-verdict").innerHTML = verdictBox(e, { title: `${state.period} · “${prop(state.theme, c)}”` });
    const maxAtt = Math.max(r.parl_att, r.pub_att, 10) * 1.1;
    $("#country-cards").innerHTML = `
      <div class="card"><h3>${esc(K.attentionTitle)}</h3>
        ${bar(K.public, r.pub_att, maxAtt, v("--unrepresented"))}
        ${bar("Parliament", r.parl_att, maxAtt, v("--ink"))}
        <p class="note">${esc(K.attentionPublic)}. ${esc(K.attentionParl)}. Margin of error ±${e.moeAtt.toFixed(1)} pts.</p>
      </div>
      <div class="card"><h3>${esc(K.stanceTitle)}</h3>
        ${stack(K.government, r.gov_sup, r.gov_opp)}
        ${stack(K.opposition, r.opp_sup, r.opp_opp)}
        ${stack(K.public, r.pub_sup, r.pub_opp)}
        <div class="stack-legend"><span><i style="background:${v("--pos")}"></i>${esc(K.support)}</span><span><i style="background:${v("--mid")}"></i>${esc(K.neutral)}</span><span><i style="background:${v("--neg")}"></i>${esc(K.oppose)}</span></div>
        <p class="note">${esc(K.stanceNote)}</p>
      </div>
      <div class="card"><h3>${esc(K.temperatureTitle)}</h3>
        <p style="margin:0;font-size:.9rem">Valence <b>${fmtSigned(r.valence, 2)}</b></p>
        ${gauge(r.valence, -1, 1, "Negative", "Positive", `linear-gradient(90deg,${v("--neg")},${v("--mid")},${v("--pos")})`)}
        <p style="margin:12px 0 0;font-size:.9rem">Arousal <b>${r.arousal.toFixed(2)}</b></p>
        ${gauge(r.arousal, 0, 1, "Calm", "Heated", `linear-gradient(90deg,${v("--mid")},${v("--ink")})`)}
        <p class="note">${esc(K.sampleSize)}: ${r.n_speeches.toLocaleString("en")} ${esc(K.speeches)}, ${r.n_survey.toLocaleString("en")} ${esc(K.respondents)}.</p>
      </div>
      <div class="card"><h3>${esc(K.quotesTitle)}</h3><div class="empty">${esc(K.quotesPlaceholder)}</div></div>`;
  }
  function openCountry(c, scroll) {
    state.country = c;
    renderAll();
    if (scroll) $("#country").scrollIntoView({ behavior: "smooth" });
  }

  /* ---------- Simulation lab ---------- */
  const lab = {};
  const SLIDERS = [
    ["pub_sup", "publicSupport", 0, 100, 1],
    ["pub_opp", "publicOppose", 0, 100, 1],
    ["parl_att", "parlAttention", 0, 50, 1],
    ["pub_att", "publicAttention", 0, 60, 1],
    ["n_survey", "sampleSize", 100, 3000, 50],
    ["bots", "botShare", 0, 60, 1],
  ];
  function resetLab() {
    const r = getRow(state.country, state.theme, state.period);
    if (!r) return;
    Object.assign(lab, { pub_sup: r.pub_sup, pub_opp: r.pub_opp, parl_att: r.parl_att, pub_att: r.pub_att, n_survey: r.n_survey, bots: 10 });
    buildSliders();
    renderLab();
  }
  function buildSliders() {
    $("#lab-sliders").innerHTML = SLIDERS.map(([k, label, min, max, step]) =>
      `<div class="slider"><label for="s-${k}">${esc(C.lab[label])} <output id="o-${k}">${lab[k]}</output></label><input type="range" id="s-${k}" min="${min}" max="${max}" step="${step}" value="${lab[k]}"></div>`).join("");
    for (const [k] of SLIDERS) {
      $("#s-" + k).oninput = (ev) => {
        lab[k] = Number(ev.target.value);
        if (k === "pub_sup" && lab.pub_sup + lab.pub_opp > 100) { lab.pub_opp = 100 - lab.pub_sup; $("#s-pub_opp").value = lab.pub_opp; }
        if (k === "pub_opp" && lab.pub_sup + lab.pub_opp > 100) { lab.pub_sup = 100 - lab.pub_opp; $("#s-pub_sup").value = lab.pub_sup; }
        renderLab();
      };
    }
  }
  function renderLab() {
    const r = getRow(state.country, state.theme, state.period);
    if (!r) return;
    for (const [k] of SLIDERS) $("#o-" + k).textContent = lab[k] + (k === "n_survey" ? "" : "%");
    $("#lab-context").innerHTML = `${esc(C.countries[state.country])} · ${esc(C.themes[state.theme].label)} · ${esc(state.period)}. Parliament net stance stays at <b>${fmtSigned(parlNet(r))}</b>.`;
    const e = evaluate(r, { pub_sup: lab.pub_sup, pub_opp: lab.pub_opp, parl_att: lab.parl_att, pub_att: lab.pub_att, n_survey: lab.n_survey });
    // Social stream: bots campaign against the survey majority, so they pull the signal the other way.
    const b = lab.bots / 100, surveyNet = lab.pub_sup - lab.pub_opp;
    const botNet = surveyNet >= 0 ? -90 : 90;
    const socialNet = (1 - b) * surveyNet + b * botNet;
    const socialSup = clamp(Math.round((100 + socialNet) / 2 - 10), 0, 100), socialOpp = clamp(Math.round(socialSup - socialNet), 0, 100 - socialSup);
    const eSocial = evaluate(r, { pub_sup: socialSup, pub_opp: socialOpp, parl_att: lab.parl_att, pub_att: lab.pub_att, n_survey: 100000 });
    $("#lab-out").innerHTML = `
      ${verdictBox(e, { title: C.lab.surveySignal })}
      <div class="card">
        <h3>${esc(C.lab.surveySignal)} vs ${esc(C.lab.socialSignal)}</h3>
        ${stack("Survey", lab.pub_sup, lab.pub_opp)}
        ${stack("Social", socialSup, socialOpp)}
        <p class="note">${esc(C.lab.marginOfError)}: ±${e.moeNet.toFixed(1)} pts on net stance. Social media alone would say: <b>${esc(C.verdicts[eSocial.key].label)}</b>.</p>
        <p class="note">${esc(C.lab.botNote)}</p>
      </div>`;
  }

  /* ---------- Company report ---------- */
  function buildReport() {
    const R = C.report;
    const opt = (type, name, value, label, checked) => `<label><input type="${type}" name="${name}" value="${esc(value)}" ${checked ? "checked" : ""}><span class="chip">${esc(label)}</span></label>`;
    $("#report-form").innerHTML = `
      <fieldset><legend>${esc(R.sector)}</legend><div class="opts">${R.sectors.map((s, i) => opt("radio", "sector", s, s, i === 0)).join("")}</div></fieldset>
      <fieldset><legend>${esc(R.countries)}</legend><div class="opts">${COUNTRIES.map((c) => opt("checkbox", "country", c, C.countries[c], c === "IT" || c === "DE")).join("")}</div></fieldset>
      <fieldset><legend>${esc(R.themes)}</legend><div class="opts">${THEMES.map((t, i) => opt("checkbox", "theme", t, C.themes[t].label, i === 0)).join("")}</div></fieldset>
      <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" type="submit">${esc(R.generate)}</button><button class="btn btn-ghost" type="button" id="print-report">Save as PDF</button></div>`;
    $("#report-form").onsubmit = (ev) => { ev.preventDefault(); renderReport(); };
    $("#report-form").onchange = renderReport;
    $("#print-report").onclick = () => window.print();
    renderReport();
  }
  function renderReport() {
    const f = new FormData($("#report-form")), R = C.report;
    const countries = f.getAll("country"), themes = f.getAll("theme"), sector = f.get("sector");
    let rows = "";
    for (const t of themes) for (const c of countries) {
      const r = getRow(c, t, state.period);
      if (!r) continue;
      const e = evaluate(r), fg = e.key === "uncertain" ? v("--ink") : "#fff";
      rows += `<tr><td>${esc(C.countries[c])}</td><td>${esc(C.themes[t].label)}</td><td><span class="pill" style="background:${verdictColor(e.key)};color:${fg}">${esc(C.verdicts[e.key].label)}</span></td><td>${fmtSigned(e.parlNet)} / ${fmtSigned(e.pubNet)}</td><td>${Math.round(r.parl_att)}% / ${Math.round(r.pub_att)}%</td></tr>`;
    }
    $("#report-out").innerHTML = `
      <h3>${esc(sector)} · ${esc(state.period)} <span class="badge-sim">${esc(C.simulatedBadge)}</span></h3>
      <h3 style="margin-top:14px">${esc(R.gapSection)}</h3>
      ${rows ? `<div style="overflow-x:auto"><table class="report-table"><thead><tr><th>Country</th><th>Theme</th><th>Verdict</th><th>Stance parl. / public</th><th>Attention parl. / public</th></tr></thead><tbody>${rows}</tbody></table></div>` : `<div class="empty">Pick at least one country and one theme.</div>`}
      <h3>${esc(R.casesSection)}</h3>
      <div class="empty">${esc(R.casesEmpty)}</div>
      <p class="disclaimer">${esc(R.disclaimer)}</p>`;
    $("#report-out").querySelectorAll(".badge-sim").forEach((b) => (b.hidden = !anySimulated()));
  }

  /* ---------- Data register ---------- */
  function renderRegister() {
    $("#register").innerHTML = D.register.map((x) =>
      `<div class="reg-row"><b>${esc(x.data)}</b><span class="status ${esc(x.status)}">${esc(C.data[x.status] || x.status)}</span><span class="src">${esc(x.source)}</span></div>`).join("");
  }

  /* ---------- Nav highlight ---------- */
  function watchSections() {
    const links = [...document.querySelectorAll(".tabs a")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) links.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id)); });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["map", "country", "lab", "report", "data", "method"].forEach((id) => io.observe(document.getElementById(id)));
  }

  /* ---------- Try it ---------- */
  function tryIt() {
    state.theme = "immigration"; state.country = "UK"; state.period = D.periods[0]; state.measure = "gap";
    $("#measure-select").value = "gap"; $("#period-select").value = state.period;
    renderAll();
    $("#map").scrollIntoView({ behavior: "smooth" });
    setTimeout(() => $("#country").scrollIntoView({ behavior: "smooth" }), 1400);
  }

  function renderAll() {
    saveState();
    renderMap();
    renderCountry();
    resetLab();
    renderReport();
  }

  fillTexts();
  buildControls();
  buildMap();
  buildReport();
  renderRegister();
  $("#try-it").onclick = tryIt;
  $("#lab-reset").onclick = resetLab;
  renderAll();
  watchSections();
  if (params.has("try")) tryIt();
})();
