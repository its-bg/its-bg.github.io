/* Clickable prototypes built from 1440 x 900 frames: the old way to add a rule, the inline fix (option 1)
   and the two Formatting tabs (option 3).
   Each plays itself while on screen. A click inside hands control to the visitor. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), small = matchMedia('(max-width: 640px)');

  /* steps: { say, cam: part shown on a phone (x, y, width), at: () => [x, y] or undefined, next: () => to the next step }
     show(n) draws step n, click(e, key) returns true if it handled the click */
  const proto = (root, { steps, show, jump, click, escape, rest }) => {
    const $ = (q) => root.querySelector(q), view = $('.fr-view'), stage = $('.fr-stage'), ring = $('.fr-ring'), cursor = $('.fr-cursor'), hint = $('.fr-hint'), play = $('.fr-play');
    const nums = [...root.querySelectorAll('.fr-steps button')];
    let n = 0, auto = !calm.matches, seen = false, timers = [], note = '';
    const fit = () => {
      const w = view.clientWidth, [x, y, cw] = small.matches ? steps[n].cam : [0, 0, 1440], k = w / cw;
      stage.style.setProperty('--k', k);
      stage.style.setProperty('--cx', -x + 'px');
      stage.style.setProperty('--cy', -Math.max(0, Math.min(y, 900 - view.clientHeight / k)) + 'px');
    };
    const move = ([x, y]) => { cursor.style.transform = `translate(${x}px, ${y}px)`; };
    const paint = (focus) => {
      const s = steps[n]; show(n);
      root.dataset.at = n; root.dataset.auto = +auto; play.textContent = auto ? 'Pause' : 'Play';
      const at = s.at && s.at();
      ring.classList.toggle('off', !at); cursor.classList.toggle('off', !at);
      if (at) { ring.style.translate = `${at[0]}px ${at[1]}px`; if (!auto) move(at); }
      if (auto) hint.removeAttribute('aria-live'); else hint.setAttribute('aria-live', 'polite');
      hint.textContent = note || s.say;
      nums.forEach((b, i) => { if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
      fit();
      if (focus) { const f = s.focus && s.focus(); if (f) f.focus({ preventScroll: true }); }
      plan();
    };
    const go = (i, focus, text = '') => { n = i; note = text; paint(focus); };
    const plan = () => {
      timers.forEach(clearTimeout); timers = []; cursor.classList.remove('press');
      if (!auto || !seen || document.hidden) return;
      const t = (ms, f) => timers.push(setTimeout(f, ms)), s = steps[n], at = s.at && s.at();
      if (!at) return t(4200, () => { move(rest); jump(0); });
      const h = s.hold || 0; // extra reading time
      t(700 + h, () => move(at)); t(1750 + h, () => cursor.classList.add('press')); t(1950 + h, () => s.next());
    };
    view.addEventListener('click', (e) => {
      auto = false;
      if (click(e, e.detail === 0)) return;
      if (small.matches && steps[n].tap) return steps[n].next();
      paint();
    });
    view.addEventListener('focusin', (e) => { if (auto && e.target.matches(':focus-visible')) { auto = false; paint(); } });
    view.addEventListener('keydown', (e) => { if (e.key === 'Escape') escape(); });
    nums.forEach((b, i) => b.addEventListener('click', () => { auto = false; jump(i); }));
    play.addEventListener('click', () => { auto = !auto; if (auto) jump(steps[n].at ? n : 0); else paint(); });
    document.addEventListener('visibilitychange', plan);
    new ResizeObserver(fit).observe(view);
    new IntersectionObserver(([e]) => { const v = e.intersectionRatio >= .4; if (v !== seen) { seen = v; plan(); } }, { threshold: [0, .4] }).observe(view);
    move(rest);
    const at = (el) => { const r = el.getBoundingClientRect(), s = stage.getBoundingClientRect(), k = s.width / 1440; return [(r.left + r.width / 2 - s.left) / k, (r.top + r.height / 2 - s.top) / k]; };
    return { go, paint, at, step: () => n };
  };

  /* 1. The old way to add a formatting rule: menu, Tools, Formatting rules, Add rule, pop-up */
  const rules = (root) => {
    const $ = (q) => root.querySelector(q), $$ = (q) => [...root.querySelectorAll(q)];
    const cur = $('#fr-cur'), exp = $('#fr-exp'), submit = $('[data-a="save"]'), list = $('[data-rules]');
    const on = [[], ['menu'], ['menu', 'tools'], ['window'], ['window', 'add']];
    let added = 0, p;
    const check = () => {
      const ok = !!(cur.value.trim() && exp.value.trim());
      submit.disabled = !ok; submit.style.background = ok ? '#1B7A98' : '#A5AFB4';
      const c = submit.previousElementSibling; c.style.color = ok ? '#527784' : '#A5AFB4'; c.style.borderColor = ok ? '#D9E2E4' : '#A5AFB4';
    };
    const go = (i, focus, note) => { cur.value = exp.value = ''; check(); p.go(i, focus, note); };
    const step = (i, a, at, say, cam) => ({ say, cam, at: () => at, tap: true, next: () => go(i + 1), focus: () => $(`[data-a="${a}"]`) });
    const save = (focus) => {
      const row = list.firstElementChild.cloneNode(true); row.children[1].textContent = cur.value.trim();
      list.prepend(row); $('[data-count]').textContent = 80 + ++added;
      go(3, focus, 'The rule is in the list, and works once the mic restarts.');
    };
    const act = { toggleMenu: (f) => go(p.step() ? 0 : 1, f), openTools: (f) => go(2, f), openWindow: (f) => go(3, f), openAdd: (f) => go(4, f), close: (f) => go(0, f), closeAdd: (f) => go(3, f), save };
    p = proto(root, {
      rest: [1240, 560], jump: (i) => go(i),
      steps: [
        step(0, 'toggleMenu', [1387, 790], 'Click the menu on the mic bar.', [1000, 500, 440]),
        step(1, 'openTools', [1296, 609], 'Open Tools.', [1000, 500, 440]),
        step(2, 'openWindow', [1180, 705], 'Choose Formatting rules.', [1000, 500, 440]),
        step(3, 'openAdd', [1062, 184], 'Click Add rule.', [530, 94, 600]),
        { say: 'Type what Spectra writes now and what you want instead, then submit.', cam: [470, 94, 500], focus: () => cur },
      ],
      show: (n) => $$('[data-if]').forEach((d) => { d.hidden = !on[n].includes(d.dataset.if); }),
      click: (e, key) => { const b = e.target.closest('[data-a]'); if (b) act[b.dataset.a](key); return !!b; },
      escape: () => { if (p.step()) act[p.step() === 4 ? 'closeAdd' : 'close'](true); },
    });
    [cur, exp].forEach((i) => { i.addEventListener('input', check); i.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !submit.disabled) save(true); }); });
    p.paint();
  };

  /* 2. Option 1: click an underlined phrase, pick a format, the phrase changes */
  const inline = (root) => {
    const $ = (q) => root.querySelector(q), btn = (k) => $(`[data-a="toggle"][data-k="${k}"]`), opts = (k) => [...root.querySelectorAll(`[data-a="pick"][data-k="${k}"]`)];
    const keys = ['a', 'b', 'c', 'd', 'e'], said = Object.fromEntries(keys.map((k) => [k, btn(k).textContent])), cam = [340, 440, 520];
    let open = '', last = '', done = {}, p;
    const go = (focus) => p.go(open ? 1 : last ? 2 : 0, focus);
    const toggle = (k, f) => { open = open === k ? '' : k; if (open) last = ''; go(f); };
    const pick = (k, t, f) => { done[k] = t; open = ''; last = k; go(f); };
    p = proto(root, {
      rest: [760, 720],
      jump: (i) => { done = {}; last = ''; open = i === 1 ? 'e' : ''; if (i === 2) pick('e', opts('e')[0].textContent); else go(); },
      steps: [
        { say: 'Click an underlined phrase, like “thrice a day”.', cam, tap: true, at: () => { const k = ['e', ...keys].find((x) => !done[x]); return k && p.at(btn(k)); }, next: () => toggle('e'), focus: () => btn('e') },
        { say: 'Pick the format you want.', cam, at: () => p.at(opts(open)[0]), next: () => pick(open, opts(open)[0].textContent), focus: () => opts(open)[0] },
        { say: 'The phrase changes right there, in one click.', cam, focus: () => btn(last) },
      ],
      show: () => {
        keys.forEach((k) => {
          const b = btn(k), now = done[k];
          b.textContent = now || said[k]; b.setAttribute('aria-expanded', open === k);
          b.style.borderBottomColor = now ? 'transparent' : '#E07A1F'; b.style.background = now ? '#F0F4F5' : open === k ? '#FDEBD8' : 'transparent';
          $(`[data-pop="${k}"]`).hidden = open !== k;
          opts(k).forEach((o, i) => { o.style.background = now === o.textContent || (!now && !i) ? '#F0F4F5' : 'transparent'; });
        });
        $('[data-toast]').hidden = !last;
        if (last) $('[data-changed]').textContent = 'Changed to ' + done[last];
      },
      click: (e, key) => {
        const b = e.target.closest('[data-a]'), k = b && b.dataset.k;
        if (b && b.dataset.a === 'toggle') toggle(k, key);
        else if (b && b.dataset.a === 'pick') pick(k, b.textContent, key);
        else if (b) { const u = last; delete done[u]; last = ''; go(); if (key) btn(u).focus({ preventScroll: true }); }
        else if (open) { open = ''; go(); }
        else return false;
        return true;
      },
      escape: () => { if (open) { const k = open; open = ''; go(); btn(k).focus({ preventScroll: true }); } },
    });
    p.paint();
  };

  /* 3. Option 3: the Preferences tab, then the Custom rules tab */
  const tabs = (root) => {
    const all = (q) => [...root.querySelectorAll(q)], btn = all('[data-a]'), cam = [530, 94, 600];
    const p = proto(root, {
      rest: [980, 520], jump: (i) => p.go(i),
      steps: [
        { say: 'Preferences come first. Click Custom rules to switch.', cam, tap: true, hold: 1600, at: () => p.at(btn[1]), next: () => p.go(1), focus: () => btn[1] },
        { say: 'Every rule doctors had already added stays here, in its own tab.', cam, focus: () => btn[0] },
      ],
      show: (n) => { all('[data-if]').forEach((d, i) => { d.hidden = i !== n; }); btn.forEach((b, i) => b.setAttribute('aria-pressed', i === n)); },
      click: (e, key) => { const b = e.target.closest('[data-a]'); if (b) { p.go(+b.dataset.a); if (key) b.focus({ preventScroll: true }); } return !!b; },
      escape: () => {},
    });
    p.paint();
  };

  document.querySelectorAll('.fr[data-proto]').forEach((r) => ({ rules, inline, tabs })[r.dataset.proto](r));

  /* 4. The solution: a slider that uncovers the old screen (left) or the new one (right).
     It moves once by itself when it comes into view, to show that it can be dragged. */
  document.querySelectorAll('[data-compare]').forEach((root) => {
    const $ = (q) => root.querySelector(q), view = $('.fr-view'), stage = $('.fr-stage'), range = $('.ba-range');
    let raf = 0;
    const draw = () => {
      const v = +range.value, x = small.matches ? 300 : 0, w = small.matches ? 840 : 1440; // on a phone, only the window
      stage.style.setProperty('--k', view.clientWidth / w); stage.style.setProperty('--cx', -x + 'px');
      root.style.setProperty('--at', v + '%');
      root.style.setProperty('--cut', Math.max(0, Math.min(800, x + w * v / 100 - 320)) + 'px');
      root.dataset.end = v > 88 ? 'before' : v < 12 ? 'after' : '';
      range.setAttribute('aria-valuetext', v > 77 ? 'Before' : v < 23 ? 'After' : 'Half before, half after');
    };
    const stop = () => { cancelAnimationFrame(raf); raf = 0; };
    range.addEventListener('input', () => { stop(); draw(); });
    ['pointerdown', 'keydown', 'focus'].forEach((e) => range.addEventListener(e, () => { stop(); io.disconnect(); }));
    new ResizeObserver(draw).observe(view);
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio < .6) return;
      io.disconnect(); if (calm.matches) return;
      let t0;
      const tick = (t) => { t0 ??= t; const p = Math.min(1, (t - t0 - 400) / 2600); if (p > 0) { range.value = 50 + 22 * Math.sin(p * 2 * Math.PI); draw(); } raf = p < 1 ? requestAnimationFrame(tick) : 0; };
      raf = requestAnimationFrame(tick);
    }, { threshold: [0, .6] });
    io.observe(view); draw();
  });
})();
