/* ===== templates.js. The template picker and building blocks, inserted at the caret: preset.templates, each { name, desc, icon,
   html } with its icon in preset.icons as tpl-<icon>, and preset.blocks, HTML by key. ===== */
FroalaShell.module('templates', ['runtime', 'core', 'layers', 'icons', 'menus?', 'preset'], ({ runtime, core, layers, icons, menus, preset }) => {
  const { $, $$, esc, inView } = runtime;
  const tpl = $('#templates'), tplIn = $('#tpl-q'), tplList = $('#tpl-list'), tplNone = $('#tpl-none');
  let tplAt = 0, tplRows = [];
  const paintTemplates = () => {
    const words = tplIn.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    tplRows = preset.templates.filter(x => words.every(w => `${x.name} ${x.desc}`.toLowerCase().includes(w)));
    tplAt = Math.min(tplAt, Math.max(0, tplRows.length - 1));
    tplList.innerHTML = tplRows.map((x, i) => `<li role="option" id="tpl-${i}" aria-selected="${i === tplAt}"><svg class="tpl-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons.I[`tpl-${x.icon}`]}"/></svg><b>${esc(x.name)}</b><span>${esc(x.desc)}</span></li>`).join('');
    /* Nothing found is a status line under the list, as in the menu search (menu-search.js). */
    tplList.hidden = !tplRows.length; tplIn.setAttribute('aria-expanded', String(!!tplRows.length)); tplNone.textContent = tplRows.length ? '' : 'No template matches';
    if (tplRows.length) { tplIn.setAttribute('aria-activedescendant', `tpl-${tplAt}`); inView(tplList, $(`#tpl-${tplAt}`)); } else tplIn.removeAttribute('aria-activedescendant');
  };
  /* A dropdown, as in CKEditor: it hangs under the toolbar button, or under Insert when the menu opened it, and sits inside
     the window. With neither on screen it opens at the top of the page. */
  const tplButton = () => $('#studio-toolbar [data-cmd="insertTemplate"]');
  const placeTemplates = from => {
    const box = $('.tpl-box', tpl), anchor = [from, tplButton()].find(a => a && a.offsetWidth);
    tpl.classList.toggle('drop', !!anchor);
    if (!anchor) { box.style.left = box.style.top = ''; return; }
    const L = tpl.getBoundingClientRect(), r = anchor.getBoundingClientRect(), w = Math.min(400, L.width - 16);
    box.style.width = `${w}px`; box.style.top = `${r.bottom - L.top + 6}px`;
    box.style.left = `${Math.max(8, Math.min(r.left - L.left, L.width - w - 8))}px`;
  };
  const openTemplates = async from => {
    await core.editor(); if (menus) menus.closeMenus(); layers.park(); tplIn.value = ''; tplAt = 0; paintTemplates(); layers.openLayer(tpl, tplIn); placeTemplates(from);
    const b = tplButton(); if (b) { b.classList.add('tb-open'); b.setAttribute('aria-expanded', 'true'); }
  };
  new MutationObserver(() => { const b = tplButton(); if (tpl.hidden && b) { b.classList.remove('tb-open'); b.setAttribute('aria-expanded', 'false'); } }).observe(tpl, { attributes: true, attributeFilter: ['hidden'] });
  const useTemplate = async x => {
    const ed = await core.editor(); layers.closeLayer(tpl);
    ed.undo.saveStep(); ed.html.insert(x.html, true); ed.undo.saveStep(); ed.events.trigger('contentChanged');
    core.say(`${x.name} inserted. Its fields fill in from Tools, Variables.`);
  };
  tplIn.addEventListener('input', () => { tplAt = 0; paintTemplates(); });
  tplIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); tplAt = (tplAt + (e.key === 'ArrowDown' ? 1 : -1) + tplRows.length) % Math.max(1, tplRows.length); paintTemplates(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (tplRows[tplAt]) useTemplate(tplRows[tplAt]); }
  });
  tplList.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('li[role="option"]'); if (li) useTemplate(tplRows[+li.id.slice(4)]); });
  tplNone.addEventListener('mousedown', e => e.preventDefault()); /* the field keeps the focus */
  /* The pointer moves the highlight, so the mouse and the arrow keys share one current row. */
  tplList.addEventListener('mousemove', e => {
    const li = e.target.closest('li[role="option"]'); if (!li || li.getAttribute('aria-selected') === 'true') return;
    $$('li[aria-selected="true"]', tplList).forEach(x => x.setAttribute('aria-selected', 'false'));
    li.setAttribute('aria-selected', 'true'); tplAt = +li.id.slice(4); tplIn.setAttribute('aria-activedescendant', li.id);
  });

  const insertBlock = (ed, key) => { ed.undo.saveStep(); ed.html.insert(preset.blocks[key], true); ed.undo.saveStep(); ed.events.trigger('contentChanged'); };
  core.froalaOptions(() => ({ templateOpen: () => openTemplates() }));
  return { openTemplates, insertBlock, useTemplate };
});
