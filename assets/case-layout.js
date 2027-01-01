// Shared case study layout: builds the contents list from each section's data-toc and highlights the one being read.
(() => {
  // one list for every case study: add or reorder them here
  const cases = [
    ['case-prezent-astrid-ai.html', 'Prezent Astrid AI'],
    ['case-formatting-preferences.html', 'Formatting preferences'],
    ['case-mic-inactivity.html', 'Microphone inactivity'],
    ['case-nikshay-dashboard.html', 'Nikshay dashboard'],
    ['case-spectra-modular-ui.html', 'Spectra modular UI'],
  ];
  // archived: not listed anywhere on the site, but the page still opens from its own address
  const archived = [['case-prezent-ai-builder.html', 'Prezent AI builder']];
  const side = document.querySelector('.cs-side'), secs = [...document.querySelectorAll('.cs-main > [data-toc]')];
  if (!side || !secs.length) return;
  const here = location.pathname.split('/').pop().replace(/\.html$/, '');
  const pad = n => String(n).padStart(2, '0');
  const list = (cls, label, items) => {
    const box = document.createElement('div'), hd = document.createElement('span');
    box.className = 'cs-toc ' + cls; box.setAttribute('role', 'navigation'); box.setAttribute('aria-label', label);
    hd.className = 'hd'; hd.textContent = label; box.append(hd);
    items.forEach(([href, text, n, current]) => {
      const a = document.createElement('a'), i = document.createElement('i'), s = document.createElement('span');
      a.href = href; i.textContent = n; s.textContent = text; a.append(i, s);
      if (current) a.setAttribute('aria-current', 'page');
      box.append(a);
    });
    return box;
  };

  const stick = document.createElement('div');
  stick.className = 'cs-stick'; stick.id = 'cs-contents';
  stick.append(
    list('', 'Contents', [['#top', ([...cases, ...archived].find(([f]) => f.replace(/\.html$/, '') === here) || [])[1] || 'Overview', '↑'], ...secs.map((s, i) => ['#' + s.id, s.dataset.toc, pad(i)])]),
    list('more', 'Case studies', cases.map(([f, t], i) => [f, t, pad(i + 1), f.replace(/\.html$/, '') === here])),
  );
  // fold the list to a slim rail of numbers, so the case study gets the width (desktop only; remembered across case studies)
  const body = side.parentElement, toc = stick.firstElementChild, fold = document.createElement('button');
  fold.type = 'button'; fold.className = 'cs-fold'; fold.setAttribute('aria-controls', stick.id);
  fold.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M9.5 4.5v15"/><path class="ar" d="m16 9.5-2.5 2.5 2.5 2.5"/></svg>';
  toc.prepend(fold);
  const setFold = v => {
    body.classList.toggle('folded', v);
    const t = v ? 'Expand contents' : 'Collapse contents';
    fold.setAttribute('aria-expanded', !v); fold.setAttribute('aria-label', t); fold.title = t;
    toc.querySelectorAll(':scope > a').forEach(a => v ? a.title = a.lastElementChild.textContent : a.removeAttribute('title'));
  };
  let folded = false;
  try { folded = localStorage.getItem('cs-contents') === 'folded'; } catch (e) {}
  setFold(folded);
  fold.addEventListener('click', () => {
    folded = !folded;
    try { localStorage.setItem('cs-contents', folded ? 'folded' : 'open'); } catch (e) {}
    const change = () => {
      // keep whatever is being read in the same place while the page reflows
      const mark = [...document.querySelectorAll('.cs-main > section > *, .cs-main > section > .pz-feat > *')].filter(el => el.getBoundingClientRect().bottom > innerHeight * .3)[0];
      const was = mark && mark.getBoundingClientRect(), part = was && was.height ? Math.max(0, innerHeight * .3 - was.top) / was.height : 0;
      setFold(folded);
      if (mark && side.getBoundingClientRect().top < 0) {
        const r = mark.getBoundingClientRect(), y = scrollY + (r.top + r.height * part) - (was.top + was.height * part);
        if (window.siteLenis) { window.siteLenis.resize(); window.siteLenis.scrollTo(y, { immediate: true, force: true }); } else scrollTo({ top: y, behavior: 'instant' });
      }
      dispatchEvent(new Event('resize'));
    };
    if (document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.startViewTransition(change); else change();
  });
  const links = [...stick.querySelectorAll('.cs-toc:first-child > a')].slice(1);
  // steps inside a section: headings with data-toc-sub are indented under it while it is the current one (an empty value ends the previous step)
  const steps = secs.map((s, i) => {
    const marks = [...s.querySelectorAll('[data-toc-sub]')].map(el => ({ el, text: el.dataset.tocSub }));
    if (!marks.length) return marks;
    const box = document.createElement('div'), inner = document.createElement('div');
    box.className = 'sub'; box.append(inner); box.setAttribute('role', 'group'); box.setAttribute('aria-label', s.dataset.toc);
    marks.filter(m => m.text).forEach(m => { m.a = document.createElement('a'); m.a.href = '#' + m.el.id; m.a.textContent = m.text; inner.append(m.a); });
    links[i].after(box);
    return marks;
  });
  const bar = document.createElement('button');
  bar.type = 'button'; bar.className = 'cs-bar';
  bar.setAttribute('aria-expanded', 'false'); bar.setAttribute('aria-controls', stick.id);
  bar.innerHTML = '<i></i><span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  side.append(bar, stick);

  const open = v => { side.classList.toggle('open', v); bar.setAttribute('aria-expanded', v); };
  bar.addEventListener('click', () => open(!side.classList.contains('open')));
  // land each section's heading just below the sticky bars, whatever their height
  stick.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    open(false);
    const href = a.getAttribute('href');
    if (href[0] !== '#' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const t = document.querySelector(href), bars = nav.offsetHeight + (bar.offsetHeight || 0);
    const y = href === '#top' ? 0 : (t.matches('[data-toc]') ? t.firstElementChild : t).getBoundingClientRect().top + scrollY - bars - 40;
    history.replaceState(null, '', href === '#top' ? location.pathname : href);
    if (window.siteLenis) window.siteLenis.scrollTo(y, { duration: 1.2 });
    else scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, true);
  document.addEventListener('click', e => { if (!side.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open')) { open(false); bar.focus(); } });

  const nav = document.querySelector('body > nav');
  let now = -1, step = null, queued = false;
  const paint = () => {
    queued = false;
    const line = innerHeight * .35, tops = secs.map(s => s.getBoundingClientRect());
    let k = 0;
    tops.forEach((r, i) => { if (r.top <= line) k = i; });
    const at = steps[k].filter(m => m.el.getBoundingClientRect().top <= line).pop(), a = (at && at.a) || null;
    if (a !== step) { if (step) step.removeAttribute('aria-current'); if (a) a.setAttribute('aria-current', 'true'); step = a; }
    if (k === now) return;
    now = k;
    links.forEach((a, i) => i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    bar.children[0].textContent = pad(k); bar.children[1].textContent = secs[k].dataset.toc;
  };
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(paint); } };
  const measure = () => { if (nav) document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px'); queue(); };
  addEventListener('scroll', queue, { passive: true });
  addEventListener('resize', measure);
  measure();
})();
