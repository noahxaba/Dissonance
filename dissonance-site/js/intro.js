/*
 * Dissonance — Hi!ckathon #7 (2026), "AI & Democracy".
 * The present code is developed during a contest called « HI!CKATHON » organized at the request of
 * HEC Paris and Institut Polytechnique de Paris, in the context of the Hi ! PARIS Center.
 * License: GNU LGPL v3 (https://www.gnu.org/licenses/lgpl-3.0.html)
 *
 * All figures shown by this site are SIMULATED to show how the tool works. No member of parliament is ever named.
 */
(function () {
  const intro = document.getElementById('intro'); if (!intro) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const pen = $('pen-d'), dG = $('intro-d'), mark = $('intro-mark'), word = $('intro-word');
  word.innerHTML = 'issonance'.split('').map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');

  /* The D is one line. a and b push its two free ends sideways (the left bar's end and the inner bar's end);
     each end bends from its root, like a reed held at the base. a = b = 0 is the logo at rest. */
  const shape = (a, b) => `M${(64 + a).toFixed(2)} 283 L64 428 A38 38 0 0 0 102 466 H230 C344 466 414 388 414 265 C414 142 344 64 230 64 H115 C84 64 64 86 64 113 C64 154 101 170 143 178 C191 188 211 207 211 252 L${(211 + b).toFixed(2)} 333`;

  /* small animation helpers driven by requestAnimationFrame, so timing stays exact */
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  function tween(ms, ease, fn) { return new Promise(res => { const t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / ms); fn(ease(p)); if (p < 1) requestAnimationFrame(f); else res(); })(t0); }); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const write = p => pen.style.strokeDashoffset = String(1 - p);

  /* First "D × Hi! PARIS" is centred; then the partner fades and the D slides left as the rest of the word arrives */
  const collab = $('intro-collab');
  function centreShift() {
    const full = mark.getBoundingClientRect().width, dW = mark.querySelector('svg').getBoundingClientRect().width;
    collab.style.left = dW + 'px';
    return (full - dW - collab.getBoundingClientRect().width) / 2;
  }
  mark.style.setProperty('--shift', centreShift() + 'px');
  /* the partner logo and the fonts may arrive after this script: centre again once they do */
  const recentre = () => { if (!intro.classList.contains('word')) mark.style.setProperty('--shift', centreShift() + 'px'); };
  collab.querySelector('img').addEventListener('load', recentre);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(recentre);

  /* A short dissonant chord (a minor second, whose two notes beat against each other), quiet and played if the browser allows sound */
  function chord() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = new AC(), g = ac.createGain(); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.6);
      [220, 233.08].forEach(f => { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(); o.stop(ac.currentTime + 1.7); });
    } catch (e) {}
  }

  /* The tremble: the two free ends vibrate like two strings slightly out of tune (close frequencies, so they beat),
     in opposite phase, and the whole letter shivers a little. The amplitude decays and everything settles back to rest. */
  function tremble(ms) {
    return new Promise(res => {
      const t0 = performance.now();
      (function f(now) {
        const t = (now - t0) / 1000, p = (now - t0) / ms, decay = Math.exp(-t * 3.6);
        if (p >= 1) { pen.setAttribute('d', shape(0, 0)); dG.removeAttribute('transform'); return res(); }
        const a = 9 * decay * Math.sin(2 * Math.PI * 13 * t), b = 9 * decay * Math.sin(2 * Math.PI * 14.2 * t + Math.PI);
        pen.setAttribute('d', shape(a, b));
        const r = 0.6 * decay * Math.sin(2 * Math.PI * 8 * t), x = 2.5 * decay * Math.sin(2 * Math.PI * 10 * t + .6);
        dG.setAttribute('transform', `translate(${x.toFixed(2)} 0) rotate(${r.toFixed(3)} 240 265)`);
        requestAnimationFrame(f);
      })(t0);
    });
  }

  let started = false;
  async function begin() {
    if (started) return; started = true;
    intro.classList.add('on');
    if (reduced) { write(1); intro.classList.add('word'); mark.style.setProperty('--shift', '0px'); setTimeout(leave, 1200); return; }
    await wait(250);
    mark.style.setProperty('--shift', centreShift() + 'px'); intro.classList.add('collab');                                           /* "× Hi! PARIS" appears beside the D as it is written */
    await tween(1500, easeInOut, write);                                     /* 1. the pen writes the D in one stroke; its end stops short of its start */
    chord();
    await tremble(1300);                                                     /* 2. the two ends tremble, out of tune, then settle */
    await wait(500);
    intro.classList.remove('collab'); await wait(380);                       /* the partner steps back */
    intro.classList.add('word'); mark.style.setProperty('--shift', '0px');  /* 3. the rest of the name arrives */
    await wait(1900);                                                        /* 4. a beat to read the line, then the site opens by itself */
    leave();
  }
  let left = false;
  function leave() {
    if (left) return; left = true;
    try { sessionStorage.setItem('dissonance-intro', 'seen'); } catch (e) {}
    intro.classList.add('leaving');
    setTimeout(() => intro.classList.add('gone'), reduced ? 0 : 1150);
  }
  /* plays by itself on load and opens the site when done; a click or a key skips straight to the site */
  intro.addEventListener('click', leave);
  intro.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') { e.preventDefault(); leave(); } });
  /* safety net: never leave a visitor stuck on the opening screen */
  setTimeout(leave, 9000);
  addEventListener('resize', () => { if (!intro.classList.contains('word')) mark.style.setProperty('--shift', centreShift() + 'px'); });
  intro.focus();
  begin();
})();
