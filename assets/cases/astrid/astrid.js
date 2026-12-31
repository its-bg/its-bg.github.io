// Prezent Astrid AI: the interactive parts of this case study
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const all = (s, r = document) => [...r.querySelectorAll(s)];
  const press = (btns, k) => btns.forEach((b, i) => b.setAttribute('aria-pressed', i === k));
  const seen = (el, fn, t = .35) => new IntersectionObserver(es => es.forEach(e => fn(e.isIntersecting)), { threshold: t }).observe(el);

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

  // before and after: turns a side-by-side pair into one large screen with a switch, and lets each point zoom in
  all('.az-pair[data-ba]').forEach(p => {
    const figs = all('.az-fr', p), sw = document.createElement('div');
    p.classList.add('ba'); sw.className = 'ba-sw'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', 'Choose the old or the new screen');
    const resets = figs.map(f => {
      const scr = f.querySelector('.az-scr'), zm = document.createElement('div'), marks = all('b', scr), items = all('.az-key li', f); let at = -1;
      zm.className = 'zm'; zm.append(...scr.childNodes); scr.append(zm);
      const zoom = k => {
        at = k; scr.classList.toggle('near', k >= 0); press(btns, k);
        if (k >= 0) zm.style.transformOrigin = marks[k].dataset.z || `${marks[k].style.left} ${marks[k].style.top}`;
        zm.style.transform = k >= 0 ? `scale(${innerWidth < 760 ? 2.6 : 1.8})` : '';
      };
      const btns = items.map((li, i) => {
        const b = document.createElement('button'), n = document.createElement('i'), t = document.createElement('span');
        b.type = 'button'; n.className = 'mk'; n.textContent = i + 1; t.textContent = li.textContent; b.append(n, t); li.replaceChildren(b);
        b.addEventListener('click', () => zoom(at === i ? -1 : i)); return b;
      });
      press(btns, -1); return () => zoom(-1);
    });
    const tabs = figs.map((f, i) => {
      const b = document.createElement('button'), im = f.querySelector('img').cloneNode(), [a, c] = f.querySelector('figcaption').firstChild.textContent.split(': '), t = document.createElement('span'), h = document.createElement('b'), d = document.createElement('span');
      im.alt = ''; h.textContent = a; d.textContent = c; t.append(h, d); b.type = 'button'; b.className = f.classList.contains('bad') ? 'bad' : 'good'; b.append(im, t);
      b.addEventListener('click', () => show(i)); return b;
    });
    const show = k => { figs.forEach((f, i) => { f.hidden = i !== k; }); press(tabs, k); resets.forEach(r => r()); };
    sw.append(...tabs); p.prepend(sw); show(0);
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
