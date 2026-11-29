/*
 * Dissonance — Hi!ckathon #7 (2026), "AI & Democracy".
 * The present code is developed during a contest called « HI!CKATHON » organized at the request of
 * HEC Paris and Institut Polytechnique de Paris, in the context of the Hi ! PARIS Center.
 * License: GNU LGPL v3 (https://www.gnu.org/licenses/lgpl-3.0.html)
 *
 * Builds the one-page company reports (reports/<id>.pdf) from the same data the site shows.
 * Usage: serve the site folder on http://localhost:8765, then `node tools/build-reports.js`.
 * Every company figure is SIMULATED. The reports describe the political climate; they give no advice and no forecast.
 */
const { chromium } = require('playwright');
const path = require('path');
const BASE = process.env.SITE || 'http://localhost:8765/';
const OUT = path.join(__dirname, '..', 'reports');
const DATE = process.env.REPORT_DATE || '29 November 2026';

const RAMP = ['#1F9A58', '#8FD0A6', '#F7F6F3', '#F2A19B', '#D33A33'];
function ramp(t) { t = Math.max(0, Math.min(1, t)) * (RAMP.length - 1); const i = Math.min(RAMP.length - 2, Math.floor(t)), f = t - i, a = RAMP[i], b = RAMP[i + 1];
  const ch = (h, k) => parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16); return '#' + [0, 1, 2].map(k => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * f).toString(16).padStart(2, '0')).join(''); }
const f2 = v => (v / 100).toFixed(2), sf2 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) / 100).toFixed(2);
const fLabel = f => f < 20 ? 'Supportive' : f < 40 ? 'Mostly supportive' : f < 60 ? 'Mixed' : f < 80 ? 'Resistant' : 'Hostile';
const tone = t => t < 30 ? 'favourable' : t < 55 ? 'neutral' : t < 75 ? 'critical' : 'hostile';
const the = (N, c) => (['GBR', 'NLD'].includes(c) ? 'the ' : '') + N[c];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function report(D, co) {
  const { FR, NAMES, CODES, TOPICS, GAP, NOW } = D;
  const lines = co.lines.map(l => {
    const F = FR[l.id], avg = Math.round(CODES.reduce((s, c) => s + F[c].f, 0) / CODES.length);
    const move = Math.round(CODES.reduce((s, c) => s + F[c].f - F[c].prev, 0) / CODES.length);
    const sorted = [...CODES].sort((x, y) => F[x].f - F[y].f);
    return { ...l, F, avg, move, best: sorted.slice(0, 2), worst: sorted.slice(-2).reverse(), topic: TOPICS.find(t => t.id === l.topic) };
  });
  /* compare public support (0-100) with how favourable parliament sounds (100 - tone score):
     public ahead = the public is more favourable than parliament; watch point = the reverse */
  const ahead = [], behind = [];
  for (const l of lines) for (const c of CODES) {
    const d = l.F[c], k = d.support - (100 - d.toneScore);
    if (k > 0 && d.support >= 45 && d.toneScore >= 55) ahead.push({ l, c, d, k });
    if (k < 0 && d.toneScore < 30) behind.push({ l, c, d, k: -k });
  }
  ahead.sort((a, b) => b.k - a.k); behind.sort((a, b) => b.k - a.k);
  const rising = [...lines].sort((a, b) => b.move - a.move)[0];
  const hardest = [...lines].sort((a, b) => b.avg - a.avg)[0];
  const topics = [...new Map(lines.map(l => [l.topic.id, l.topic])).values()];
  const citizen = topics.map(t => {
    const under = CODES.filter(c => GAP[t.id][c].under && GAP[t.id][c].traj[NOW] >= 25);
    return { t, under, avg: Math.round(CODES.reduce((s, c) => s + GAP[t.id][c].traj[NOW], 0) / CODES.length) };
  });

  const bar = v => `<span class="bar"><i style="width:${Math.max(4, v)}%;background:${ramp(v / 100)}"></i></span>`;
  const ctry = (l, c) => `<li><span>${NAMES[c]}</span>${bar(l.F[c].f)}<b>${f2(l.F[c].f)}</b></li>`;
  const sit = x => `<li><b>${NAMES[x.c]} · ${esc(x.l.name)}.</b> ${x.d.support}% of the public in favour, against a ${tone(x.d.toneScore)} tone in parliament.</li>`;

  const qs = [
    `Why is friction highest on <b>${esc(hardest.name)}</b> in ${the(NAMES, hardest.worst[0])} (${f2(hardest.F[hardest.worst[0]].f)}), and what is driving it in parliament?`,
    ahead[0] ? `In ${the(NAMES, ahead[0].c)}, the public is ahead of parliament on ${esc(ahead[0].l.name)}. What explains the gap, and is it narrowing?` : null,
  ].filter(Boolean);

  /* "What other companies did": in this demo the cases are SIMULATED and anonymised, built from the situations above.
     No real company is named and no real action is attributed to anyone. */
  const peers = [
    `<li><b>High friction · ${esc(hardest.name)}, ${the(NAMES, hardest.worst[0])}.</b> A sector peer facing similar friction published local impact data and met regional stakeholders before the parliamentary debate.</li>`,
    ahead[0] ? `<li><b>Public ahead of parliament · ${esc(ahead[0].l.name)}, ${the(NAMES, ahead[0].c)}.</b> A peer focused its public communication on the benefits citizens already recognised, rather than on lobbying.</li>` : null,
    `<li><b>Rising friction · ${esc(rising.name)}.</b> A peer slowed its expansion where friction rose fastest and opened a public consultation before resuming.</li>`
  ].filter(Boolean);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><base href="${BASE}">
<title>${esc(co.name)} · Political climate report · Dissonance</title>
<style>
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: Inter, 'Helvetica Neue', Arial, sans-serif; color: #1D1D1F; font-size: 8.7pt; line-height: 1.38; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 210mm; height: 297mm; padding: 10mm 14mm 8mm; display: flex; flex-direction: column; gap: 2.8mm; overflow: hidden; }
h1, h2, h3 { font-family: 'Inter Display', Inter, Arial, sans-serif; margin: 0; letter-spacing: -0.02em; }
header { display: flex; justify-content: space-between; align-items: center; }
.brand { display: flex; align-items: center; gap: 2.4mm; font-family: 'Inter Display', Inter, sans-serif; font-weight: 600; font-size: 13pt; letter-spacing: -0.02em; }
.brand img { height: 7mm; }
.co { display: flex; align-items: center; gap: 3mm; text-align: right; }
.co img { width: 13mm; height: 13mm; border-radius: 50%; box-shadow: 0 0 0 .3mm #E5E5EA; }
.co b { display: block; font-size: 12pt; }
.co span { color: #6E6E73; font-size: 8.5pt; }
.title h1 { font-size: 15pt; font-weight: 600; line-height: 1.05; }
.title h1 span { color: #86868B; }
.title p { margin: 1.6mm 0 0; color: #424245; max-width: 165mm; }
.flags { display: flex; gap: 2mm; flex-wrap: wrap; }
.flag { font-size: 7.8pt; font-weight: 600; border-radius: 99px; padding: .9mm 2.8mm; }
.flag.sim { background: #FFF1D6; color: #7A4B00; }
.flag.ex { background: #F2F2F5; color: #424245; }
h2 { font-size: 11pt; font-weight: 600; margin-bottom: 1.6mm; }
h2 span { color: #86868B; font-weight: 500; }
.glance { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; }
.card { background: #F5F5F7; border-radius: 4mm; padding: 2.8mm 3.6mm; }
.card .n { font-size: 8.5pt; color: #6E6E73; font-weight: 500; }
.card .v { display: flex; align-items: baseline; gap: 2mm; margin: 1mm 0 1.2mm; }
.card .v b { font-family: 'Inter Display', Inter, sans-serif; font-size: 19pt; font-weight: 600; letter-spacing: -0.03em; line-height: 1; }
.card .tag { font-size: 7.6pt; font-weight: 600; border-radius: 99px; padding: .6mm 2.2mm; box-shadow: inset 0 0 0 .2mm rgba(0,0,0,.12); }
.card .m { font-size: 8pt; color: #6E6E73; }
.lines { display: grid; grid-template-columns: repeat(3, 1fr); gap: 3mm; }
.lines h3 { font-size: 9.4pt; font-weight: 600; margin-bottom: 1.2mm; }
.lines p { margin: 1.6mm 0 .8mm; font-size: 7.6pt; text-transform: uppercase; letter-spacing: .04em; color: #86868B; font-weight: 600; }
ul.c { list-style: none; padding: 0; margin: 0; display: flex; flex-direction: column; gap: .9mm; }
ul.c li { display: grid; grid-template-columns: 24mm 1fr 9mm; align-items: center; gap: 2mm; font-size: 8pt; }
ul.c { gap: .5mm !important; }
ul.c li b { text-align: right; font-variant-numeric: tabular-nums; }
.bar { height: 1.6mm; background: #ECECEF; border-radius: 1mm; overflow: hidden; display: block; }
.bar i { display: block; height: 100%; border-radius: 1mm; box-shadow: inset 0 0 0 .2mm rgba(0,0,0,.14); }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 4mm; }
ul.s { margin: 0; padding-left: 4mm; display: flex; flex-direction: column; gap: 1.2mm; }
.box { border: .3mm solid #E5E5EA; border-radius: 4mm; padding: 2.8mm 4mm; }
.peers h2 em { font-style: normal; font-size: 7pt; font-weight: 600; letter-spacing: .02em; background: #FFF1D6; color: #7A4B00; border-radius: 99px; padding: .5mm 2.2mm; margin-left: 2mm; vertical-align: 1px; }
.fine { margin: 1.6mm 0 0; font-size: 7.6pt; color: #6E6E73; }
.q { background: #1D1D1F; color: #fff; border-radius: 4mm; padding: 3.8mm 4.4mm; }
.q h2 { color: #fff; }
.q h2 span { color: #A1A1A6; }
.q ol { margin: 0; padding-left: 4.6mm; display: flex; flex-direction: column; gap: 1.3mm; }
.muted { color: #6E6E73; }
footer { margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; gap: 6mm; border-top: .3mm solid #E5E5EA; padding-top: 2.6mm; font-size: 7.4pt; color: #6E6E73; line-height: 1.45; }
footer img { height: 8mm; flex: none; }
</style></head><body><div class="page">
<header>
  <div class="brand"><img src="assets/logo/dissonance-D-noir.svg" alt="">Dissonance</div>
  <div class="co"><div><b>${esc(co.name)}</b><span>Political climate report · ${DATE}</span></div><img src="assets/companies/${co.id}.png" alt=""></div>
</header>
<div class="flags"><span class="flag sim">SIMULATED DATA · demo version</span><span class="flag ex">Illustrative example, not a client</span></div>
<div class="title"><h1>${esc(co.name)} in European politics. <span>Parliaments and citizens, side by side.</span></h1>
<p>Political friction combines the tone of parliamentary speeches with public support, from 0 (supportive) to 1 (hostile), in 30 countries. A description, not advice or a forecast.</p></div>

<section><h2>At a glance <span>· average over 30 countries</span></h2><div class="glance">
${lines.map(l => `<div class="card"><div class="n">${esc(l.name)}</div><div class="v"><b>${f2(l.avg)}</b><span class="tag" style="background:${ramp(l.avg / 100)}">${fLabel(l.avg)}</span></div><div class="m">${sf2(l.move)} since 2021</div></div>`).join('')}
</div></section>

<section><h2>Where it is easiest, where it is hardest <span>· political friction, 0 to 1</span></h2><div class="lines">
${lines.map(l => `<div><h3>${esc(l.name)}</h3><p>Best fit</p><ul class="c">${l.best.map(c => ctry(l, c)).join('')}</ul><p>Most friction</p><ul class="c">${l.worst.map(c => ctry(l, c)).join('')}</ul></div>`).join('')}
</div></section>

<section class="two">
  <div class="box"><h2>Room to move <span>· public ahead of parliament</span></h2>
    ${ahead.length ? `<ul class="s">${ahead.slice(0, 1).map(sit).join('')}</ul>` : '<p class="muted">No country where the public is clearly ahead of parliament.</p>'}</div>
  <div class="box"><h2>Watch points <span>· parliament ahead of the public</span></h2>
    ${behind.length ? `<ul class="s">${behind.slice(0, 1).map(sit).join('')}</ul>` : '<p class="muted">No country where parliament is clearly ahead of the public.</p>'}</div>
</section>

<section class="box"><h2>What citizens say <span>· from the Citizens map</span></h2>
  <ul class="s">${citizen.slice(0, 2).map(x => `<li><b>${esc(x.t.name)}.</b> Representation gap ${f2(x.avg)} on average; parliament under-debates it in ${x.under.length} of 30 countries${x.under.length ? ` (${x.under.slice(0, 2).map(c => NAMES[c]).join(', ')}…)` : ''}.</li>`).join('')}</ul></section>

<section class="box peers"><h2>What other companies in the same sector did <span>· in similar situations</span><em>SIMULATED EXAMPLES · anonymised</em></h2>
  <ul class="s">${peers.join('')}</ul>
  <p class="fine">Full version: documented public cases (annual reports, press releases, EU Transparency Register) matched by country, activity and friction, each with its source and year.</p></section>

<section class="q"><h2>Questions to examine <span>· starting points for your own analysis, not recommendations</span></h2>
  <ol>${qs.map(q => `<li>${q}</li>`).join('')}</ol></section>

<footer>
  <div>Generated from the Dissonance demo (dissonance-two.vercel.app), Hi!ckathon 2026, team 57. Every figure on this page is simulated to show how the product works; the only real data on the site today is immigration in France, Italy and the United Kingdom. Dissonance describes the political climate: no advice, no forecast, no member of parliament named, never built for parties or campaigns.</div>
  <img src="assets/partners/hi-paris-lg.png" alt="Hi! PARIS">
</footer>
</div></body></html>`;
}

(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader'] });
  const p = await b.newPage();
  await p.goto(BASE + '#companies'); await p.waitForTimeout(1500);
  const D = await p.evaluate(() => ({ COMPANIES, FR, NAMES, CODES, TOPICS: TOPICS.map(t => ({ id: t.id, name: t.name })), GAP: Object.fromEntries(Object.entries(GAP).map(([t, o]) => [t, Object.fromEntries(Object.entries(o).map(([c, g]) => [c, { traj: g.traj, under: g.under }]))])), NOW }));
  const only = process.argv[2];
  for (const co of D.COMPANIES) {
    if (only && co.id !== only) continue;
    const q = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1.5 });
    await q.setContent(report(D, co), { waitUntil: 'networkidle' });
    const h = await q.evaluate(() => { const pg = document.querySelector('.page'); return pg.scrollHeight > pg.clientHeight + 1 ? pg.scrollHeight : 0; });
    if (h) console.warn(co.id, 'overflows the page', h);
    await q.pdf({ path: path.join(OUT, co.id + '.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true });
    if (process.env.PNG) await q.screenshot({ path: path.join(process.env.PNG, co.id + '.png'), fullPage: true });
    /* image preview for the in-site viewer (report.html), so phones never get stuck on a bare PDF */
    await q.screenshot({ path: path.join(OUT, co.id + '.jpg'), type: 'jpeg', quality: 82, fullPage: true });
    console.log('wrote', co.id + '.pdf'); await q.close();
  }
  await b.close();
})();
