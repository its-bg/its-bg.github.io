const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

// theme
const root = document.documentElement;
const mq = matchMedia('(prefers-color-scheme: dark)');
// light by default; a visitor's own choice from the toggle is remembered
let saved = 'light';
try { saved = localStorage.getItem('theme-v3') || 'light'; } catch (e) {}
function apply(t) {
  if (t) root.dataset.theme = t; else delete root.dataset.theme;
  root.dataset.mode = t || (mq.matches ? 'dark' : 'light');
}
apply(saved);
mq.addEventListener('change', () => apply(root.dataset.theme));
document.getElementById('theme')?.addEventListener('click', () => {
  const next = root.dataset.mode === 'dark' ? 'light' : 'dark';
  apply(next);
  try { localStorage.setItem('theme-v3', next); } catch (e) {}
});

// hover ticks (card metrics and toolkit only) + a silent burst on every press
let actx = null;
function wake() {
  if (!actx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; actx = new AC(); }
  return actx.state === 'running' ? Promise.resolve() : actx.resume();
}
function tick(vol, freq) {
  const t = actx.currentTime, n = Math.floor(actx.sampleRate * .04);
  const buf = actx.createBuffer(1, n, actx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 4);
  const noise = actx.createBufferSource(); noise.buffer = buf;
  const bp = actx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.4;
  const ng = actx.createGain();
  ng.gain.setValueAtTime(.0001, t); ng.gain.exponentialRampToValueAtTime(.55 * vol, t + .004); ng.gain.exponentialRampToValueAtTime(.0001, t + .045);
  const osc = actx.createOscillator(); osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 1.35, t); osc.frequency.exponentialRampToValueAtTime(freq * .8, t + .03);
  const og = actx.createGain();
  og.gain.setValueAtTime(.0001, t); og.gain.exponentialRampToValueAtTime(.22 * vol, t + .003); og.gain.exponentialRampToValueAtTime(.0001, t + .035);
  noise.connect(bp).connect(ng).connect(actx.destination);
  osc.connect(og).connect(actx.destination);
  noise.start(t); osc.start(t); osc.stop(t + .05);
}
function burst(x, y) {
  if (reduce) return;
  const b = document.createElement('span');
  b.className = 'burst'; b.style.left = x + 'px'; b.style.top = y + 'px';
  b.innerHTML = '<i class="dot"></i>' + Array.from({ length: 8 }, (_, k) => `<i class="ray" style="--r:${k * 45}deg"></i>`).join('');
  document.body.appendChild(b);
  setTimeout(() => b.remove(), 600);
}
addEventListener('pointerdown', e => burst(e.clientX, e.clientY), { passive: true });

// hover sounds: only on the metrics in the case cards and on the toolkit basket
(() => {
  let last = 0;
  const hoverTick = (vol, freq) => {
    const t0 = performance.now();
    if (t0 - last < 60) return;
    last = t0;
    // browsers block audio until the visitor has clicked or pressed a key once; drop ticks that would play late
    wake()?.then(() => { if (performance.now() - t0 < 150) tick(vol, freq); }).catch(() => {});
  };
  const on = (el, vol, freq) => el.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !e.buttons) hoverTick(vol, freq); });
  document.querySelectorAll('.case .metrics > div').forEach(el => on(el, .5, 1050));
  document.querySelectorAll('.basket').forEach(el => on(el, .5, 900));
  document.querySelectorAll('.basket .logo').forEach((el, i) => on(el, .4, 950 + i * 70));
  // silently unlock audio on the first click or key press
  ['pointerup', 'keydown'].forEach(ev => addEventListener(ev, () => { wake(); }, { once: true, passive: true }));
})();

// background music: "Midnight drive" — upbeat chillhop with drums, bass and a plucky melody (generated, no audio file)
const music = (() => {
  const btn = document.getElementById('sound');
  if (!btn) return;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  // Am7 → Fmaj7 → Cmaj7 → G7, one bar each
  const CHORDS = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]];
  const ROOTS = [45, 41, 36, 43];
  const KICK = 'x.....x.x.....x.', SNARE = '....x.......x...', HAT = 'x.x.x.x.x.x.x.x.';
  const MEL = [0, 3, 6, 8, 11, 14], MEL_NOTE = [0, 2, 1, 3, 2, 1];
  const BPM = 88, S16 = 60 / BPM / 4, SWING = .14, VOLUME = .32;
  let bus = null, timer = null, next = 0, step = 0, playing = false, noiseBuf = null, crackle = null;

  function env(g, t, a, peak, rel) {
    g.gain.setValueAtTime(.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(.0001, t + a + rel);
  }
  function noise() { const n = actx.createBufferSource(); n.buffer = noiseBuf; return n; }
  // warm keys: detuned triangle/sine pairs with a slow tape wobble
  function keys(notes, t, dur) {
    notes.forEach((m, j) => [-1, 1].forEach(dt => {
      const o = actx.createOscillator(), w = actx.createOscillator(), wg = actx.createGain(), g = actx.createGain();
      o.type = j % 2 ? 'sine' : 'triangle'; o.frequency.value = hz(m); o.detune.value = dt * 7;
      w.frequency.value = .6; wg.gain.value = 5; w.connect(wg).connect(o.detune);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(.045, t + .03 + j * .012);
      g.gain.exponentialRampToValueAtTime(.022, t + .6);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g).connect(bus.keys); o.start(t); w.start(t); o.stop(t + dur + .05); w.stop(t + dur + .05);
    }));
  }
  function bass(m, t, dur) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = 'sine'; o.frequency.value = hz(m); env(g, t, .02, .32, dur);
    o.connect(g).connect(bus.lp); o.start(t); o.stop(t + dur + .1);
  }
  function pluck(m, t) {
    const o = actx.createOscillator(), f = actx.createBiquadFilter(), g = actx.createGain();
    o.type = 'square'; o.frequency.value = hz(m);
    f.type = 'lowpass'; f.frequency.setValueAtTime(2400, t); f.frequency.exponentialRampToValueAtTime(500, t + .25);
    env(g, t, .005, .05, .3); o.connect(f).connect(g).connect(bus.lp); o.start(t); o.stop(t + .4);
  }
  function kick(t) {
    const o = actx.createOscillator(), g = actx.createGain();
    o.frequency.setValueAtTime(115, t); o.frequency.exponentialRampToValueAtTime(42, t + .16);
    env(g, t, .004, .9, .32); o.connect(g).connect(bus.lp); o.start(t); o.stop(t + .4);
    // chords duck a little on each kick
    bus.keys.gain.cancelScheduledValues(t); bus.keys.gain.setValueAtTime(.7, t); bus.keys.gain.linearRampToValueAtTime(1, t + .35);
  }
  function snare(t) {
    const n = noise(), bp = actx.createBiquadFilter(), g = actx.createGain();
    bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = .8; env(g, t, .003, .28, .18);
    n.connect(bp).connect(g).connect(bus.lp); n.start(t, Math.random()); n.stop(t + .25);
    const o = actx.createOscillator(), og = actx.createGain();
    o.frequency.value = 190; env(og, t, .003, .12, .08); o.connect(og).connect(bus.lp); o.start(t); o.stop(t + .12);
  }
  function hat(t, v) {
    const n = noise(), hp = actx.createBiquadFilter(), g = actx.createGain();
    hp.type = 'highpass'; hp.frequency.value = 7500; env(g, t, .002, v, .045);
    n.connect(hp).connect(g).connect(bus.lp); n.start(t, Math.random()); n.stop(t + .07);
  }
  function loop() {
    while (next < actx.currentTime + .15) {
      const i = step % 16, bar = Math.floor(step / 16) % 4, t = next + (i % 2 ? SWING * S16 : 0);
      if (i === 0) keys(CHORDS[bar], t, S16 * 16);
      if (KICK[i] === 'x') kick(t);
      if (SNARE[i] === 'x') snare(t);
      if (HAT[i] === 'x') hat(t, i % 4 === 0 ? .07 : .04);
      if (i === 0) bass(ROOTS[bar], t, S16 * 6);
      if (i === 10) bass(ROOTS[bar], t, S16 * 3);
      const mi = MEL.indexOf(i); if (mi > -1) pluck(CHORDS[bar][MEL_NOTE[mi]] + 12, t);
      next += S16; step++;
    }
  }
  function start() {
    if (!bus) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const master = actx.createGain(); master.gain.value = 0; master.connect(actx.destination);
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; lp.Q.value = .6; lp.connect(master);
      const k = actx.createGain(); k.connect(lp);
      // soft vinyl bed
      const cb = actx.createBuffer(1, actx.sampleRate * 3, actx.sampleRate), cd = cb.getChannelData(0);
      for (let i = 0; i < cd.length; i++) cd[i] = Math.random() < .0008 ? (Math.random() * 2 - 1) * .7 : (Math.random() * 2 - 1) * .01;
      crackle = actx.createBufferSource(); crackle.buffer = cb; crackle.loop = true;
      const cf = actx.createBiquadFilter(); cf.type = 'highpass'; cf.frequency.value = 1000;
      const cg = actx.createGain(); cg.gain.value = .15; crackle.connect(cf).connect(cg).connect(master); crackle.start();
      bus = { master, lp, keys: k };
    }
    next = actx.currentTime + .1; step = 0;
    bus.master.gain.cancelScheduledValues(actx.currentTime);
    bus.master.gain.setTargetAtTime(VOLUME, actx.currentTime, .6);
    loop(); timer = setInterval(loop, 25);
  }
  function stop() {
    clearInterval(timer); timer = null;
    if (bus) { bus.master.gain.cancelScheduledValues(actx.currentTime); bus.master.gain.setTargetAtTime(0, actx.currentTime, .35); }
  }
  function set(on) {
    playing = on;
    btn.setAttribute('aria-pressed', on);
    btn.setAttribute('aria-label', on ? 'Pause background music' : 'Play background music');
    btn.title = on ? 'Pause music' : 'Play music';
    try { localStorage.setItem('music', on ? 'on' : 'off'); } catch (e) {}
    if (on) wake()?.then(() => { if (playing && !timer) start(); }); else stop();
  }
  btn.addEventListener('click', () => set(!playing));
  // keep music going across pages: if it was on, resume on the visitor's first click here
  let wasOn = false;
  try { wasOn = localStorage.getItem('music') === 'on'; } catch (e) {}
  btn.setAttribute('aria-pressed', 'false'); btn.title = 'Play music'; btn.setAttribute('aria-label', 'Play background music');
  if (wasOn) addEventListener('pointerdown', e => { if (!e.target.closest('#sound') && !playing) set(true); }, { once: true, passive: true });
})();

const yr = document.getElementById('yr');
if (yr) yr.textContent = new Date().getFullYear();



// portrait: add two sliced copies of the photo for the hover glitch
document.querySelectorAll('.avatar img').forEach(img => {
  img.classList.add('main');
  ['s1', 's2'].forEach(c => {
    const k = img.cloneNode();
    k.className = 'slice ' + c; k.alt = ''; k.setAttribute('aria-hidden', 'true');
    img.parentNode.appendChild(k);
  });
});

// case card glow
document.querySelectorAll('.case').forEach(c => c.addEventListener('pointermove', e => {
  const r = c.getBoundingClientRect();
  c.style.setProperty('--cx', e.clientX - r.left + 'px');
  c.style.setProperty('--cy', e.clientY - r.top + 'px');
}));

// reveal + count-up
function countUp(el) {
  const end = +el.dataset.count, suf = el.dataset.suffix || '', t0 = performance.now(), dur = 1400;
  (function tick(now) {
    const k = Math.min(1, (now - t0) / dur), v = Math.round(end * (1 - Math.pow(1 - k, 3)));
    el.textContent = v + suf;
    if (k < 1) requestAnimationFrame(tick);
  })(t0);
}
const io = new IntersectionObserver(entries => entries.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in');
  if (!reduce) en.target.querySelectorAll('[data-count]').forEach(countUp);
  io.unobserve(en.target);
}), { threshold: .12 });
// split headings into letters, Microdose-style
function split(el) {
  let i = 0;
  (function walk(node) {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
          const w = document.createElement('span'); w.className = 'w';
          [...part].forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i++); s.textContent = c; w.appendChild(s); });
          frag.appendChild(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) {
        // gradient words and glyphs animate as one unit
        if (n.classList.contains('glyph') || n.classList.contains('code')) { n.classList.add('ch'); n.style.setProperty('--i', i); i += 4; }
        else walk(n);
      }
    });
  })(el);
}
document.querySelectorAll('[data-split]').forEach(split);
document.querySelectorAll('.rv, [data-split]').forEach(el => io.observe(el));

// smooth scrolling
if (window.Lenis && !reduce) {
  const lenis = new Lenis({ lerp: .09, wheelMultiplier: 1 });
  window.siteLenis = lenis;
  (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    lenis.scrollTo(t, { offset: -72, duration: 1.2 });
  }));
}

// resume: preview the pages in a slide-in panel instead of downloading
(() => {
  const links = document.querySelectorAll('a[data-resume]');
  if (!links.length) return;
  const pdf = links[0].getAttribute('href');
  let panel = null, lastFocus = null;

  function build() {
    panel = document.createElement('div');
    panel.className = 'rp';
    panel.hidden = true;
    panel.innerHTML = `
      <div class="rp-scrim" data-close></div>
      <aside class="rp-panel" role="dialog" aria-modal="true" aria-labelledby="rp-title">
        <header class="rp-head">
          <div><b id="rp-title">Resume</b><span>Naveen Kumar BG · PDF, 2 pages</span></div>
          <div class="rp-actions">
            <a class="btn primary" href="${pdf}" download>Download PDF <span class="arr">↓</span></a>
            <a class="btn" href="${pdf}" target="_blank" rel="noopener">Open in new tab <span class="arr">↗</span></a>
            <button class="toggle rp-close" data-close aria-label="Close resume preview">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>
            </button>
          </div>
        </header>
        <div class="rp-doc" data-lenis-prevent>
          <img alt="Resume, page 1 of 2" data-src="assets/resume-page-1.jpg">
          <img alt="Resume, page 2 of 2" data-src="assets/resume-page-2.jpg">
        </div>
      </aside>`;
    document.body.appendChild(panel);
    panel.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  }

  function open(trigger) {
    if (!panel) build();
    panel.querySelectorAll('img[data-src]').forEach(img => { img.src = img.dataset.src; img.removeAttribute('data-src'); });
    panel.querySelector('.rp-doc').scrollTop = 0;
    lastFocus = trigger;
    panel.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('open')));
    document.documentElement.classList.add('rp-lock');
    window.siteLenis?.stop();
    panel.querySelector('.rp-close').focus({ preventScroll: true });
  }

  function close() {
    if (!panel || panel.hidden) return;
    panel.classList.remove('open');
    document.documentElement.classList.remove('rp-lock');
    window.siteLenis?.start();
    setTimeout(() => { panel.hidden = true; }, reduce ? 0 : 600);
    lastFocus?.focus({ preventScroll: true });
  }

  links.forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    open(a);
  }));
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
})();



// toolkit basket: logos rest tucked inside, and spring out into a fan on hover or focus
(() => {
  const logos = [...document.querySelectorAll('.basket .logo')];
  if (!logos.length) return;
  const n = logos.length;
  logos.forEach((el, i) => {
    const t = n > 1 ? i / (n - 1) : .5;
    // resting: a loose pile peeking over the rim
    el.style.setProperty('--rx', ((t - .5) * 96).toFixed(1) + 'px');
    el.style.setProperty('--ry', (Math.abs(t - .5) * 10 + (i % 2) * 3).toFixed(1) + 'px');
    el.style.setProperty('--rr', ((i % 2 ? 1 : -1) * (8 + (i * 7) % 10)) + 'deg');
    // popped: an arc above the basket
    const a = (-76 + t * 152) * Math.PI / 180, R = 116;
    el.style.setProperty('--px', (Math.sin(a) * R).toFixed(1) + 'px');
    el.style.setProperty('--py', (-Math.cos(a) * R * .9 - 18).toFixed(1) + 'px');
  });
})();

// drag the basket anywhere along the divider; its spot is remembered for next time
(() => {
  const basket = document.querySelector('.basket');
  const line = basket?.parentElement;
  if (!basket || !line) return;
  const HALF = 68;
  // default spot: centred under the hero portrait (until the visitor drags it somewhere else)
  const photo = document.querySelector('.hero .avatar');
  let frac = null, drag = null;
  try { const f = parseFloat(localStorage.getItem('basket-pos')); if (f >= 0 && f <= 1) frac = f; } catch (e) {}
  const photoFrac = () => {
    if (!photo) return .5;
    const p = photo.getBoundingClientRect(), l = line.getBoundingClientRect();
    return (p.left + p.width / 2 - l.left - HALF) / Math.max(1, l.width - HALF * 2);
  };
  const apply = () => {
    const f = Math.min(1, Math.max(0, frac ?? photoFrac()));
    const W = line.clientWidth, x = HALF + f * Math.max(0, W - HALF * 2);
    basket.style.setProperty('--bx', x + 'px');
  };
  apply();
  addEventListener('resize', apply, { passive: true });
  basket.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    drag = { start: e.clientX, frac: frac ?? photoFrac(), moved: false, last: e.clientX };
    try { basket.setPointerCapture(e.pointerId); } catch (err) {}
  });
  basket.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.start;
    if (!drag.moved && Math.abs(dx) < 4) return;
    drag.moved = true; basket.classList.add('dragging');
    const span = Math.max(1, line.clientWidth - HALF * 2);
    frac = Math.min(1, Math.max(0, drag.frac + dx / span));
    // tilt a little in the direction of travel
    basket.style.setProperty('--tilt', Math.max(-8, Math.min(8, (e.clientX - drag.last) * .8)) + 'deg');
    drag.last = e.clientX;
    apply();
  });
  const end = () => {
    if (!drag) return;
    if (drag.moved) { try { localStorage.setItem('basket-pos', frac.toFixed(3)); } catch (e) {} }
    drag = null; basket.classList.remove('dragging'); basket.style.setProperty('--tilt', '0deg');
  };
  basket.addEventListener('pointerup', end);
  basket.addEventListener('pointercancel', end);
  // keyboard: arrow keys nudge it along
  basket.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    frac = Math.min(1, Math.max(0, (frac ?? photoFrac()) + (e.key === 'ArrowRight' ? .05 : -.05)));
    apply();
    try { localStorage.setItem('basket-pos', frac.toFixed(3)); } catch (e2) {}
  });
})();

// cursor ripple: a small pool of rings dropped behind a moving mouse (not on touch, not with reduced motion)
(() => {
  if (reduce || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const pool = Array.from({ length: 10 }, () => { const r = document.createElement('span'); r.className = 'ripple'; r.setAttribute('aria-hidden', 'true'); document.body.appendChild(r); return r; });
  let k = 0, lx = -999, ly = -999, lt = 0;
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const now = performance.now(), d = Math.hypot(e.clientX - lx, e.clientY - ly);
    // one ring every ~60px of travel, and no more than ~12 a second
    if (d < 60 || now - lt < 80) return;
    lx = e.clientX; ly = e.clientY; lt = now;
    const r = pool[k++ % pool.length];
    r.classList.remove('go');
    r.style.setProperty('--rx', e.clientX + 'px'); r.style.setProperty('--ry', e.clientY + 'px');
    void r.offsetWidth; r.classList.add('go');
  }, { passive: true });
})();

// hero portrait intro: on the first page load of a visit, play the hover glitch for 3 seconds
(() => {
  const av = document.querySelector('.hero .avatar');
  if (!av || reduce) return;
  let seen = false;
  try { seen = sessionStorage.getItem('intro-done') === '1'; sessionStorage.setItem('intro-done', '1'); } catch (e) {}
  if (seen) return;
  setTimeout(() => {
    av.classList.add('av-intro');
    setTimeout(() => av.classList.remove('av-intro'), 3000);
  }, 450);
})();

/* ---------- case study back link: return to the page (and scroll spot) it was opened from ---------- */
(() => {
  const back = document.querySelector('.page-head a.back[href="work.html"]');
  if (!back || !document.referrer) return;
  let ref;
  try { ref = new URL(document.referrer); } catch (e) { return; }
  if (ref.origin !== location.origin) return;
  const fromHome = /\/(index\.html)?$/.test(ref.pathname), fromWork = /\/work\.html$/.test(ref.pathname);
  if (!fromHome && !fromWork) return;
  if (fromHome) { back.textContent = '← Back to home'; back.href = 'index.html#work'; }
  back.addEventListener('click', (e) => {
    if (history.length > 1) {
      e.preventDefault();
      try { sessionStorage.setItem('restore-scroll', ref.pathname); } catch (err) {}
      history.back();
    }
  });
})();

/* ---------- listing pages: remember scroll spot when opening a case, restore it on return ---------- */
(() => {
  const key = 'scroll:' + location.pathname;
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a.case[href]');
    if (a) try { sessionStorage.setItem(key, String(Math.round(scrollY))); } catch (err) {}
  });
  const restore = () => {
    let want, y;
    try { want = sessionStorage.getItem('restore-scroll'); y = sessionStorage.getItem(key); } catch (err) { return; }
    if (want !== location.pathname || y == null) return;
    try { sessionStorage.removeItem('restore-scroll'); } catch (err) {}
    const go = () => { window.siteLenis ? window.siteLenis.scrollTo(+y, { immediate: true, force: true }) : scrollTo(0, +y); };
    go(); requestAnimationFrame(go); setTimeout(go, 120);
  };
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('pageshow', restore);
})();

/* ---------- email links: copy address to clipboard instead of opening a mail app ---------- */
(() => {
  let toast, timer;
  const show = (msg) => {
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'copy-toast';
      toast.setAttribute('role', 'status');
      toast.setAttribute('aria-live', 'polite');
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('show'), 2200);
  };
  const copy = async (text) => {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
    try {
      const t = document.createElement('textarea');
      t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      const ok = document.execCommand('copy'); t.remove(); return ok;
    } catch (e) { return false; }
  };
  document.addEventListener('click', async (e) => {
    const a = e.target.closest('a[href^="mailto:"]');
    if (!a) return;
    e.preventDefault();
    const addr = decodeURIComponent(a.getAttribute('href').slice(7).split('?')[0]);
    show((await copy(addr)) ? 'Email copied: ' + addr : addr);
  });
})();

/* ---------- hero: interactive dot grid (home hero only) ---------- */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const cvs = document.createElement('canvas');
  cvs.className = 'hero-dots';
  cvs.setAttribute('aria-hidden', 'true');
  hero.prepend(cvs);
  const ctx = cvs.getContext('2d');
  const GAP = 42, R = 1.3, REACH = 150, PUSH = 16, GROW = 2.2;
  let dots = [], w = 0, h = 0, dpr = 1, mx = -9999, my = -9999, raf = 0, active = false, visible = true;
  const css = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  let cols = {};
  const readColors = () => { cols = { base: css('--ink-3') || '#8a8a8a', accent: css('--accent') || '#2f4bff', olive: '#8a8a2a' }; };

  const build = () => {
    const r = cvs.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = r.width; h = r.height;
    cvs.width = Math.round(w * dpr); cvs.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    const ox = (w % GAP) / 2, oy = (h % GAP) / 2;
    const start = w * 0.56, ramp = w * 0.1; // only the right ~40%, fading in from the left
    for (let y = oy; y <= h; y += GAP) for (let x = ox; x <= w; x += GAP) {
      if (x < start) continue;
      const n = Math.random(), fade = Math.min(1, (x - start) / ramp);
      dots.push({ x, y, cx: x, cy: y, s: 1, fade, a: 0.45 + Math.random() * 0.2,
        c: n < 0.14 ? "accent" : n < 0.17 ? "olive" : "base" });
    }
    readColors(); draw(true);
  };

  const draw = (snap) => {
    ctx.clearRect(0, 0, w, h);
    let moving = false;
    for (const d of dots) {
      const dx = d.x - mx, dy = d.y - my, dist = Math.hypot(dx, dy);
      let tx = d.x, ty = d.y, ts = 1, ta = 0;
      if (dist < REACH) {
        const f = 1 - dist / REACH, e = f * f * (3 - 2 * f);
        const k = dist ? (PUSH * e) / dist : 0;
        tx = d.x + dx * k; ty = d.y + dy * k; ts = 1 + GROW * e; ta = 0.5 * e;
      }
      const ease = snap ? 1 : 0.14;
      d.cx += (tx - d.cx) * ease; d.cy += (ty - d.cy) * ease; d.s += (ts - d.s) * ease;
      d.ta = (d.ta || 0) + (ta - (d.ta || 0)) * ease;
      if (Math.abs(tx - d.cx) > 0.05 || Math.abs(ts - d.s) > 0.005) moving = true;
      ctx.globalAlpha = Math.min(1, d.a + d.ta) * d.fade;
      ctx.fillStyle = cols[d.c];
      ctx.beginPath(); ctx.arc(d.cx, d.cy, R * d.s, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    return moving;
  };

  const loop = () => { const moving = draw(false); raf = (moving || active) && visible ? requestAnimationFrame(loop) : 0; };
  const kick = () => { if (!raf && !reduce) raf = requestAnimationFrame(loop); };

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = cvs.getBoundingClientRect();
    mx = e.clientX - r.left; my = e.clientY - r.top;
    active = mx > -REACH && my > -REACH && mx < w + REACH && my < h + REACH;
    if (active) kick();
  }, { passive: true });
  document.addEventListener('mouseleave', () => { mx = my = -9999; active = false; kick(); });
  window.addEventListener('scroll', () => { mx = my = -9999; active = false; kick(); }, { passive: true });

  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) kick(); }).observe(hero);
  let t; window.addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 150); });
  new MutationObserver(() => { readColors(); draw(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  build();
})();
