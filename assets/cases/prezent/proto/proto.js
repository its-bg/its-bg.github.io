/* Product prototype: home -> typed -> load -> post, plus side nav and profile menu.
   Plays itself on a loop while on screen. A click inside hands control to the visitor. */
(() => {
  const root = document.querySelector('.pt'); if (!root) return;
  const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
  const base = 'assets/cases/prezent/proto/slide-';
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 640px)');
  const beacon = $('.pt-beacon'), hint = $('.pt-hint'), slide = $('.slide'), num = $('.num'), sel = $('.sel');
  const cursor = $('.pt-cursor'), playBtn = $('.pt-play');
  let s, nav, menu, seenNav, seenMenu, page, timers = [];
  let auto = !calm.matches, seen = false, steps = [], tour = 0;
  const say = { logo: 'Start on the landing page.', profile: 'The side menu slides open.', out: 'Profile, Fingerprint and language settings.', toggle: 'Close the menu to focus on the prompt.', prompt: 'Describe the deck in the prompt box.', go: 'Add files, people and a template, then generate.' };
  const tourStops = [3, 5, 6, 8];

  const guide = () => {
    if (s === 'typed') return ['go', 1148, 565, 'Click the arrow to generate the presentation.'];
    if (s === 'load') return [null, 0, 0, 'Building the presentation…'];
    if (s === 'post') return [null, 0, 0, 'Your deck is ready. Click the slides on the left to look through it.'];
    if (menu) return ['out', 760, 760, 'Click anywhere outside the menu to close it.'];
    if (nav) return seenMenu ? ['toggle', 244, 48, 'Click the panel icon to close the side menu.'] : ['profile', 44, 908, 'Click the profile to see its menu.'];
    if (seenNav || small.matches) return ['prompt', 754, 446, 'Click the prompt box to add a prompt and files.'];
    return ['logo', 38, 48, 'Click the logo to open the side menu, or go straight to the prompt box.'];
  };
  const paint = (focus) => {
    root.dataset.s = s; root.dataset.nav = +nav; root.dataset.menu = +menu;
    const [id, x, y, text] = guide();
    beacon.classList.toggle('off', !id || auto); beacon.classList.toggle('ring', !['prompt', 'out'].includes(id)); if (id) { beacon.style.setProperty('--x', x); beacon.style.setProperty('--y', y); }
    const line = auto ? say[id] || (s === 'post' ? 'The finished deck, ready to edit with Astrid.' : text) : text;
    root.dataset.auto = +auto; playBtn.textContent = auto ? 'Pause' : 'Play';
    if (auto) hint.removeAttribute('aria-live'); else hint.setAttribute('aria-live', 'polite');
    if (hint.textContent !== line) hint.textContent = line;
    const on = { logo: s === 'home' && !nav, toggle: s === 'home' && nav, profile: s === 'home' && nav, avatar: s === 'home' && !nav, prompt: s === 'home', go: s === 'typed', stop: s === 'load', thumb: s === 'post', prev: s === 'post', next: s === 'post', create: s === 'post' };
    $$('.pt-hot').forEach((b) => { b.hidden = !on[b.dataset.a]; });
    $('[data-a="prompt"]').style.setProperty('--x', nav ? 440 : 334);
    root.classList.remove('logo-hot', 'box-hot', 'go-hot');
    const at = { home: 'typed', typed: 'typed' }[s] || s;
    $$('.pt-steps button').forEach((b) => b.toggleAttribute('aria-current', false));
    $(`.pt-steps [data-go="${at}"]`).setAttribute('aria-current', 'step');
    if (focus) ($(`.pt-hot[data-a="${id === 'out' ? 'profile' : id || (s === 'post' ? 'thumb' : 'stop')}"]`) || root).focus({ preventScroll: true });
    plan();
  };
  /* autoplay: wait, move the cursor, press, then let paint() plan the next step */
  const plan = () => {
    steps.forEach(clearTimeout); steps = []; cursor.classList.remove('press');
    if (!auto || !seen || document.hidden || s === 'load') return;
    let [id, x, y] = guide(), wait, run = () => act(id);
    if (s === 'post') {
      const n = tourStops[tour];
      if (n) { x = 150; y = 190 + 76 * (n - 1); wait = tour ? 1500 : 2700; run = () => { tour++; show(n); plan(); }; }
      else { x = 1292; y = 36; wait = 2200; run = () => reset(); }
    } else wait = { logo: 1300, profile: 1200, out: 1500, toggle: 700, prompt: 1100, go: 3500 }[id];
    const at = (t, f) => steps.push(setTimeout(f, t));
    at(wait, () => { cursor.style.setProperty('--x', x); cursor.style.setProperty('--y', y); });
    at(wait + 720, () => { const hot = { logo: 'logo-hot', prompt: 'box-hot', go: 'go-hot' }[id]; if (hot) root.classList.add(hot); });
    at(wait + 1150, () => cursor.classList.add('press'));
    at(wait + 1330, run);
  };
  const setAuto = (v) => { auto = v; paint(); };
  const show = (n) => {
    page = n; num.textContent = `${n} / 9`;
    slide.src = `${base}${n === 1 ? 0 : n + 1}.webp`; slide.classList.toggle('wide', n !== 1);
    slide.style.setProperty('--h', n === 1 ? 471 : 377);
    if (!calm.matches && slide.animate && s === 'post') slide.animate([{ opacity: 0, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'ease-out' });
    sel.style.setProperty('--y', 157 + 76 * (n - 1));
    $$('.thumb').forEach((b, i) => b.setAttribute('aria-pressed', i + 1 === n));
  };
  const to = (next, focus) => {
    timers.forEach(clearTimeout); timers = []; $$('.row.done').forEach((r) => r.classList.remove('done'));
    s = next; nav = menu = false;
    if (s === 'load') {
      for (let i = 3; i <= 10; i++) new Image().src = `${base}${i}.webp`;
      const k = calm.matches ? .5 : 1;
      $$('.row').forEach((r, i) => timers.push(setTimeout(() => r.classList.add('done'), (2900 + i * 650) * k)));
      timers.push(setTimeout(() => to('post', root.contains(document.activeElement) && document.activeElement.matches('.pt-hot')), 5700 * k));
    }
    tour = 0;
    if (s === 'post') show(1);
    paint(focus);
  };
  const reset = (focus) => { seenNav = seenMenu = false; to('home', focus); };
  const act = (a, focus, el) => {
    if (a === 'out') { menu = false; seenMenu = true; }
    else if (menu && a !== 'profile' && a !== 'avatar') { menu = false; seenMenu = true; }
    else if (a === 'logo') { nav = seenNav = true; }
    else if (a === 'toggle') { nav = false; }
    else if (a === 'profile' || a === 'avatar') { menu = !menu; seenMenu = true; }
    else if (a === 'prompt') return to('typed', focus);
    else if (a === 'go') return to('load', focus);
    else if (a === 'stop') return to('typed', focus);
    else if (a === 'create') return reset(focus);
    else if (a === 'thumb') return show(+el.dataset.n);
    else if (a === 'prev') return show(page === 1 ? 9 : page - 1);
    else if (a === 'next') return show(page === 9 ? 1 : page + 1);
    paint(focus);
  };
  $('.pt-view').addEventListener('click', (e) => {
    const b = e.target.closest('.pt-hot'), key = e.detail === 0;
    auto = false; if (!b && !menu) paint();
    if (b) { act(b.dataset.a, key, b); return paint(); }
    if (menu) return act('out');
    const id = guide()[0]; if (!id) return;
    if (small.matches) return act(id);
    beacon.classList.remove('nudge'); void beacon.offsetWidth; beacon.classList.add('nudge');
  });
  [['logo', 'logo-hot'], ['prompt', 'box-hot'], ['go', 'go-hot']].forEach(([a, c]) => {
    const b = $(`[data-a="${a}"]`);
    ['pointerenter', 'focus'].forEach((t) => b.addEventListener(t, () => root.classList.add(c)));
    ['pointerleave', 'blur'].forEach((t) => b.addEventListener(t, () => root.classList.remove(c)));
  });
  root.addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu) act('out', true); });
  $$('.pt-steps button').forEach((b) => b.addEventListener('click', () => to(b.dataset.go)));
  $('.pt-replay').addEventListener('click', () => { auto = true; reset(); });
  playBtn.addEventListener('click', () => setAuto(!auto));
  $('.pt-view').addEventListener('focusin', (e) => { if (auto && e.target.matches(':focus-visible')) setAuto(false); });
  document.addEventListener('visibilitychange', () => plan());
  new IntersectionObserver(([e]) => { const v = e.intersectionRatio >= .4; if (v !== seen) { seen = v; plan(); } }, { threshold: [0, .4] }).observe($('.pt-view'));
  small.addEventListener('change', () => paint());
  page = 1; reset();
})();
