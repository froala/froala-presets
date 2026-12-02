/* ===== outline.js. The outline from the headings, and the table of contents. ===== */
FroalaShell.module('outline', ['runtime', 'core'], ({ runtime, core }) => {
  const { $, $$, esc, smooth } = runtime;
  /* Outline. Headings come from the document, and the current one is marked as the text scrolls. */
  const wrapper = () => (core.heroEditor && core.heroEditor.$wp ? core.heroEditor.$wp[0] : null);
  const heads = () => (core.heroEditor ? [...core.heroEditor.el.querySelectorAll('h1, h2, h3, h4')].filter(h => h.textContent.trim()) : []);
  /* Headings indent by level, as in an online document. */
  const paintOutline = () => {
    const hs = heads(); $('#side-count').textContent = hs.length ? String(hs.length) : '';
    if (core.studio.classList.contains('no-side')) return;
    const lv = hs.map(h => +h.tagName[1]), top = Math.min(4, ...lv);
    $('#outline').innerHTML = hs.map((h, i) => `<li class="ol-i" style="--d:${lv[i] - top}"><a href="#" class="lv-h${lv[i]}" data-h="${i}">${esc(h.textContent.trim())}</a></li>`).join('')
      || '<li class="ol-empty">No headings yet. Use Heading 1 to 4 and they appear here, indented by level.</li>';
    markOutline();
  };
  const markOutline = () => {
    const w = wrapper(), links = $$('#outline a[data-h]'); if (!w || !links.length) return;
    const top = w.getBoundingClientRect().top + 40; let cur = 0;
    heads().forEach((h, i) => { if (h.getBoundingClientRect().top <= top) cur = i; });
    links.forEach((a, i) => { a.classList.toggle('on', i === cur); if (i === cur) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  };
  let scrollBound = null;
  const bindScroll = () => { const w = wrapper(); if (!w || scrollBound === w) return; scrollBound = w; w.addEventListener('scroll', () => requestAnimationFrame(markOutline), { passive: true }); };
  const toView = el => { const w = wrapper(); if (w && el) w.scrollTo({ top: w.scrollTop + el.getBoundingClientRect().top - w.getBoundingClientRect().top - 80, behavior: smooth() }); };
  $('#outline').addEventListener('click', e => {
    const a = e.target.closest('a[data-h]'); if (!a) return; e.preventDefault(); toView(heads()[+a.dataset.h]);
  });
  /* At the caret, as Google Docs inserts it; with no caret in the text, under the title. A second one brings the first up to date. */
  const insertToc = async () => {
    const ed = await core.editor(), had = !!ed.el.querySelector('.frx-toc'), here = ed.selection.inEditor() && !!getSelection().rangeCount;
    if (!here) { const h1 = ed.el.querySelector('h1'), next = h1 && h1.nextElementSibling; ed.el.focus({ preventScroll: true }); if (next) { ed.selection.setBefore(next); ed.selection.restore(); } }
    ed.commands.exec('insertToc'); core.say(had ? 'The table of contents is up to date.' : `A linked table of contents now sits ${here ? 'at the caret' : 'under the title'}.`);
  };
  /* Left panel, the outline. Closed it is a pill on the canvas with the count of headings, open a panel in the canvas's colour with
     a back arrow, as Google Docs' tabs and outlines. Each state carries its own button. */
  const setSide = open => {
    core.studio.classList.toggle('no-side', !open);
    ['#side-open', '#side-close'].forEach(s => $(s).setAttribute('aria-expanded', String(open)));
    if (open) paintOutline();
  };
  $('#side-close').addEventListener('click', () => { setSide(false); $('#side-open').focus(); });
  $('#side-open').addEventListener('click', () => { setSide(true); $('#side-close').focus(); });
  setSide(false);
  core.hook('counted', paintOutline);
  core.hook('initialized', bindScroll);
  core.expose({ view: toView });
  return { setSide, insertToc, toView };
});
