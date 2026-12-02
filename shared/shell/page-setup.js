/* ===== page-setup.js. File, Page setup: pages or pageless, orientation, paper size, page colour and margins, as Google Docs sets them. ===== */
FroalaShell.module('pageSetup', ['runtime', 'core', 'layers', 'pages', 'preset'], ({ runtime, core, layers, pages, preset }) => {
  const { $, $$, esc } = runtime;
  /* One window with two tabs (plans/page-setup-plan.md). It edits a copy of the page state; OK applies it, Cancel and Escape
     leave the page as it was, Set as default keeps it for New, Document in this browser. */
  const psLayer = $('#ps-dialog'), psForm = $('#ps-form'), psPaper = $('#ps-paper'), psSw = $('#ps-swatches'), psErr = $('#ps-error');
  const psTabs = $$('#ps-dialog [role="tab"]'), psMargins = $$('#ps-dialog [data-m]');
  psPaper.innerHTML = Object.keys(pages.PAPER).map(k => `<option value="${k}">${esc(pages.paperName(k))}</option>`).join('');
  /* Each colour is named as the preset names it (preset.paletteNames, Google Docs' names in the Advanced preset). A colour from
     outside the palette, a saved default for one, keeps its hex code. */
  const colorName = c => (preset.paletteNames && preset.paletteNames[c]) || c;
  psSw.innerHTML = preset.palette.map(c => `<button type="button" data-c="${c}" style="--c:${c}" aria-label="${colorName(c)}"></button>`).join('');
  let psDraft = null, psSwFor = null;
  const PS_KEYS = ['on', 'paper', 'land', 'm', 'color', 'bg'];
  const psCopy = from => structuredClone(Object.fromEntries(PS_KEYS.map(k => [k, from[k]])));
  const psTab = on => {
    psDraft.on = on;
    psTabs.forEach((t, i) => { const sel = i === (on ? 0 : 1); t.setAttribute('aria-selected', String(sel)); t.tabIndex = sel ? 0 : -1; });
    $('#ps-pages').hidden = !on; $('#ps-pageless').hidden = on; psSwatches(null);
  };
  const psColors = () => $$('#ps-dialog .ps-color').forEach(b => { const c = psDraft[b.dataset.for]; b.style.setProperty('--c', c); $('.ps-color-name', b).textContent = colorName(c); });
  const psPaint = () => {
    psPaper.value = psDraft.paper;
    $$('#ps-dialog [name="ps-orient"]').forEach(r => { r.checked = r.value === (psDraft.land ? 'landscape' : 'portrait'); });
    psMargins.forEach(i => { i.value = pages.inches(psDraft.m[i.dataset.m]); });
    psColors(); $('#ps-dark-note').hidden = !core.studio.classList.contains('theme-dark');
  };
  /* Margins leave at least an inch of text across and down the paper, as Google Docs refuses margins that meet. */
  const psCheck = () => {
    const d = psDraft, [w, h] = (([a, b]) => (d.land ? [b, a] : [a, b]))(pages.PAPER[d.paper]);
    const bad = psMargins.find(i => !(i.value.trim() !== '' && +i.value >= 0));
    if (bad) return { el: bad, msg: 'Margins are numbers of inches, 0 or more.' };
    psMargins.forEach(i => { d.m[i.dataset.m] = +(+i.value).toFixed(2); });
    if (w - d.m.l - d.m.r < 1) return { el: psMargins[2], msg: `Left and right margins leave less than an inch of text on ${pages.inches(w)} inch wide paper.` };
    if (h - d.m.t - d.m.b < 1) return { el: psMargins[0], msg: `Top and bottom margins leave less than an inch of text on ${pages.inches(h)} inch tall paper.` };
    return null;
  };
  const psShowErr = e => { psErr.hidden = !e; psErr.textContent = e ? e.msg : ''; psMargins.forEach(i => i.setAttribute('aria-invalid', String(!!e && i === e.el))); if (e) e.el.focus(); };
  /* The colours, Google Docs' palette, open under the button that asked for them. */
  const psSwatches = b => {
    psSwFor = b; psSw.hidden = !b; $$('#ps-dialog .ps-color').forEach(x => x.setAttribute('aria-expanded', String(x === b)));
    if (!b) return;
    const c = psDraft[b.dataset.for], r = b.getBoundingClientRect(), box = psForm.getBoundingClientRect();
    /* Below the button when the palette fits on screen and in the Demo's layer, above it otherwise (Pageless, a short window). */
    const h = psSw.offsetHeight, room = Math.min(innerHeight, psLayer.getBoundingClientRect().bottom) - r.bottom - 6;
    const top = room >= h ? r.bottom - box.top + 6 : r.top - box.top - 6 - h;
    psSw.style.cssText = `top:${top.toFixed(0)}px;left:${Math.max(0, Math.min(r.left - box.left, box.width - psSw.offsetWidth)).toFixed(0)}px`;
    $$('button', psSw).forEach(x => x.setAttribute('aria-pressed', String(x.dataset.c === c)));
    ($(`button[data-c="${c}"]`, psSw) || psSw.firstElementChild).focus();
  };
  psSw.addEventListener('click', e => { const x = e.target.closest('[data-c]'); if (!x) return; const b = psSwFor; psDraft[b.dataset.for] = x.dataset.c; psColors(); psSwatches(null); b.focus(); });
  psSw.addEventListener('keydown', e => {
    const all = $$('button', psSw), i = all.indexOf(document.activeElement), step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 10, ArrowUp: -10 }[e.key];
    if (step && i >= 0) { e.preventDefault(); all[Math.min(all.length - 1, Math.max(0, i + step))].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); const b = psSwFor; psSwatches(null); b.focus(); }
  });
  $$('#ps-dialog .ps-color').forEach(b => b.addEventListener('click', () => psSwatches(psSwFor === b ? null : b)));
  psTabs.forEach((t, i) => {
    t.addEventListener('click', () => psTab(i === 0));
    t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); psTab(i !== 0); psTabs[i === 0 ? 1 : 0].focus(); } });
  });
  psPaper.addEventListener('change', () => { psDraft.paper = psPaper.value; });
  $$('#ps-dialog [name="ps-orient"]').forEach(r => r.addEventListener('change', () => { psDraft.land = r.value === 'landscape'; }));
  psMargins.forEach(i => i.addEventListener('input', () => { if (!psErr.hidden) psShowErr(null); }));
  function openPageSetup() {
    psDraft = psCopy(pages.PAGE); psShowErr(null); psPaint(); psTab(pages.PAGE.on);
    layers.openLayer(psLayer, psTabs[pages.PAGE.on ? 0 : 1]);
  }
  psForm.addEventListener('submit', e => {
    e.preventDefault(); const err = psDraft.on ? psCheck() : null; if (err) { psShowErr(err); return; }
    Object.assign(pages.PAGE, psCopy(psDraft)); layers.closeLayer(psLayer); pages.applyPages();
    core.say(pages.PAGE.on ? `Pages, ${pages.paperName(pages.PAGE.paper)}${pages.PAGE.land ? ', landscape' : ''}, margins ${['t', 'b', 'l', 'r'].map(k => pages.inches(pages.PAGE.m[k])).join(', ')} in.` : 'Pageless. Print still uses the paper size and margins from Pages.');
  });
  $('#ps-cancel').addEventListener('click', () => layers.closeLayer(psLayer));
  $('#ps-default').addEventListener('click', () => {
    const err = psDraft.on ? psCheck() : null; if (err) { psShowErr(err); return; }
    try { localStorage.setItem(preset.page.storage, JSON.stringify(psCopy(psDraft))); core.say('Saved as the page setup for new documents in this browser.'); }
    catch (x) { core.say('This browser keeps nothing, so the setup applies to this document only.'); }
  });
  return { openPageSetup };
});
