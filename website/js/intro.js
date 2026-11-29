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
  const bowl = $('pen-bowl'), up = $('pen-up'), low = $('pen-low'), k1 = $('knob-up'), k2 = $('knob-low');
  const dG = $('intro-d'), hUp = $('half-up'), hLow = $('half-low'), mark = $('intro-mark'), word = $('intro-word');
  word.innerHTML = 'issonance'.split('').map((ch, i) => `<span style="--i:${i}">${ch}</span>`).join('');

  /* small animation helpers driven by requestAnimationFrame, so timing stays exact and interruptible */
  const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const backOut = t => { const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
  function tween(ms, ease, fn) { return new Promise(res => { const t0 = performance.now(); (function f(now) { const p = Math.min(1, (now - t0) / ms); fn(ease(p)); if (p < 1) requestAnimationFrame(f); else res(); })(t0); }); }
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const write = (path, p) => path.style.strokeDashoffset = String(1 - p);
  const pop = (knob, s) => knob.style.transform = `scale(${s})`;

  /* Centre the D alone, then let it slide left as the rest of the word arrives */
  function centreShift() { const full = mark.getBoundingClientRect().width, dW = mark.querySelector('svg').getBoundingClientRect().width; return (full - dW) / 2; }
  mark.style.setProperty('--shift', centreShift() + 'px');

  /* A short dissonant chord (a minor second, whose two notes beat against each other), quiet and only after the visitor's click */
  function chord() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      const ac = new AC(), g = ac.createGain(); g.connect(ac.destination);
      g.gain.setValueAtTime(0.0001, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.05, ac.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + 1.6);
      [220, 233.08].forEach(f => { const o = ac.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.connect(g); o.start(); o.stop(ac.currentTime + 1.7); });
    } catch (e) {}
  }

  /* The tremble: the two half-bars vibrate like two strings slightly out of tune (close frequencies, so they beat),
     and the whole letter shivers with a decaying amplitude. Everything settles back to rest. */
  function tremble(ms) {
    return new Promise(res => {
      const t0 = performance.now();
      (function f(now) {
        const t = (now - t0) / 1000, p = (now - t0) / ms, decay = Math.exp(-t * 4.2);
        if (p >= 1) { hUp.removeAttribute('transform'); hLow.removeAttribute('transform'); dG.removeAttribute('transform'); return res(); }
        const a = 11 * decay;
        hUp.setAttribute('transform', `translate(${(a * Math.sin(2 * Math.PI * 14 * t)).toFixed(2)} 0)`);
        hLow.setAttribute('transform', `translate(${(a * Math.sin(2 * Math.PI * 15.3 * t + 1.2)).toFixed(2)} 0)`);
        const r = 0.9 * decay * Math.sin(2 * Math.PI * 9 * t), x = 4 * decay * Math.sin(2 * Math.PI * 11 * t + .6);
        dG.setAttribute('transform', `translate(${x.toFixed(2)} 0) rotate(${r.toFixed(3)} 310 363)`);
        requestAnimationFrame(f);
      })(t0);
    });
  }

  let started = false;
  async function begin() {
    if (started) return; started = true;
    intro.classList.add('on');
    if (reduced) { [bowl, up, low].forEach(pth => write(pth, 1)); pop(k1, 1); pop(k2, 1); intro.classList.add('word'); mark.style.setProperty('--shift', '0px'); return; }
    await wait(250);
    await tween(950, easeInOut, p => write(bowl, p));                       /* 1. the pen writes the bowl */
    await Promise.all([                                                      /* 2. both half-bars reach for each other… */
      tween(780, easeOut, p => write(up, p)),
      tween(560, easeOut, p => write(low, p))
    ]);
    chord();
    await Promise.all([                                                      /* 3. …end in a knob each, and miss */
      tween(420, backOut, p => pop(k1, p)),
      wait(60).then(() => tween(420, backOut, p => pop(k2, p))),
      tremble(1100)                                                          /* 4. the letter trembles, then settles */
    ]);
    intro.classList.add('word'); mark.style.setProperty('--shift', '0px');  /* 5. the rest of the name arrives */
  }
  function leave() {
    try { sessionStorage.setItem('dissonance-intro', 'seen'); } catch (e) {}
    intro.classList.add('leaving');
    setTimeout(() => intro.classList.add('gone'), reduced ? 0 : 1150);
  }
  intro.addEventListener('click', e => { if (e.target.closest('#intro-enter, #intro-skip')) return; begin(); });
  intro.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (!started) begin(); else if (intro.classList.contains('word')) leave(); } if (e.key === 'Escape') leave(); });
  $('intro-enter').addEventListener('click', leave);
  $('intro-skip').addEventListener('click', leave);
  addEventListener('resize', () => { if (!intro.classList.contains('word')) mark.style.setProperty('--shift', centreShift() + 'px'); });
  intro.focus();
})();
