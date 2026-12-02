/* ===== menu-search.js. Help, Search the menus: every menu item one search away. ===== */
FroalaShell.module('menuSearch', ['runtime', 'core', 'layers', 'keys', 'menus', 'preset'], ({ runtime, core, layers, keys, menus, preset }) => {
  const { $, esc, inView } = runtime;
  /* Search the menus. Every menu item is one search away. */
  const pal = $('#palette'), palIn = $('#pal-q'), palList = $('#pal-list'), palNone = $('#pal-none');
  const FLAT = [];
  /* Items inside an All features submenu count as All features items too. */
  const flatten = (items, path, all) => items.forEach(it => {
    if (typeof it === 'string') return;
    if (it.sub) flatten(it.sub, [...path, it.t], all || it.all); else FLAT.push({ it, path: [...path, it.t], all: all || !!it.all });
  });
  preset.menus.forEach(([label, items]) => flatten(items, [label], false));
  let palAt = 0, palRows = [];
  const paintPalette = () => {
    const q = palIn.value.trim().toLowerCase();
    palRows = FLAT.filter(r => menus.available(r.it, r.all) && r.path.join(' ').toLowerCase().includes(q)).slice(0, 12);
    palAt = Math.min(palAt, Math.max(0, palRows.length - 1));
    palList.innerHTML = palRows.map((r, i) => `<li role="option" id="pal-${i}" aria-selected="${i === palAt}"><b>${esc(r.path[r.path.length - 1])}</b><span>${esc(r.path.slice(0, -1).join(' › '))}</span>${r.it.k ? `<kbd>${keys.kbHtml(r.it.k)}</kbd>` : ''}</li>`).join('');
    /* Nothing found is a status line under the list, which a screen reader hears; the empty list closes. */
    palList.hidden = !palRows.length; palIn.setAttribute('aria-expanded', String(!!palRows.length)); palNone.textContent = palRows.length ? '' : 'No menu item matches';
    if (palRows.length) { palIn.setAttribute('aria-activedescendant', `pal-${palAt}`); inView(palList, $(`#pal-${palAt}`)); } else palIn.removeAttribute('aria-activedescendant');
  };
  /* It drops under the menu bar's start, as Google Docs' search of its menus does; with no menu bar in sight it opens at the top. */
  const placePalette = () => {
    const box = $('.pal-box', pal), anchor = $('#mb-0'), on = !!(anchor && anchor.offsetWidth);
    pal.classList.toggle('drop', on); if (!on) { box.style.left = box.style.top = box.style.width = ''; return; }
    const L = pal.getBoundingClientRect(), r = anchor.getBoundingClientRect(), w = Math.min(380, L.width - 16);
    box.style.width = `${w}px`; box.style.top = `${r.bottom - L.top + 6}px`; box.style.left = `${Math.max(8, Math.min(r.left - L.left, L.width - w - 8))}px`;
  };
  const openPalette = async () => { await core.editor(); menus.closeMenus(); layers.park(); palIn.value = ''; palAt = 0; paintPalette(); layers.openLayer(pal, palIn); placePalette(); };
  palIn.addEventListener('input', () => { palAt = 0; paintPalette(); });
  palIn.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); palAt = (palAt + (e.key === 'ArrowDown' ? 1 : -1) + palRows.length) % Math.max(1, palRows.length); paintPalette(); }
    else if (e.key === 'Enter') { e.preventDefault(); if (palRows[palAt]) menus.runItem(palRows[palAt].it); }
  });
  palList.addEventListener('mousedown', e => { e.preventDefault(); const li = e.target.closest('li[role="option"]'); if (li) menus.runItem(palRows[+li.id.slice(4)].it); });
  palNone.addEventListener('mousedown', e => e.preventDefault()); /* the field keeps the focus */
  addEventListener('keydown', e => { if (e.altKey && e.code === 'Slash' && core.studio.contains(document.activeElement)) { e.preventDefault(); openPalette(); } }, { signal: core.signal });
  return { openPalette, pal, palIn };
});
