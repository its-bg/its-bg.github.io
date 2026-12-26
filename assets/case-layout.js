// Shared case study layout: builds the contents list from each section's data-toc and tracks reading progress.
(() => {
  // one list for every case study: add or reorder them here
  const cases = [
    ['case-prezent-ai-builder.html', 'Prezent AI builder'],
    ['case-formatting-preferences.html', 'Formatting preferences'],
    ['case-mic-inactivity.html', 'Microphone inactivity'],
    ['case-nikshay-dashboard.html', 'Nikshay dashboard'],
    ['case-spectra-modular-ui.html', 'Spectra modular UI'],
  ];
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
    list('', 'Contents', [['#top', (cases.find(([f]) => f.replace(/\.html$/, '') === here) || [])[1] || 'Overview', '↑'], ...secs.map((s, i) => ['#' + s.id, s.dataset.toc, pad(i)])]),
    list('more', 'Case studies', cases.map(([f, t], i) => [f, t, pad(i + 1), f.replace(/\.html$/, '') === here])),
  );
  const bar = document.createElement('button');
  bar.type = 'button'; bar.className = 'cs-bar';
  bar.setAttribute('aria-expanded', 'false'); bar.setAttribute('aria-controls', stick.id);
  bar.innerHTML = '<i></i><span></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  side.append(bar, stick);

  const open = v => { side.classList.toggle('open', v); bar.setAttribute('aria-expanded', v); };
  bar.addEventListener('click', () => open(!side.classList.contains('open')));
  // land each section just below the sticky bars, whatever their height
  stick.addEventListener('click', e => {
    const a = e.target.closest('a');
    if (!a) return;
    open(false);
    const href = a.getAttribute('href');
    if (href[0] !== '#' || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    const t = document.querySelector(href), bars = nav.offsetHeight + (bar.offsetHeight || 0);
    const y = href === '#top' ? 0 : t.getBoundingClientRect().top + scrollY - bars - 32;
    history.replaceState(null, '', href === '#top' ? location.pathname : href);
    if (window.siteLenis) window.siteLenis.scrollTo(y, { duration: 1.2 });
    else scrollTo({ top: y, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  }, true);
  document.addEventListener('click', e => { if (!side.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && side.classList.contains('open')) { open(false); bar.focus(); } });

  const links = [...stick.querySelectorAll('.cs-toc:first-child a')].slice(1), nav = document.querySelector('body > nav');
  let now = -1, queued = false;
  const paint = () => {
    queued = false;
    const line = innerHeight * .35, tops = secs.map(s => s.getBoundingClientRect());
    let k = 0;
    tops.forEach((r, i) => { if (r.top <= line) k = i; });
    const end = k + 1 < secs.length ? tops[k + 1].top : tops[k].bottom;
    links[k].style.setProperty('--p', Math.min(1, Math.max(.04, (line - tops[k].top) / (end - tops[k].top))).toFixed(3));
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
