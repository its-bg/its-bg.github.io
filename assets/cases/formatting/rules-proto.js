/* Old way to add a formatting rule: menu, Tools, Formatting rules, Add rule, pop-up.
   Plays itself while on screen. A click inside hands control to the visitor. */
(() => {
  const root = document.querySelector('.fr'); if (!root) return;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const view = $('.fr-view'), stage = $('.fr-stage'), ring = $('.fr-ring'), cursor = $('.fr-cursor'), hint = $('.fr-hint'), play = $('.fr-play');
  const cur = $('#fr-cur'), exp = $('#fr-exp'), submit = $('[data-a="save"]'), list = $('[data-rules]');
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 640px)');
  // per step: blocks shown, next button, where it is, hint, and the part shown on a phone (x, y, width)
  const S = [
    { on: [], next: 'toggleMenu', at: [1387, 790], say: 'Click the menu on the mic bar.', cam: [1000, 500, 440] },
    { on: ['menu'], next: 'openTools', at: [1296, 609], say: 'Open Tools.', cam: [1000, 500, 440] },
    { on: ['menu', 'tools'], next: 'openWindow', at: [1180, 705], say: 'Choose Formatting rules.', cam: [1000, 500, 440] },
    { on: ['window'], next: 'openAdd', at: [1062, 184], say: 'Click Add rule.', cam: [530, 94, 600] },
    { on: ['window', 'add'], say: 'Type what Spectra writes now and what you want instead, then submit.', cam: [470, 94, 500] },
  ];
  let n = 0, auto = !calm.matches, seen = false, added = 0, timers = [], note = '';

  const fit = () => {
    const w = view.clientWidth, [x, y, cw] = small.matches ? S[n].cam : [0, 0, 1440], k = w / cw;
    stage.style.setProperty('--k', k);
    stage.style.setProperty('--cx', -x + 'px');
    stage.style.setProperty('--cy', -Math.max(0, Math.min(y, 900 - view.clientHeight / k)) + 'px');
  };
  const check = () => {
    const ok = !!(cur.value.trim() && exp.value.trim());
    submit.disabled = !ok; submit.style.background = ok ? '#1B7A98' : '#A5AFB4';
    const c = submit.previousElementSibling; c.style.color = ok ? '#527784' : '#A5AFB4'; c.style.borderColor = ok ? '#D9E2E4' : '#A5AFB4';
  };
  const paint = (focus) => {
    const s = S[n];
    root.dataset.at = n; root.dataset.auto = +auto; play.textContent = auto ? 'Pause' : 'Play';
    $$('[data-if]').forEach((d) => { d.hidden = !s.on.includes(d.dataset.if); });
    if (s.at) { ring.style.translate = `${s.at[0]}px ${s.at[1]}px`; if (!auto) cursor.style.transform = `translate(${s.at[0]}px, ${s.at[1]}px)`; }
    if (auto) hint.removeAttribute('aria-live'); else hint.setAttribute('aria-live', 'polite');
    hint.textContent = note || s.say;
    $$('.fr-steps button').forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
    fit();
    if (focus) (s.next ? $(`[data-a="${s.next}"]`) : cur).focus({ preventScroll: true });
    plan();
  };
  const go = (i, focus) => { n = i; note = ''; cur.value = exp.value = ''; check(); paint(focus); };
  const plan = () => {
    timers.forEach(clearTimeout); timers = []; cursor.classList.remove('press');
    if (!auto || !seen || document.hidden) return;
    const at = (t, f) => timers.push(setTimeout(f, t)), s = S[n];
    if (!s.at) return at(4200, () => { cursor.style.transform = 'translate(1240px, 560px)'; go(0); });
    at(700, () => { cursor.style.transform = `translate(${s.at[0]}px, ${s.at[1]}px)`; });
    at(1750, () => cursor.classList.add('press'));
    at(1950, () => go(n + 1));
  };
  const save = (focus) => {
    const row = list.firstElementChild.cloneNode(true); row.children[1].textContent = cur.value.trim();
    list.prepend(row); $('[data-count]').textContent = 80 + ++added;
    go(3, focus); note = 'The rule is in the list, and works once the mic restarts.'; paint();
  };
  const act = { toggleMenu: (f) => go(n ? 0 : 1, f), openTools: (f) => go(2, f), openWindow: (f) => go(3, f), openAdd: (f) => go(4, f), close: (f) => go(0, f), closeAdd: (f) => go(3, f), save };

  view.addEventListener('click', (e) => {
    auto = false;
    const b = e.target.closest('[data-a]');
    if (b) return act[b.dataset.a](e.detail === 0);
    if (small.matches && S[n].next) return act[S[n].next]();
    paint();
  });
  view.addEventListener('focusin', (e) => { if (auto && e.target.matches(':focus-visible')) { auto = false; paint(); } });
  view.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && n) act[n === 4 ? 'closeAdd' : 'close'](true);
    if (e.key === 'Enter' && e.target.matches('input') && !submit.disabled) save(true);
  });
  [cur, exp].forEach((i) => i.addEventListener('input', check));
  $$('.fr-steps button').forEach((b, i) => b.addEventListener('click', () => { auto = false; go(i); }));
  play.addEventListener('click', () => { auto = !auto; if (auto) go(n === 4 ? 0 : n); else paint(); });
  document.addEventListener('visibilitychange', plan);
  new ResizeObserver(fit).observe(view);
  new IntersectionObserver(([e]) => { const v = e.intersectionRatio >= .4; if (v !== seen) { seen = v; plan(); } }, { threshold: [0, .4] }).observe(view);
  cursor.style.transform = 'translate(1240px, 560px)';
  paint();
})();
