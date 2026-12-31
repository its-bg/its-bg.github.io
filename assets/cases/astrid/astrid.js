// Prezent Astrid AI: the interactive parts of this case study
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const press = (btns, k) => btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  const seen = (el, fn, t = .35) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold: t }).observe(el);

  // focus outlines are for the Tab key only, so a click never leaves one behind
  const kb = on => document.documentElement.classList.toggle('kb', on);
  addEventListener('keydown', e => { if (e.key === 'Tab') kb(true); }, true);
  addEventListener('pointerdown', () => kb(false), true);

  // the film plays while it is on screen, until someone pauses it
  all('.az-film').forEach(f => {
    const v = f.querySelector('video'), b = f.querySelector('button'); let held = still;
    const label = () => { b.textContent = v.paused ? 'Play' : 'Pause'; };
    ['play', 'pause'].forEach(e => v.addEventListener(e, label));
    b.addEventListener('click', () => { held = !v.paused; held ? v.pause() : v.play().catch(() => {}); });
    seen(v, on => { if (!on) v.pause(); else if (!held) v.play().catch(() => {}); }, .25);
  });

  // click-through screens: replace the pictures in the page to change them, this part stays the same
  all('[data-proto]').forEach(p => {
    const sc = all('.sc', p), cp = all('.cp', p), tabs = all('.az-tabs button', p); let timer;
    const go = k => {
      clearTimeout(timer);
      sc.forEach((s, i) => s.classList.toggle('on', i === k)); cp.forEach((c, i) => c.classList.toggle('on', i === k)); press(tabs, k);
    };
    tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
    // a loader only moves on by itself when it was reached from the screen before it
    all('.hs', p).forEach(h => h.addEventListener('click', () => {
      const k = +h.dataset.to; go(k); tabs[k].focus({ preventScroll: true });
      if (sc[k].dataset.auto) timer = setTimeout(() => go(k + 1), +sc[k].dataset.auto);
    }));
  });

  // expand: opens any screen large, with a before and after switch when it belongs to a pair
  const big = document.createElement('dialog'); let back;
  big.className = 'az-big'; big.setAttribute('data-lenis-prevent', ''); document.querySelector('.cs').append(big);
  big.addEventListener('close', () => { if (big.open) return; big.replaceChildren(); back?.focus({ preventScroll: true }); });
  // a click on the empty space around the screen closes it; a drag that only ends there does not
  const empty = e => !e.target.closest('.az-scr, .az-key li, .sw, .cl, .hd p'); let out = false;
  big.addEventListener('pointerdown', e => { out = empty(e); });
  big.addEventListener('click', e => { if (out && empty(e)) big.close(); });
  const make = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
  const title = f => { const c = f.querySelector('figcaption'); return (c.querySelector('b') || c.firstChild).textContent.trim(); };
  const expand = (figs, k, from) => {
    const views = figs.map(f => {
      const scr = f.querySelector('.az-scr').cloneNode(true), key = f.querySelector('.az-key');
      scr.classList.remove('xp'); scr.querySelector('img').loading = 'eager';
      const v = make('div', f.classList.contains('bad') ? 'bad' : 'good', make('div', 'pan', scr));
      if (key) v.append(key.cloneNode(true)); return v;
    });
    const tabs = figs.length < 2 ? [] : figs.map((f, i) => {
      const [a, ...r] = title(f).split(':'), b = make('button', f.classList.contains('bad') ? 'bad' : 'good', make('b', '', a), make('span', '', ':' + r.join(':')));
      b.type = 'button'; b.addEventListener('click', () => show(i)); return b;
    });
    const show = i => { views.forEach((v, j) => v.classList.toggle('on', j === i)); press(tabs, i); };
    const x = make('button', 'x', 'Close'); x.type = 'button'; x.addEventListener('click', () => big.close());
    const sw = tabs.length ? make('div', 'sw', ...tabs) : make('p', '', title(figs[0]));
    big.setAttribute('aria-label', title(figs[k]));
    big.replaceChildren(make('div', 'in', make('div', 'hd', sw, make('div', 'cl', make('span', '', 'Click Esc/Outside to close'), x)), make('div', 'st', ...views)));
    big.onkeydown = e => { const d = { ArrowLeft: 0, ArrowRight: 1 }[e.key]; if (d !== undefined && tabs.length) { e.preventDefault(); show(d); tabs[d].focus(); } };
    // on a phone the two screens scroll together, so the same part stays in view
    const pans = all('.pan', big); pans.forEach(p => p.addEventListener('scroll', () => pans.forEach(q => { if (q !== p && Math.abs(q.scrollLeft - p.scrollLeft) > 1) q.scrollLeft = p.scrollLeft; })));
    back = from; show(k); big.showModal(); (tabs[k] || x).focus();
  };
  all('.az-fr, .az-shots figure').forEach(f => {
    const scr = f.querySelector('.az-scr:not(.crop):not(.photo)'), cap = f.querySelector('figcaption'); if (!scr || !cap) return;
    const pair = f.closest('.az-pair'), figs = pair ? all('.az-fr', pair) : [f], b = make('button', 'az-xb');
    b.type = 'button'; b.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9"/></svg>';
    b.title = 'Expand'; b.setAttribute('aria-label', 'Expand ' + title(f)); scr.classList.add('xp');
    [b, scr].forEach(e => e.addEventListener('click', () => expand(figs, figs.indexOf(f), b))); cap.append(b);
  });

  // design system: pick a colour, see where it works
  all('[data-sys]').forEach(s => {
    const btns = all('.tk button', s), [name, use] = s.querySelector('.us').children;
    const go = k => {
      const { k: key, u } = btns[k].dataset; press(btns, k); s.classList.add('pick');
      all('[data-t]', s).forEach(e => e.classList.toggle('hit', e.dataset.t.split(' ').includes(key)));
      name.textContent = btns[k].querySelector('b').textContent; use.textContent = u;
    };
    btns.forEach((b, i) => { b.addEventListener('click', () => go(i)); b.addEventListener('mouseenter', () => go(i)); });
    go(0);
  });

  // Astrid AI: the conversation plays once, and each moment can be opened again
  all('[data-chat]').forEach(c => {
    const log = c.querySelector('.lg'), im = c.querySelector('.im'), btns = all('.mo button', c); let run = 0;
    const svg = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
    const thumb = 'M7 11v9H4v-9zM7 11l4-8a2 2 0 0 1 2 2v4h6l-1.6 9.4a2 2 0 0 1-2 1.6H7';
    const add = (cls, html) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; log.append(d); return d; };
    const parts = [
      async w => { add('me', 'Can you change?'); await w(); add('ask', '<em>Response needed</em><b>What would you like to change in your presentation? Is there a particular slide you’d like me to work on?</b>'); },
      async w => { add('me', 'Replace the image on slide 2'); await w(); im.classList.add('swap'); add('', 'Your presentation is ready! You can refine it further by describing the changes you’d like below.'); add('act', `<span class="un">${svg('<path d="M9 7L4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>')}Undo</span><span class="fb">${svg(`<path d="${thumb}"/>`)}</span><span class="fb">${svg(`<g transform="rotate(180 12 12)"><path d="${thumb}"/></g>`)}</span>`); },
      async () => {},
      async () => { add('nx', '<b>What you can do next</b><span>Strengthen non-inferiority framing</span><span>Expand safety &amp; tolerability</span>'); },
    ];
    const play = async (from, on) => {
      const me = ++run, wait = ms => new Promise(r => setTimeout(r, still ? 0 : ms));
      log.replaceChildren(); im.classList.toggle('swap', from > 1);
      const quick = async () => {}, slow = async () => { if (still) return; const d = add('dots', '<i></i><i></i><i></i>'); await wait(1300); d.remove(); if (me !== run) throw 0; };
      try {
        for (let k = 0; k < from; k++) await parts[k](quick);
        for (let k = from; k < (on ? 4 : from + 1); k++) {
          if (me !== run) return;
          c.dataset.on = k; press(btns, k); await parts[k](slow); await wait(k === 2 ? 2400 : 2800);
        }
      } catch (e) { if (e) throw e; }
    };
    btns.forEach((b, i) => b.addEventListener('click', () => play(i, false)));
    let begun = false; seen(c.querySelector('.st'), on => { if (on && !begun) { begun = true; play(still ? 3 : 0, !still); } });
  });

  // formats carousel
  all('[data-car]').forEach(c => {
    const tr = c.querySelector('.tr'), tabs = all('.az-tabs button', c), n = c.querySelector('.nv span'), arrows = all('.nv button', c); let k = 0;
    const step = () => tr.children[1].offsetLeft - tr.children[0].offsetLeft;
    const show = i => { k = i; press(tabs, k); n.textContent = `${k + 1} of ${tabs.length}`; arrows[0].disabled = !k; arrows[1].disabled = k === tabs.length - 1; };
    const go = i => tr.scrollTo({ left: i * step(), behavior: still ? 'instant' : 'smooth' });
    tabs.forEach((t, i) => t.addEventListener('click', () => go(i)));
    arrows.forEach(a => a.addEventListener('click', () => go(k + +a.dataset.d)));
    tr.addEventListener('scroll', () => { const i = Math.round(tr.scrollLeft / step()); if (i !== k) show(i); }, { passive: true });
    show(0);
  });
})();
