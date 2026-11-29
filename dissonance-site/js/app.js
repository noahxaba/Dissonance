/*
 * Dissonance — Hi!ckathon #7 (2026), "AI & Democracy".
 * The present code is developed during a contest called « HI!CKATHON » organized at the request of
 * HEC Paris and Institut Polytechnique de Paris, in the context of the Hi ! PARIS Center.
 * License: GNU LGPL v3 (https://www.gnu.org/licenses/lgpl-3.0.html)
 *
 * All figures shown by this site are SIMULATED to show how the tool works. No member of parliament is ever named.
 */
const GEO = window.DISSONANCE_GEO; /* map shapes, loaded by js/europe-data.js */
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const NAMES = { NOR:'Norway', SWE:'Sweden', FIN:'Finland', IRL:'Ireland', GBR:'United Kingdom', DNK:'Denmark', EST:'Estonia', NLD:'Netherlands', DEU:'Germany', POL:'Poland', LVA:'Latvia', BEL:'Belgium', LUX:'Luxembourg', CZE:'Czechia', SVK:'Slovakia', LTU:'Lithuania', FRA:'France', CHE:'Switzerland', AUT:'Austria', HUN:'Hungary', ROU:'Romania', PRT:'Portugal', ESP:'Spain', ITA:'Italy', SVN:'Slovenia', HRV:'Croatia', BGR:'Bulgaria', MLT:'Malta', GRC:'Greece', CYP:'Cyprus' };
const CODES = Object.keys(NAMES);
const NOLABEL = new Set(['LUX','MLT','SVN','BEL','CYP']);
/* nudge label anchors that collide on the tilted map */
Object.assign(GEO.anchors, { EST: [652, 318], LVA: [656, 370], LTU: [628, 426], HUN: [600, 652], SVK: [588, 590], CZE: [503, 579], DEU: [424, 530] });
const SCALE = ['--s0','--s1','--s2','--s3','--s4'].map(v => getComputedStyle(document.documentElement).getPropertyValue(v).trim());
/* one continuous colour ramp from 0 (in tune) to 1 (full dissonance); scores are stored 0-100 and shown 0-1 */
/* Citizens: one continuous scale from green (0, in tune) to red (1, far apart). Companies keep a warm scale. */
const RAMP = ['#34A86A', '#9CCB6B', '#F2CF5B', '#EE8F4E', '#D6463E'];
const WARM = ['#EFEDE8', '#F7DDB9', '#F5B47F', '#EC8361', '#D6463E'];
function ramp(t, P = RAMP) { t = clamp(t, 0, 1) * (P.length - 1); const i = Math.min(P.length - 2, Math.floor(t)), f = t - i, a = P[i], b = P[i + 1];
  const ch = (h, k) => parseInt(h.slice(1 + 2 * k, 3 + 2 * k), 16); return '#' + [0, 1, 2].map(k => Math.round(ch(a, k) + (ch(b, k) - ch(a, k)) * f).toString(16).padStart(2, '0')).join(''); }
const RAMP_CSS = `linear-gradient(90deg, ${RAMP.join(', ')})`;
const color = s => ramp(s / 100);
const coColor = s => ramp(s / 100, WARM);
const f2 = v => (v / 100).toFixed(2), sf2 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) / 100).toFixed(2);
const legend01 = (lo, hi) => `<span>0 · ${lo}</span><span class="bar grad" style="background:${RAMP_CSS}"></span><span>1 · ${hi}</span>`;
const cssv = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const IG = ['--ig1','--ig2','--ig3','--ig4'].map(cssv), OV = ['--ov1','--ov2','--ov3','--ov4'].map(cssv), TUNE = cssv('--tune');
/* representation gap colour: in tune below 20, then red when parliament ignores the issue, blue when it over-debates it */
/* colour scales follow the observed range, so the middle colour sits in the middle of the data */
const GAP_MAX = 45, POL_LO = 20, POL_HI = 70;
const gapColor = (s, under) => ramp(s / GAP_MAX);
const polColor = s => ramp((s - POL_LO) / (POL_HI - POL_LO));
const HOVER = matchMedia('(hover: hover)').matches;
const fmt = n => n.toLocaleString('en-GB');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rnd(str) { let h = 2166136261; for (const ch of str) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); h ^= h >>> 15; return (h >>> 0) / 4294967296; }
const ICON = {
  people: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2c2.4.2 4.2 1.8 4.8 4.8"/></svg>',
  building: '<svg viewBox="0 0 24 24"><path d="M4 20V6l8-3v17M12 9l8 3v8M3 20h18M7.5 8.5h1M7.5 12h1M7.5 15.5h1M15.5 14h1M15.5 17h1"/></svg>',
  gap: '<svg viewBox="0 0 24 24"><path d="M5 19V9M10 19V5M15 19v-6M20 19v-3"/><path d="M3 21h18"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
  split: '<svg viewBox="0 0 24 24"><path d="M12 21V12M12 12 5 5M12 12l7-7M5 5v4M5 5h4M19 5v4M19 5h-4"/></svg>'
};

/* ---------- Simulated data ---------- */
const TOPICS = [
  { id:'immigration', name:'Immigration', base:64, pol:72, prop:'reduce immigration' }, { id:'cost', name:'Cost of living', base:58, pol:38, prop:'expand state help against rising prices' },
  { id:'housing', name:'Housing', base:55, pol:46, prop:'cap rents' }, { id:'health', name:'Healthcare', base:34, pol:28, prop:'raise public health spending' },
  { id:'energy', name:'Energy & climate', base:46, pol:62, prop:'phase out fossil fuels faster' }, { id:'pensions', name:'Pensions', base:42, pol:66, prop:'raise the retirement age' },
  { id:'security', name:'Crime & security', base:38, pol:50, prop:'impose tougher sentences' }, { id:'digital', name:'Digital & AI', base:50, pol:36, prop:'regulate AI more strictly' },
  { id:'defence', name:'Defence', base:26, pol:52, prop:'raise defence spending' }, { id:'europe', name:'Europe & sovereignty', base:36, pol:60, prop:'give the EU more powers' },
  { id:'education', name:'Education', base:22, pol:24, prop:'raise school funding' }, { id:'farming', name:'Agriculture', base:30, pol:46, prop:'ease environmental rules for farmers' }
];
const YEARS = [1996, 2001, 2006, 2011, 2016, 2021, 2026], NOW = YEARS.length - 1;
function trajectory(seed, today, spread) {
  const traj = new Array(YEARS.length); traj[NOW] = today;
  const drift = (rnd(seed + 'drift') - 0.45) * 12;
  for (let k = NOW - 1; k >= 0; k--) traj[k] = Math.round(clamp(traj[k + 1] - drift + (rnd(seed + k) - 0.5) * spread, 3, 97));
  return traj;
}
const GAP = {}, POL = {};
for (const t of TOPICS) {
  GAP[t.id] = {}; POL[t.id] = {};
  for (const c of CODES) {
    const bias = (rnd(c) - 0.5) * 30;
    /* simulated scores are calibrated on the range of our real measurements: real gaps between the public and
       parliament run from about 0.1 to 0.25 (immigration), so simulated gaps stay between about 0.05 and 0.45 */
    const g = trajectory(t.id + c, Math.round(clamp(t.base + bias * 0.9 + (rnd(t.id + c) - 0.5) * 62, 4, 96)), 16).map(v => Math.round(4 + v * 0.42));
    const peopleNow = 22 + rnd(c + t.id + 'p') * 26;
    const people = g.map((s, k) => Math.round(clamp(peopleNow + (rnd(t.id + c + 'pp' + k) - 0.5) * 14 - (NOW - k) * 1.1, 3, 50)));
    const under = rnd(t.id + c + 'd') > 0.3;
    if (under) g.forEach((v, k) => { people[k] = Math.max(people[k], v + 4); });
    /* the gap score is the distance between the two shares: |people − parliament|, in points out of 100 */
    const parl = g.map((s, k) => under ? Math.max(1, people[k] - s) : Math.min(95, people[k] + s));
    GAP[t.id][c] = { traj: g, people, parl, under };
    /* real polarisation (share of strongly charged comments) is 0.41 to 0.45, so simulated values sit around 0.25 to 0.70 */
    const p = trajectory(t.id + c + 'pol', Math.round(clamp(t.pol + (rnd(c + 'pb') - 0.5) * 26 + (rnd(t.id + c + 'pl') - 0.5) * 46, 4, 96)), 14).map(v => Math.round(22 + v * 0.5));
    const lean = (rnd(t.id + c + 'lean') - 0.5);
    const split = p.map((s, k) => { const und = Math.round(clamp(30 - s * 0.24 + (rnd(t.id + c + 'u' + k) - 0.5) * 8, 4, 38)); const rest = 100 - und; const fr = Math.round(rest * clamp(0.5 + lean * (1 - s / 100) * 0.95, 0.08, 0.92)); return [fr, rest - fr, und]; });
    POL[t.id][c] = { traj: p, split };
  }
}
const MODES = {
  gap: { name: 'Representation gap', short: 'Gap', icon: 'gap', lede: 'Pick an issue and slide through thirty years. Each score runs from 0 (parliament in tune with its citizens) to 1 (full dissonance). The higher and darker a country, the bigger the gap.', label: s => s < 10 ? 'In tune' : s < 18 ? 'Slightly out of tune' : s < 27 ? 'Out of tune' : s < 36 ? 'Badly out of tune' : 'Deeply out of tune', data: GAP, unit: 'gap score, from 0 to 1' },
  pol: { name: 'Polarisation', short: 'Polarisation', icon: 'split', lede: 'Pick an issue and slide through thirty years. The higher a country rises, the more its citizens are split into opposite camps.', label: s => s < 32 ? 'Consensus' : s < 41 ? 'Mostly agreed' : s < 50 ? 'Split' : s < 59 ? 'Polarised' : 'Deeply polarised', data: POL, unit: 'polarisation score, from 0 to 1' }
};
function basis(seed, k) {
  const sp = Math.round((250 + rnd(seed + 'n' + k) * 2600) * (0.45 + 0.55 * k / NOW)), resp = Math.round(520 + rnd(seed + 'r' + k) * 1100);
  return { sp, resp, m: Math.round(clamp(1.5 + 150 / Math.sqrt(sp), 2, 14)) };
}
const basisLine = (b, unit) => `<p class="basis">Based on <b>${fmt(b.sp)}</b> ${unit} and <b>${fmt(b.resp)}</b> survey respondents · ±${(b.m / 100).toFixed(2)}${b.m >= 10 ? '<span class="lowconf">Low confidence</span>' : ''}</p>`;
const COMPANIES = [
  { id:'total', name:'TotalEnergies', lines:[ { id:'wind', name:'Offshore wind', topic:'energy', base:28 }, { id:'lng', name:'LNG & gas', topic:'energy', base:62 }, { id:'ev', name:'EV charging', topic:'energy', base:34 } ] },
  { id:'vinci', name:'Vinci', lines:[ { id:'motorways', name:'Motorways', topic:'cost', base:58 }, { id:'airports', name:'Airports', topic:'energy', base:50 }, { id:'lowcarbon', name:'Low-carbon build', topic:'housing', base:26 } ] },
  { id:'schneider', name:'Schneider Electric', lines:[ { id:'datacentres', name:'Data centres', topic:'digital', base:44 }, { id:'efficiency', name:'Energy efficiency', topic:'energy', base:22 }, { id:'automation', name:'Automation', topic:'cost', base:36 } ] },
  { id:'loreal', name:'L’Oréal', lines:[ { id:'packaging', name:'Packaging', topic:'energy', base:24 }, { id:'beautytech', name:'Beauty tech & AI', topic:'digital', base:46 }, { id:'ingredients', name:'Ingredient rules', topic:'health', base:40 } ] },
  { id:'capgemini', name:'Capgemini', lines:[ { id:'publicai', name:'Public-sector AI', topic:'digital', base:52 }, { id:'cloud', name:'Sovereign cloud', topic:'europe', base:38 }, { id:'cyber', name:'Cybersecurity', topic:'defence', base:20 } ] }
];
const FR = {};
for (const co of COMPANIES) for (const l of co.lines) {
  FR[l.id] = {};
  for (const c of CODES) {
    const f = Math.round(clamp(l.base + (rnd(c + 'co') - 0.5) * 28 + (rnd(l.id + c) - 0.5) * 56, 3, 97));
    const prev = Math.round(clamp(f + (rnd(l.id + c + 'prev') - 0.5) * 26, 3, 97));
    FR[l.id][c] = { f, prev, toneScore: Math.round(clamp(f * 0.75 + (rnd(l.id + c + 't') - 0.5) * 44, 2, 98)), support: Math.round(clamp(78 - f * 0.6 + (rnd(l.id + c + 's') - 0.5) * 18, 8, 92)), heat: Math.round(clamp(f * 0.7 + rnd(l.id + c + 'h') * 30, 5, 98)), mentions: Math.round(20 + rnd(l.id + c + 'm') * 380) };
  }
}
const fLabel = f => f < 20 ? 'Supportive' : f < 40 ? 'Mostly supportive' : f < 60 ? 'Mixed' : f < 80 ? 'Resistant' : 'Hostile';
const tone = t => t < 30 ? 'Favourable' : t < 55 ? 'Neutral' : t < 75 ? 'Critical' : 'Hostile';

/* ---------- Segmented control with a lamp that lights the active item ---------- */
function lampBar(el, items, { onSelect }) {
  el.innerHTML = `<div class="seg-track"><span class="lamp" aria-hidden="true"><span class="pool"></span></span>${items.map(it => `<button type="button" class="seg-item" data-id="${it.id}" aria-pressed="false">${it.icon ? ICON[it.icon] : ''}${it.logo ? `<img class="logo" src="${it.logo}" alt="" width="22" height="22">` : ''}${it.dot ? '<span class="dot"></span>' : ''}<span>${it.label}</span>${it.meta !== undefined ? '<span class="meta"></span>' : ''}</button>`).join('')}</div>`;
  const lamp = el.querySelector('.lamp');
  el.querySelectorAll('.seg-item').forEach(b => b.addEventListener('click', () => onSelect(b.dataset.id)));
  let current = null, timer = 0;
  function place(animate) {
    const b = el.querySelector('.seg-item[aria-pressed="true"]'); if (!b) return;
    if (!animate) lamp.style.transition = 'none';
    lamp.style.width = b.offsetWidth + 'px'; lamp.style.transform = `translateX(${b.offsetLeft}px)`;
    if (!animate) { void lamp.offsetWidth; lamp.style.transition = ''; }
  }
  const fade = () => { if (!el.classList.contains('scroll')) return; const l = el.scrollLeft > 2, r = el.scrollLeft + el.clientWidth < el.scrollWidth - 2; el.classList.toggle('fade-l', l); el.classList.toggle('fade-r', r); };
  el.addEventListener('scroll', fade, { passive: true });
  new ResizeObserver(() => { place(false); fade(); }).observe(el);
  return {
    set(id) {
      const changed = current !== null && current !== id; current = id;
      el.querySelectorAll('.seg-item').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === id)));
      if (changed && !REDUCED) { lamp.classList.add('switching'); clearTimeout(timer); timer = setTimeout(() => lamp.classList.remove('switching'), 420); }
      place(changed);
      const b = el.querySelector(`.seg-item[data-id="${id}"]`);
      if (b && el.classList.contains('scroll') && el.scrollWidth > el.clientWidth) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: REDUCED ? 'auto' : 'smooth' });
      fade();
    },
    meta(id, text, dot) { const b = el.querySelector(`.seg-item[data-id="${id}"]`); if (!b) return; const m = b.querySelector('.meta'); if (m) m.textContent = text; const d = b.querySelector('.dot'); if (d) d.style.background = dot; },
    place: () => place(false)
  };
}

/* ---------- 3D relief map (three.js), light studio palette; flat SVG fallback ---------- */
const ringsOf = d => d.split('Z').map(s => s.replace('M', '').trim()).filter(Boolean).map(s => s.split('L').map(p => p.split(',').map(Number))).filter(r => r.length > 2);
const CX = 477, CY = 480;
function makeMap(host, onPick, onHover) { try { if (window.THREE) return new Map3D(host, onPick, onHover); } catch (e) {} return new MapFlat(host, onPick, onHover); }
class Map3D {
  constructor(host, onPick, onHover) {
    const T = THREE; this.host = host; this.onPick = onPick; this.onHover = onHover;
    this.renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.renderer.outputEncoding = T.sRGBEncoding;
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = T.PCFSoftShadowMap;
    host.appendChild(this.renderer.domElement);
    this.labelsEl = document.createElement('div'); this.labelsEl.className = 'labels'; host.appendChild(this.labelsEl);
    const scene = this.scene = new T.Scene(), lin = h => new T.Color(h).convertSRGBToLinear();
    scene.fog = new T.Fog(lin('#F5F5F7'), 1800, 3400);
    this.camera = new T.PerspectiveCamera(28, 1, 10, 6000);
    scene.add(new T.HemisphereLight(0xffffff, 0xbfc0c6, 0.78));
    const sun = new T.DirectionalLight(0xffffff, 0.5); sun.position.set(-420, 900, 380); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -620, right: 620, top: 620, bottom: -620, near: 100, far: 2400 }); sun.shadow.bias = -0.0008; sun.shadow.radius = 6; scene.add(sun);
    const ground = new T.Mesh(new T.PlaneGeometry(6000, 6000), new T.ShadowMaterial({ opacity: 0.1 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
    const shapesOf = d => ringsOf(d).map(r => new T.Shape(r.map(([x, y]) => new T.Vector2(x - CX, -(y - CY)))));
    const extrude = d => { const g = new T.ExtrudeGeometry(shapesOf(d), { depth: 1, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI / 2); return g; };
    const land = new T.Mesh(extrude(GEO.land), new T.MeshStandardMaterial({ color: lin('#DADADF'), roughness: 0.95 })); land.scale.y = 4; land.receiveShadow = true; scene.add(land);
    this.meshes = {}; this.labels = {}; this.state = {};
    for (const c of CODES) {
      const m = new T.Mesh(extrude(GEO.countries[c]), new T.MeshStandardMaterial({ color: lin('#C7C7CC'), roughness: 0.6, metalness: 0.02, emissive: 0xffffff, emissiveIntensity: 0 }));
      m.castShadow = true; m.receiveShadow = true; m.scale.y = 0.01; m.userData.code = c; scene.add(m); this.meshes[c] = m;
      this.state[c] = { h: 0.01, th: 6, lift: 0, col: lin('#C7C7CC'), tcol: lin('#C7C7CC'), v: 0 };
      const l = document.createElement('div'); l.className = NOLABEL.has(c) ? 'lab small' : 'lab'; l.innerHTML = '<span></span>'; this.labelsEl.appendChild(l); this.labels[c] = l;
    }
    this.hover = null; this.selected = null; this.mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    this.ray = new T.Raycaster(); this.v2 = new T.Vector2(); this.v3 = new T.Vector3();
    const cvs = this.renderer.domElement;
    cvs.addEventListener('pointermove', e => this.onMove(e));
    cvs.addEventListener('pointerleave', () => { this.setHover(null); this.mouse.tx = 0; this.mouse.ty = 0; });
    cvs.addEventListener('click', e => { this.onMove(e); if (this.hover) this.onPick(this.hover); });
    new ResizeObserver(() => this.resize()).observe(host); this.resize();
    const loop = t => { this.frame(t); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  resize() { const w = this.host.clientWidth, h = this.host.clientHeight; if (!w || !h) return; this.w = w; this.h = h; this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.dist = this.camera.aspect < 1.2 ? clamp(1.95 / this.camera.aspect, 1.25, 1.75) : clamp(2.45 / this.camera.aspect, 1.32, 2.5); }
  onMove(e) {
    const r = this.renderer.domElement.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 2 - 1, y = -((e.clientY - r.top) / r.height * 2 - 1);
    this.mouse.tx = x; this.mouse.ty = y; this.v2.set(x, y); this.ray.setFromCamera(this.v2, this.camera);
    const hit = this.ray.intersectObjects(Object.values(this.meshes), false)[0]; this.setHover(hit ? hit.object.userData.code : null);
  }
  setHover(c) { if (c === this.hover) return; this.hover = c; this.renderer.domElement.style.cursor = c ? 'pointer' : 'default'; this.updateLabels(); this.onHover && this.onHover(c); }
  updateLabels() { const narrow = this.w < 560; for (const c in this.labels) { const l = this.labels[c], hot = c === this.hover || (!this.hover && c === this.selected); l.classList.toggle('hot', hot); l.classList.toggle('dim', !!this.hover && !hot); const v = this.state[c].v; l.classList.toggle('off', v === null || (narrow && !(this.top && this.top.has(c)))); l.firstChild.innerHTML = hot ? `<b>${NAMES[c]}</b>${v === null ? '' : v}` : (v === null ? '' : v); } }
  /* o.scale stretches small values (real data); o.label formats the label; a null value means no data: flat, grey, no label */
  paint(valueOf, selected, colorOf = (c, v) => color(v), o = {}) { this.selected = selected; const sc = o.scale || 1, mag = c => { const v = valueOf(c); return v === null ? -1 : Math.abs(v); };
    for (const c of CODES) { const v = valueOf(c), s = this.state[c]; s.v = v === null ? null : (o.label ? o.label(v) : f2(v)); s.th = v === null ? 2 : 5 + Math.abs(v) * 0.72 * sc; s.tcol = new THREE.Color(colorOf(c, v)).convertSRGBToLinear(); }
    this.top = new Set([...CODES].sort((a, b) => mag(b) - mag(a)).slice(0, 6)); this.updateLabels(); }
  frame(t) {
    const k = REDUCED ? 1 : 0.1;
    for (const c of CODES) { const s = this.state[c], m = this.meshes[c], tl = (c === this.hover ? 16 : 0) + (c === this.selected ? 10 : 0);
      s.h += (s.th - s.h) * k; s.lift += (tl - s.lift) * (REDUCED ? 1 : 0.16); s.col.lerp(s.tcol, REDUCED ? 1 : 0.09);
      m.scale.y = s.h; m.position.y = s.lift; m.material.color.copy(s.col);
      m.material.emissiveIntensity += (((c === this.hover) ? 0.1 : (c === this.selected ? 0.05 : 0)) - m.material.emissiveIntensity) * 0.2; }
    this.mouse.x += (this.mouse.tx - this.mouse.x) * 0.05; this.mouse.y += (this.mouse.ty - this.mouse.y) * 0.05;
    const idle = REDUCED ? 0 : Math.sin(t / 4600) * 12, d = this.dist || 1.3;
    this.camera.position.set((this.mouse.x * 40 + idle) * d, 1020 * d, (800 - this.mouse.y * 26) * d); this.camera.lookAt(0, 0, 10);
    this.renderer.render(this.scene, this.camera);
    for (const c in this.labels) { const [ax, ay] = GEO.anchors[c], s = this.state[c]; this.v3.set(ax - CX, s.h + s.lift + 4, ay - CY).project(this.camera);
      this.labels[c].style.transform = `translate(${((this.v3.x + 1) / 2 * this.w).toFixed(1)}px, ${((1 - this.v3.y) / 2 * this.h).toFixed(1)}px)`; }
  }
}
class MapFlat {
  constructor(host, onPick, onHover) {
    const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 955 960'); svg.setAttribute('class', 'map'); host.style.aspectRatio = 'auto'; host.appendChild(svg);
    const land = document.createElementNS(NS, 'path'); land.setAttribute('d', GEO.land); land.setAttribute('class', 'land'); svg.appendChild(land);
    this.shapes = {}; this.texts = {};
    for (const c of CODES) { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', GEO.countries[c]); p.setAttribute('class', 'c'); p.addEventListener('click', () => onPick(c)); p.addEventListener('pointerenter', () => onHover(c)); p.addEventListener('pointerleave', () => onHover(null)); svg.appendChild(p); this.shapes[c] = p; }
    for (const c of CODES) { if (NOLABEL.has(c)) continue; const t = document.createElementNS(NS, 'text'); const [x, y] = GEO.anchors[c]; t.setAttribute('x', x); t.setAttribute('y', y); svg.appendChild(t); this.texts[c] = t; }
  }
  paint(valueOf, selected, colorOf = (c, v) => color(v), o = {}) { for (const c of CODES) { const v = valueOf(c); this.shapes[c].style.fill = colorOf(c, v); this.shapes[c].classList.toggle('sel', c === selected); if (this.texts[c]) this.texts[c].textContent = v === null ? '' : (o.label ? o.label(v) : f2(v)); } }
}

/* ---------- Helpers ---------- */
function countUp(el, from, to) {
  if (REDUCED || from === to) { el.textContent = f2(to); return; }
  const t0 = performance.now();
  (function step(t) { const p = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - p, 4); el.textContent = f2(Math.round(from + (to - from) * e)); if (p < 1) requestAnimationFrame(step); })(t0);
}
function swap(el, html, key) {
  const old = el.querySelector('[data-count]'), from = old ? Math.round(Number(old.textContent) * 100) || 0 : 0;
  el.innerHTML = html;
  el.querySelectorAll('[data-count]').forEach(n => countUp(n, from, Number(n.dataset.count)));
  if (!REDUCED && el.dataset.key !== key) el.animate([{ opacity: 0, filter: 'blur(4px)' }, { opacity: 1, filter: 'blur(0)' }], { duration: 450, easing: 'cubic-bezier(.16,1,.3,1)' });
  el.dataset.key = key;
}
function chip(el, name, v, label, hint, col, extra = '') { el.innerHTML = `<span class="c-name">${name}</span><div class="c-row"><span class="c-val">${typeof v === 'number' ? f2(v) : v}</span><span class="c-tag" style="background:${col || color(v)}">${label}</span></div>${extra}<span class="c-hint">${hint}</span>`; }
function duet(people, parl) { const max = Math.max(40, people, parl); return `<div class="duet"><div><div class="dl"><span>People ask for it</span><b>${people}%</b></div><div class="bar"><i style="width:${people / max * 100}%;background:var(--ink)"></i></div></div><div><div class="dl"><span>Parliament talks about it</span><b>${parl}%</b></div><div class="bar"><i style="width:${parl / max * 100}%;background:#A1A1A6"></i></div></div></div>`; }
function splitMini([fr, ag, un]) { return `<div class="duet"><div><div class="dl"><span>For · against · undecided</span><b>${fr} · ${ag} · ${un}%</b></div><div class="bar" style="display:flex;gap:2px;background:none"><i style="width:${fr}%;background:var(--ink)"></i><i style="width:${ag}%;background:#A1A1A6"></i><i style="width:${un}%;background:#DCDCE1"></i></div></div></div>`; }
function chart(traj, k, colorFn = v => color(v), band = null) {
  const w = 520, h = 210, px = 24, top = 34, bot = 34;
  const xs = i => px + i * (w - 2 * px) / (traj.length - 1), ys = v => top + (1 - v / 100) * (h - top - bot);
  const pts = traj.map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`);
  let g = `<defs><linearGradient id="ar" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1D1D1F" stop-opacity=".08"/><stop offset="1" stop-color="#1D1D1F" stop-opacity="0"/></linearGradient></defs>
    ${[25, 50, 75].map(v => `<line x1="${px}" x2="${w - px}" y1="${ys(v)}" y2="${ys(v)}" stroke="#E3E3E8"/>`).join('')}
    ${band ? `<path d="M ${band[1].map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).join(' L ')} L ${band[0].map((v, i) => `${xs(i).toFixed(1)},${ys(v).toFixed(1)}`).reverse().join(' L ')} Z" fill="#1D1D1F" fill-opacity=".06"/>` : `<path d="M ${pts[0]} L ${pts.join(' L ')} L ${xs(traj.length - 1)},${h - bot} L ${xs(0)},${h - bot} Z" fill="url(#ar)"/>`}
    <polyline points="${pts.join(' ')}" fill="none" stroke="#1D1D1F" stroke-width="2" stroke-linejoin="round"/>`;
  traj.forEach((v, i) => { const on = i === k;
    g += `<g class="pt" data-k="${i}" role="button" tabindex="0" aria-label="${YEARS[i]}: ${f2(v)}"><circle cx="${xs(i)}" cy="${ys(v)}" r="16" fill="transparent"/>
      <circle cx="${xs(i)}" cy="${ys(v)}" r="${on ? 7.5 : 4.5}" fill="${on ? colorFn(v) : '#fff'}" stroke="#1D1D1F" stroke-width="${on ? 2.5 : 1.5}"/>
      ${on ? `<text class="v" x="${xs(i)}" y="${ys(v) - 16}">${f2(v)}</text>` : ''}<text x="${xs(i)}" y="${h - 10}">${YEARS[i]}</text></g>`; });
  return `<svg class="chart" viewBox="0 0 ${w} ${h}" aria-label="Score over thirty years">${g}</svg>`;
}

/* ======================= CITIZENS ======================= */
const S = { topic: 'immigration', country: null, yi: NOW, mode: 'gap', rmode: 'align', hover: null };
const M = () => MODES[S.mode];
const val = (t, c, k) => M().data[t][c].traj[k];
const avg = (t, k) => Math.round(CODES.reduce((a, c) => a + val(t, c, k), 0) / CODES.length);
const underMajority = t => CODES.filter(c => GAP[t][c].under).length >= CODES.length / 2;
const colOf = (t, c, k) => S.mode === 'gap' ? gapColor(val(t, c, k), GAP[t][c].under) : polColor(val(t, c, k));
const colAvg = (t, k) => S.mode === 'gap' ? gapColor(avg(t, k), underMajority(t)) : polColor(avg(t, k));
const direction = (t, c) => GAP[t][c].under ? 'Parliament ignores it' : 'Parliament over-debates it';
const mean = f => Math.round(CODES.reduce((a, x) => a + f(x), 0) / CODES.length);
function euBasis(t, k) { let sp = 0, resp = 0; for (const c of CODES) { const b = basis(t + c + S.mode, k); sp += b.sp; resp += b.resp; } return { sp, resp, m: 2 }; }
function legendHTML() {
  if (S.mode === 'gap') return `<span>0 · in tune</span><span class="bar grad" style="background:${RAMP_CSS}"></span><span>0.45 and more · out of tune</span>`;
  return `<span>0.20 · consensus</span><span class="bar grad" style="background:${RAMP_CSS}"></span><span>0.70 · polarised</span>`;
}
const tabs = lampBar(document.getElementById('tabs'), [{ id: 'citizens', label: 'Citizens', icon: 'people' }, { id: 'companies', label: 'Companies', icon: 'building' }, { id: 'more', label: 'Method', icon: 'info' }], { onSelect: id => { if (id === 'more') location.href = 'method.html'; else location.hash = id; } });
let modeBar = null, modeKind = '';
function buildModeBar() {
  const want = isReal() ? 'real' : 'sim'; if (want === modeKind) return; modeKind = want;
  modeBar = want === 'real'
    ? lampBar(document.getElementById('mode'), Object.entries(RMODES).map(([id, m]) => ({ id, label: m.name, icon: m.icon })), { onSelect: id => { S.rmode = id; renderCitizens(); } })
    : lampBar(document.getElementById('mode'), Object.entries(MODES).map(([id, m]) => ({ id, label: m.name, icon: m.icon })), { onSelect: id => { S.mode = id; renderCitizens(); } });
}
const topicBar = lampBar(document.getElementById('topics'), TOPICS.map(t => ({ id: t.id, label: t.name, dot: true, meta: '' })), { onSelect: id => { S.topic = id; renderCitizens(); } });
const yearEl = document.getElementById('year'), ticksEl = document.getElementById('ticks');
YEARS.forEach((y, k) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = y; b.addEventListener('click', () => { stopPlay(); S.yi = k; renderCitizens(); }); ticksEl.appendChild(b); });
yearEl.addEventListener('input', () => { stopPlay(); S.yi = Number(yearEl.value); renderCitizens(); });
let playing = null; const playBtn = document.getElementById('play'), playIcon = document.getElementById('play-icon');
function stopPlay() { if (!playing) return; clearInterval(playing); playing = null; playIcon.innerHTML = '<path d="M3 1.5 L12 7 L3 12.5 Z"/>'; playBtn.setAttribute('aria-label', 'Play the timeline'); }
playBtn.addEventListener('click', () => { if (playing) return stopPlay(); if (S.yi === NOW) { S.yi = 0; renderCitizens(); } playIcon.innerHTML = '<path d="M3 1.5 h3 v11 h-3 Z M8 1.5 h3 v11 h-3 Z"/>'; playBtn.setAttribute('aria-label', 'Pause the timeline'); playing = setInterval(() => { if (S.yi >= NOW) return stopPlay(); S.yi++; renderCitizens(); }, 1400); });
let citMap = null;
function ensureCitMap() { if (!citMap) citMap = makeMap(document.getElementById('cit-stage'), c => { S.country = S.country === c ? null : c; renderCitizens(); }, c => { S.hover = c; isReal() ? realChip() : citChip(); }); }
function citChip() {
  const t = TOPICS.find(x => x.id === S.topic), c = S.hover || S.country, k = S.yi, el = document.getElementById('cit-chip');
  const gap = S.mode === 'gap';
  if (c) {
    const v = val(S.topic, c, k);
    const extra = gap ? duet(GAP[S.topic][c].people[k], GAP[S.topic][c].parl[k]) : splitMini(POL[S.topic][c].split[k]);
    const hint = (gap && v >= 20 ? direction(S.topic, c) + '. ' : '') + (S.hover && S.hover !== S.country ? `${HOVER ? 'Click' : 'Tap'} for details.` : 'Selected.');
    chip(el, `${NAMES[c]} · ${t.name} · ${YEARS[k]}`, v, M().label(v), hint, colOf(S.topic, c, k), extra);
  } else {
    const a = avg(S.topic, k);
    const extra = gap ? duet(mean(x => GAP[S.topic][x].people[k]), mean(x => GAP[S.topic][x].parl[k])) : splitMini([0, 1, 2].map(i => mean(x => POL[S.topic][x].split[k][i])));
    chip(el, `Europe · ${t.name} · ${YEARS[k]}`, a, M().label(a), `Average of 30 countries. ${HOVER ? 'Hover' : 'Tap'} a country.`, colAvg(S.topic, k), extra);
  }
}
function renderCitizens() {
  buildModeBar(); topicBar.set(S.topic);
  TOPICS.forEach(x => { if (REAL && x.id === REAL_TOPIC) topicBar.meta(x.id, 'Real', 'var(--ink)'); else topicBar.meta(x.id, f2(avg(x.id, S.yi)), colAvg(x.id, S.yi)); });
  const badge = document.getElementById('cit-badge'); badge.textContent = isReal() ? 'REAL DATA · computed by our team' : 'SIMULATED · demo version, to be replaced by real data'; badge.classList.toggle('real', isReal()); badge.classList.toggle('sim', !isReal());
  document.querySelector('#view-citizens .time').hidden = isReal();
  if (isReal()) return renderReal();
  const t = TOPICS.find(x => x.id === S.topic), k = S.yi, Y = YEARS[k], m = M();
  modeBar.set(S.mode);
  document.getElementById('mode-lede').textContent = m.lede;
  document.getElementById('cit-legend').innerHTML = legendHTML();
  yearEl.value = k; yearEl.style.setProperty('--p', (k / NOW * 100) + '%'); document.getElementById('yearbig').textContent = Y;
  [...ticksEl.children].forEach((b, i) => b.classList.toggle('on', i === k));
  ensureCitMap();
  citMap.paint(c => val(S.topic, c, k), S.country, c => colOf(S.topic, c, k), { scale: S.mode === 'gap' ? 2 : 1.5 }); citChip();

  const det = document.getElementById('cit-detail');
  if (!S.country) {
    const a = avg(S.topic, k), sorted = [...CODES].sort((x, y) => val(S.topic, y, k) - val(S.topic, x, k));
    const li = c => `<button type="button" data-c="${c}"><span>${NAMES[c]}</span><b><i style="background:${colOf(S.topic, c, k)}"></i>${f2(val(S.topic, c, k))}</b></button>`;
    swap(det, `<h2>${t.name} <span>across 30 parliaments in ${Y}.</span></h2>
      <div class="figure"><b data-count="${a}">${f2(a)}</b><span>average ${m.unit}</span></div>
      ${basisLine(euBasis(S.topic, k), 'speeches')}
      <span class="tag" style="background:${colAvg(S.topic, k)}">${m.label(a)}</span>
      <div class="cols"><div><p class="colhead">Highest</p><div class="list">${sorted.slice(0, 3).map(li).join('')}</div></div>
      <div><p class="colhead">Lowest</p><div class="list">${sorted.slice(-3).reverse().map(li).join('')}</div></div></div>`, 'eu' + S.mode);
  } else {
    const c = S.country, s = val(S.topic, c, k);
    let body;
    if (S.mode === 'gap') {
      const d = GAP[S.topic][c], max = 60;
      body = `<div class="cmp">
        <div><div class="cmp-label"><span>What people ask for</span><b>${d.people[k]}%</b></div><div class="track"><i class="fill" style="width:${Math.min(100, d.people[k] / max * 100)}%;background:var(--ink)"></i></div></div>
        <div><div class="cmp-label"><span>What parliament talks about</span><b>${d.parl[k]}%</b></div><div class="track"><i class="fill" style="width:${Math.min(100, d.parl[k] / max * 100)}%;background:#A1A1A6"></i></div></div></div>
        <p class="quote">${d.under ? `In ${Y}, ${d.people[k]}% of people ranked ${t.name.toLowerCase()} among their top concerns, but it took only ${d.parl[k]}% of parliamentary speeches.` : `In ${Y}, parliament spent ${d.parl[k]}% of its speeches on ${t.name.toLowerCase()}, more than people’s concern (${d.people[k]}%) suggests.`}</p>`;
    } else {
      const [fr, ag, un] = POL[S.topic][c].split[k];
      body = `<div><div class="cmp-label"><span>Should we ${t.prop}?</span></div>
        <div class="split"><i style="width:${fr}%;background:var(--ink)"></i><i style="width:${ag}%;background:#A1A1A6"></i><i style="width:${un}%;background:#DCDCE1"></i></div>
        <div class="split-legend"><span><b>${fr}%</b> for</span><span><b>${ag}%</b> against</span><span><b>${un}%</b> undecided</span></div></div>
        <p class="quote">${s >= 60 ? `Citizens are split into two camps: ${fr}% for and ${ag}% against. Few people sit in the middle.` : s >= 40 ? `Opinion is divided but not entrenched: ${un}% are still undecided.` : `There is broad agreement: the largest camp holds ${Math.max(fr, ag)}% of opinions.`}</p>`;
    }
    swap(det, `<button type="button" class="back" id="cit-back">‹ All of Europe</button>
      <h2>${t.name} <span>in ${NAMES[c]}, ${Y}.</span></h2>
      <div class="figure"><b data-count="${s}">${f2(s)}</b><span>${m.unit}</span></div>
      ${basisLine(basis(S.topic + c + S.mode, k), 'speeches')}
      <span class="tag" style="background:${colOf(S.topic, c, k)}">${m.label(s)}${S.mode === 'gap' && s >= 10 ? ' · ' + direction(S.topic, c).toLowerCase() : ''}</span>${body}`, c + S.mode);
    document.getElementById('cit-back').addEventListener('click', () => { S.country = null; renderCitizens(); });
  }
  det.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { S.country = b.dataset.c; renderCitizens(); }));

  const tr = document.getElementById('cit-trend'), traj = S.country ? M().data[S.topic][S.country].traj : YEARS.map((y, i) => avg(S.topic, i));
  const first = traj[0], dlt = traj[NOW] - first;
  swap(tr, `<h2>Thirty years <span>of ${m.name.toLowerCase()} in ${S.country ? NAMES[S.country] : 'Europe'}.</span></h2>
    ${S.country ? chart(traj, k, v => S.mode === 'gap' ? gapColor(v, GAP[S.topic][S.country].under) : polColor(v))
      : chart(traj, k, v => S.mode === 'gap' ? gapColor(v, underMajority(S.topic)) : polColor(v), [0.25, 0.75].map(q => YEARS.map((y, i) => { const vs = CODES.map(c => val(S.topic, c, i)).sort((a, b) => a - b); return vs[Math.floor(q * (vs.length - 1))]; })))}
    <div class="pair"><div class="kv"><span>In ${YEARS[0]}</span><b>${f2(first)}</b></div><div class="kv"><span>Change since ${YEARS[0]}</span><b>${sf2(dlt)}</b></div></div>
    <p class="note">${S.country ? '' : 'The shaded band holds the middle half of the 30 countries. '}${HOVER ? 'Click' : 'Tap'} a year on the line to move the whole map to it.</p>`, 'tr' + (S.country || 'eu') + S.mode + S.topic);
  tr.querySelectorAll('.pt').forEach(g => { const go = () => { stopPlay(); S.yi = Number(g.dataset.k); renderCitizens(); }; g.addEventListener('click', go); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });

  if (!document.getElementById('ranks')) return; /* rankings are not shown on this page */
  const v = id => S.country ? val(id, S.country, k) : avg(id, k);
  const rows = [...TOPICS].sort((a, b) => v(b.id) - v(a.id));
  document.getElementById('rank-title').textContent = S.mode === 'gap' ? (S.country ? `Where ${NAMES[S.country]} is most out of tune.` : 'Where the dissonance is loudest.') : (S.country ? `What divides ${NAMES[S.country]} most.` : 'What divides Europeans most.');
  document.getElementById('rank-sub').textContent = `${Y} · ${S.country ? NAMES[S.country] : 'average of 30 countries'}`;
  document.getElementById('ranks').innerHTML = rows.map((x, i) => `<button type="button" class="rowc${x.id === S.topic ? ' on' : ''}" data-t="${x.id}"><span class="i">${i + 1}</span><span class="l"><b><i style="background:${S.country ? colOf(x.id, S.country, k) : colAvg(x.id, k)}"></i>${x.name}</b><span>${M().label(v(x.id))}</span></span><span class="n">${v(x.id)}</span></button>`).join('');
  document.querySelectorAll('#ranks .rowc').forEach(b => b.addEventListener('click', () => { S.topic = b.dataset.t; openView('citizens'); }));
}

/* ======================= REAL DATA: IMMIGRATION (computed by the team) ======================= */
/* Aggregates from js/immigration-data.js: France, Italy and the United Kingdom, one 2025 vote each.
   Polarisation = share of texts with a strongly charged tone (valence below 0.3 or above 0.7, the three lowest
   and three highest of the ten bins), YouTube comments against parliamentary speeches, in %.
   Alignment = | survey support − parliamentary support |, in percentage points. */
const REAL = typeof IMMIGRATION_2025 !== 'undefined' ? IMMIGRATION_2025 : null;
const REAL_TOPIC = 'immigration';
const RMODES = { align: { name: 'Alignment', icon: 'split' }, emotion: { name: 'Polarisation', icon: 'gap' } };
const charged = h => 100 * (h[0] + h[1] + h[2] + h[7] + h[8] + h[9]);
const polPub = d => charged(d.metrics.valence.youtube), polParl = d => charged(d.metrics.valence.parliament);
const pct = v => f2(v); /* shares are kept in % internally and shown as fractions from 0 to 1 */
function isReal() { return !!REAL && S.topic === REAL_TOPIC; }
const GREENS = ['#B8EBC6', '#7ED99A', '#30D158', '#1E9E44'], NODATA = '#D1D1D6';
const tier = v => Math.min(3, Math.floor(v / 5));
const parlSupport = p => p.parliamentSupport != null ? p.parliamentSupport : 100 * p.votesFor / (p.votesFor + p.votesAgainst);
const fdate = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const pp = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1);
function realVal(c) {
  const d = REAL[c]; if (!d) return null;
  if (S.rmode === 'align') return Math.abs(d.political.surveySupport - parlSupport(d.political));
  return polPub(d);
}
function realColor(c) {
  const v = realVal(c); if (v === null) return NODATA;
  return S.rmode === 'align' ? gapColor(v) : polColor(v); /* same colour scales as the simulated issues */
}
function realTag(c) {
  const d = REAL[c]; if (!d) return 'No real data yet';
  if (S.rmode === 'align') return d.political.surveySupport >= parlSupport(d.political) ? 'Public more in favour' : 'Parliament more in favour';
  const a = polPub(d), b = polParl(d), r = a / b;
  return r >= 1.5 ? `${r.toFixed(1).replace('.0', '')}× more than parliament` : r <= 0.67 ? 'Less than parliament' : 'Close to parliament';
}
const realLabel = v => f2(v);
const REAL_LEDE = {
  align: 'Real data on immigration. Do people back tougher measures as much as their MPs voted for them? 0 means perfect alignment. 1 would mean total opposite: everyone in favour and no MP, or the reverse.',
  emotion: 'Real data on immigration. How polarised is the debate? Share of YouTube comments with a strongly negative or strongly positive tone, from 0 (none) to 1 (all of them).'
};
function realChip() {
  const c = S.hover || S.country, el = document.getElementById('cit-chip');
  if (c) {
    const d = REAL[c], v = realVal(c);
    if (!d) return chip(el, `${NAMES[c]} · Immigration`, '–', 'No real data yet', 'Real data covers France, Italy and the United Kingdom.', NODATA);
    const m = d.metrics, g = S.rmode !== 'align';
    chip(el, `${NAMES[c]} · Immigration · ${fdate(d.date)}`, realLabel(v), realTag(c), S.hover && S.hover !== S.country ? `${HOVER ? 'Click' : 'Tap'} for details.` : 'Selected.', realColor(c),
      g ? `<span class="c-hint">Strongly charged: ${pct(polPub(d))} of comments vs ${pct(polParl(d))} of speeches</span>` : `<span class="c-hint">In favour: ${f2(d.political.surveySupport)} of the public vs ${f2(parlSupport(d.political))} of MPs</span>`);
  } else chip(el, 'Immigration · 2025 votes', '3', 'countries with real data', `France, Italy and the United Kingdom. ${HOVER ? 'Hover' : 'Tap'} one.`, '#E3E3E8');
}
/* paired histogram: YouTube comments (solid) vs parliamentary speeches (outlined), ten score bins from 0 to 1 */
function hist(metric, d) {
  const yt = d.metrics[metric].youtube, pa = d.metrics[metric].parliament;
  const ymax = Math.max(...Object.values(REAL).flatMap(x => [...x.metrics[metric].youtube, ...x.metrics[metric].parliament])) * 1.08;
  const w = 520, h = 150, px = 34, top = 12, bot = 26, bw = (w - 2 * px) / 10, H = h - top - bot, y = v => top + H - v / ymax * H;
  let g = `<line x1="${px}" x2="${w - px}" y1="${top + H}" y2="${top + H}" stroke="#C7C7CC"/>`;
  for (let i = 0; i < 10; i++) {
    const x = px + i * bw, r = `${(i / 10).toFixed(1)} to ${((i + 1) / 10).toFixed(1)}`;
    g += `<rect x="${(x + bw * .1).toFixed(1)}" y="${y(yt[i]).toFixed(1)}" width="${(bw * .38).toFixed(1)}" height="${(top + H - y(yt[i])).toFixed(1)}" rx="2" fill="#1D1D1F"><title>YouTube comments, ${r}: ${Math.round(yt[i] * 100)}%</title></rect>`;
    g += `<rect x="${(x + bw * .52).toFixed(1)}" y="${y(pa[i]).toFixed(1)}" width="${(bw * .38).toFixed(1)}" height="${(top + H - y(pa[i])).toFixed(1)}" rx="2" fill="#fff" stroke="#6E6E73" stroke-width="1.5"><title>Parliamentary excerpts, ${r}: ${Math.round(pa[i] * 100)}%</title></rect>`;
  }
  g += [0, 0.5, 1].map(v => `<text x="${px + v * (w - 2 * px)}" y="${h - 6}">${v}</text>`).join('') + `<text x="${px - 6}" y="${top + 8}" style="text-anchor:end">${Math.round(ymax * 100)}%</text>`;
  const desc = `YouTube: ${yt.map(v => Math.round(v * 100) + '%').join(', ')}. Parliament: ${pa.map(v => Math.round(v * 100) + '%').join(', ')}.`;
  const gap = d.metrics[metric].gap;
  return `<div class="hist"><div class="hist-head"><b>${metric === 'valence' ? 'Tone (valence)' : 'Intensity (arousal)'}</b><span>gap <b>${gap.median.toFixed(2)}</b> · 95% interval ${gap.lower_95.toFixed(2)} to ${gap.upper_95.toFixed(2)}</span></div>
    <svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${metric} distribution, ten bins from 0 to 1. ${desc}">${g}</svg>
    <div class="hist-axis"><span>${metric === 'valence' ? 'negative' : 'calm'}</span><span>${metric === 'valence' ? 'positive' : 'intense'}</span></div></div>`;
}
const histLegend = '<div class="hist-legend"><span><i class="k-yt"></i>YouTube comments with detected emotion</span><span><i class="k-pa"></i>Parliamentary speeches</span></div>';
function renderReal() {
  const rm = S.rmode; modeBar.set(rm);
  document.getElementById('mode-lede').textContent = REAL_LEDE[rm];
  document.getElementById('cit-legend').innerHTML = `<span>${rm === 'align' ? '0 · aligned' : '0.20 · calm'}</span><span class="bar grad" style="background:${RAMP_CSS}"></span><span>${rm === 'align' ? '0.45 and more · far apart' : '0.70 · charged'}</span><span class="nodata"><i></i>No real data</span>`;
  ensureCitMap();
  if (S.country && !REAL[S.country]) S.country = null;
  citMap.paint(realVal, S.country, c => realColor(c), { scale: rm === 'align' ? 2 : 1.5, label: realLabel }); realChip();
  const det = document.getElementById('cit-detail'), tr = document.getElementById('cit-trend');
  const have = Object.keys(REAL);
  if (!S.country) {
    const li = c => `<button type="button" data-c="${c}"><span>${NAMES[c]}</span><b><i style="background:${realColor(c)}"></i>${realLabel(realVal(c))}</b></button>`;
    swap(det, `<h2>Immigration <span>with real data, 2025.</span></h2>
      <p class="quote">${rm === 'align' ? 'For each country we compare public support for tougher immigration measures with how MPs voted on them.' : 'For each country: the share of YouTube comments with a strongly charged tone, posted around one immigration vote.'}</p>
      <div class="list">${have.sort((a, b) => Math.abs(realVal(b)) - Math.abs(realVal(a))).map(li).join('')}</div>
      <p class="note">Other countries show no real data yet. Other issues on this map are simulated.</p>`, 'real-eu' + rm);
  } else {
    const c = S.country, d = REAL[c], p = d.political, v = realVal(c);
    let body;
    if (rm === 'align') {
      const ps = parlSupport(p);
      const srcs = (p.surveys || [{ label: p.surveyLabel, support: p.surveySupport, url: p.surveyUrl }]).map(s => `<a href="${s.url}" target="_blank" rel="noopener">${s.label} (${s.support}%)</a>`).join(' · ');
      const votes = (p.measures || [{ label: p.proposal, for: p.votesFor, against: p.votesAgainst, url: p.voteUrl }]).map(m => `<a href="${m.url}" target="_blank" rel="noopener">${m.label} (${m.for} for, ${m.against} against)</a>`).join(' · ');
      body = `<div class="figure"><b>${f2(v)}</b><span>alignment gap · 0 = perfectly aligned, 1 = total opposite</span></div>
        <p class="explain"><b>How to read ${f2(v)}:</b> ${Math.round(p.surveySupport)}% of the public is in favour, against ${Math.round(parlSupport(p))}% of MPs. They are ${Math.round(v)} points apart out of 100, so the gap is ${f2(v)}. The closer to 0, the better the public and its MPs are aligned.</p>
        <span class="tag" style="background:${realColor(c)}">${realTag(c)}</span>
        <div class="cmp">
          <div><div class="cmp-label"><span>Share of the public in favour</span><b>${f2(p.surveySupport)}</b></div><div class="track"><i class="fill" style="width:${p.surveySupport}%;background:var(--ink)"></i></div></div>
          <div><div class="cmp-label"><span>Share of MPs who voted in favour</span><b>${f2(ps)}</b></div><div class="track"><i class="fill" style="width:${ps}%;background:#A1A1A6"></i></div></div></div>
        <p class="srcline"><b>Survey:</b> ${srcs}</p><p class="srcline"><b>Vote${p.measures ? 's' : ''}:</b> ${votes}</p>
        <p class="note">${p.note}</p>`;
    } else {
      const pp2 = polParl(d);
      body = `<div class="figure"><b>${pct(v)}</b><span>share of public comments with a strongly charged tone, from 0 to 1</span></div>
        <span class="tag" style="background:${realColor(c)}">${realTag(c)}</span>
        <div class="cmp">
          <div><div class="cmp-label"><span>YouTube comments, strongly charged</span><b>${pct(v)}</b></div><div class="track"><i class="fill" style="width:${v}%;background:var(--ink)"></i></div></div>
          <div><div class="cmp-label"><span>Speeches in parliament, strongly charged</span><b>${pct(pp2)}</b></div><div class="track"><i class="fill" style="width:${pp2}%;background:#A1A1A6"></i></div></div></div>
        <p class="srcline"><b>Strongly charged:</b> a tone score below 0.3 (very negative) or above 0.7 (very positive), the outer bars of the first chart below.</p>
        <p class="basis">Vote of ${fdate(d.date)} · <b>${d.n_speeches}</b> parliamentary excerpts · <b>${d.n_comments}</b> comments with detected emotion on <b>${d.n_videos}</b> videos</p>
        ${histLegend}${hist('valence', d)}${hist('arousal', d)}`;
    }
    swap(det, `<button type="button" class="back" id="cit-back">‹ All three countries</button>
      <h2>Immigration <span>in ${NAMES[c]}.</span></h2>${body}`, 'real' + c + rm);
    document.getElementById('cit-back').addEventListener('click', () => { S.country = null; renderCitizens(); });
  }
  det.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { S.country = b.dataset.c; renderCitizens(); }));
  swap(tr, rm === 'align'
    ? `<h2>How we measure it. <span>Survey against vote.</span></h2>
      <p class="quote">Gap = | share of the public in favour − share of MPs who voted in favour |, both as a fraction of 1. 0 means the public and its MPs agree exactly.</p>
      <p class="quote">The United Kingdom is a direct match: a cap on arrivals, and a vote on a cap on visas. France and Italy use broader questions, so read them as an estimate.</p>
      <p class="note">Never used to rate a party or a member of parliament.</p>`
    : `<h2>How we measure it. <span>Calm or charged.</span></h2>
      <p class="quote">A text model gives every comment and every speech a tone score from 0 (very negative) to 1 (very positive). A calm, factual text sits near the middle.</p>
      <p class="quote">Polarisation is the share of texts far from the middle: below 0.3 or above 0.7. The more texts at the extremes, the more polarised the debate.</p>
      <p class="note">Scores come from a published multilingual text model. They describe the texts, not what a whole country feels.</p>`, 'real-how' + rm);
}

/* ======================= COMPANIES ======================= */
const C = { co: 'total', line: 'wind', country: null, note: false, hover: null };
const coBar = lampBar(document.getElementById('co-list'), COMPANIES.map(c => ({ id: c.id, label: c.name, logo: `assets/companies/${c.id}.png` })), { onSelect: id => { C.co = id; C.line = COMPANIES.find(x => x.id === id).lines[0].id; C.note = false; buildLines(); renderCompanies(); } });
let lineBar = null;
function buildLines() { const co = COMPANIES.find(x => x.id === C.co); lineBar = lampBar(document.getElementById('lines'), co.lines.map(l => ({ id: l.id, label: l.name })), { onSelect: id => { C.line = id; C.note = false; renderCompanies(); } }); }
buildLines();
let coMap = null;
function coChip() {
  const co = COMPANIES.find(x => x.id === C.co), line = co.lines.find(x => x.id === C.line), F = FR[C.line], c = C.hover || C.country, el = document.getElementById('co-chip');
  if (c) chip(el, `${NAMES[c]} · ${line.name}`, F[c].f, fLabel(F[c].f), C.hover && C.hover !== C.country ? `${HOVER ? 'Click' : 'Tap'} for details.` : 'Selected.', coColor(F[c].f));
  else { const a = Math.round(CODES.reduce((s, x) => s + F[x].f, 0) / CODES.length); chip(el, `Europe · ${co.name}`, a, fLabel(a), `Average friction. ${HOVER ? 'Hover' : 'Tap'} a country.`, coColor(a)); }
}
function renderCompanies() {
  const co = COMPANIES.find(x => x.id === C.co), line = co.lines.find(x => x.id === C.line), F = FR[C.line];
  coBar.set(C.co); lineBar.set(C.line);
  const rc = document.getElementById('co-report-cta');
  if (rc) { rc.href = `reports/${co.id}.pdf`; rc.setAttribute('download', `Dissonance-report-${co.id}.pdf`); rc.querySelector('img').src = `assets/companies/${co.id}.png`; document.getElementById('co-report-name').textContent = co.name; }
  if (!coMap) coMap = makeMap(document.getElementById('co-stage'), c => { C.country = C.country === c ? null : c; C.note = false; renderCompanies(); }, c => { C.hover = c; coChip(); });
  coMap.paint(c => F[c].f, C.country, (c, v) => coColor(v)); coChip();
  const det = document.getElementById('co-detail'), sig = document.getElementById('co-signals'), topic = TOPICS.find(t => t.id === line.topic);
  const sorted = [...CODES].sort((x, y) => F[x].f - F[y].f);
  const li = c => `<button type="button" data-c="${c}"><span>${NAMES[c]}</span><b><i style="background:${coColor(F[c].f)}"></i>${f2(F[c].f)}</b></button>`;
  if (!C.country) {
    const a = Math.round(CODES.reduce((s, c) => s + F[c].f, 0) / CODES.length);
    swap(det, `<h2>${line.name} <span>across Europe, for ${co.name}.</span></h2>
      <div class="figure"><b data-count="${a}">${f2(a)}</b><span>average political friction</span></div>
      <span class="tag" style="background:${coColor(a)}">${fLabel(a)}</span>
      <div class="cols"><div><p class="colhead">Best fit</p><div class="list">${sorted.slice(0, 3).map(li).join('')}</div></div>
      <div><p class="colhead">Most friction</p><div class="list">${sorted.slice(-3).reverse().map(li).join('')}</div></div></div>`, 'eu' + C.line);
    swap(sig, `<h2>One score per country. <span>Two signals behind it.</span></h2>
      <div class="pair"><div class="kv"><span>From parliament</span><b>Tone</b></div><div class="kv"><span>From the public</span><b>Support</b></div></div>
      <p class="quote">Tap a country to see public support, the tone in parliament and how it has moved since 2021.</p>
`, 'sig-eu');
  } else {
    const c = C.country, d = F[c], delta = d.f - d.prev, cit = GAP[line.topic][c].traj[NOW];
    swap(det, `<button type="button" class="back" id="co-back">‹ All of Europe</button>
      <h2>${line.name} <span>in ${NAMES[c]}, today.</span></h2>
      <div class="figure"><b data-count="${d.f}">${f2(d.f)}</b><span>political friction, from 0 to 1</span></div>
      ${basisLine(basis(C.line + c, NOW), 'speeches')}
      <span class="tag" style="background:${coColor(d.f)}">${fLabel(d.f)}</span>
      <p class="quote">${d.mentions} parliamentary speeches mentioned this activity over the last 12 months. Friction ${delta > 0 ? 'rose' : 'eased'} by ${(Math.abs(delta) / 100).toFixed(2)} since 2021.</p>
      <button type="button" class="link" id="co-cit">See ${topic.name.toLowerCase()} in ${NAMES[c]} for citizens ›</button>`, 'c' + c + C.line);
    swap(sig, `<h2>What sits <span>behind the score.</span></h2>
      <div class="pair">
        <div class="kv"><span>Public support</span><b>${d.support}%</b></div><div class="kv"><span>Parliament tone</span><b>${tone(d.toneScore)}</b></div>
        <div class="kv"><span>Debate heat</span><b>${f2(d.heat)}</b></div><div class="kv"><span>Since 2021</span><b>${sf2(delta)}</b></div></div>
`, 'sig' + c + C.line);
    document.getElementById('co-back').addEventListener('click', () => { C.country = null; renderCompanies(); });
    document.getElementById('co-cit').addEventListener('click', () => { S.topic = line.topic; S.country = c; S.yi = NOW; S.mode = 'gap'; location.hash = 'citizens'; });
  }
  det.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', () => { C.country = b.dataset.c; renderCompanies(); }));
  if (!document.getElementById('co-rows')) return;
  document.getElementById('co-rank-title').textContent = `Where ${line.name.toLowerCase()} fits the political climate.`;
  document.getElementById('co-rank-sub').textContent = `${co.name} · ${line.name} · today`;
  const pick = [...sorted.slice(0, 5), ...sorted.slice(-5).reverse()];
  document.getElementById('co-rows').innerHTML = pick.map((c, i) => `<button type="button" class="rowc${c === C.country ? ' on' : ''}" data-c="${c}"><span class="i">${i < 5 ? i + 1 : CODES.length - i + 5}</span><span class="l"><b><i style="background:${coColor(F[c].f)}"></i>${NAMES[c]}</b><span>${i < 5 ? 'Best fit' : 'Most friction'}</span></span><span class="n">${F[c].f}</span></button>`).join('');
  document.querySelectorAll('#co-rows .rowc').forEach(b => b.addEventListener('click', () => { C.country = b.dataset.c; openView('companies'); }));
}

/* ======================= ROUTING ======================= */
/* open a view and land at the top of the page (used by the rankings in the annex) */
function openView(v) { if (location.hash === '#' + v) route(); else location.hash = v; scrollTo({ top: 0, behavior: 'auto' }); }
function route() {
  if (location.hash === '#more') { location.replace('method.html'); return; }
  const view = location.hash === '#companies' ? 'companies' : 'citizens';
  for (const v of ['citizens', 'companies']) document.getElementById('view-' + v).hidden = v !== view;
  tabs.set(view);
  const sec = document.getElementById('view-' + view); sec.classList.remove('enter'); void sec.offsetWidth; sec.classList.add('enter');
  if (view === 'citizens') renderCitizens(); else if (view === 'companies') renderCompanies(); else { renderCitizens(); renderCompanies(); }
  if (view === 'more') scrollTo({ top: 0, behavior: 'auto' });
  requestAnimationFrame(() => { tabs.place(); modeBar && modeBar.place(); topicBar.place(); coBar.place(); lineBar.place(); });
}
window.addEventListener('hashchange', route);
document.fonts && document.fonts.ready.then(() => { tabs.place(); modeBar && modeBar.place(); topicBar.place(); coBar.place(); lineBar.place(); });
route();
