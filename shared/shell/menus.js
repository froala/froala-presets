/* ===== menus.js. The menu bar: every menu and item, submenus, the table grid, keyboard and pointer handling. ===== */
FroalaShell.module('menus', ['runtime', 'core', 'layers', 'keys', 'icons', 'menuSearch?', 'popups', 'preset', 'options'], ({ runtime, core, layers, keys, icons, menuSearch, popups, preset, options }) => {
  const { $, $$, esc } = runtime;
  const BLANK = '<span class="mi-ic" aria-hidden="true"></span>';
  const CHECK = '<svg class="ck" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const ARROW = '<svg class="mi-sub" viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 6.5 15 12l-5.5 5.5"/></svg>';
  const menubar = $('#menubar'), tops = [];
  /* Narrow windows hide some top menus, so arrow keys move between the visible ones. */
  const shown = () => tops.filter(t => t.offsetParent);
  const nextTop = (top, d) => { const v = shown(), i = v.indexOf(top); return v[(i + d + v.length) % v.length]; };
  /* Insert, Table opens Google Docs' grid as its submenu: the cells under the pointer, or set with the arrow keys, are the table's
     columns and rows, shown under the grid, and it grows to 20 by 20 as the pointer nears its edge. One control, named with its size. */
  const tableSize = { c: 1, r: 1 };
  const sizeGrid = (g, c, r) => {
    tableSize.c = Math.min(20, Math.max(1, c)); tableSize.r = Math.min(20, Math.max(1, r));
    const cols = Math.min(20, Math.max(10, tableSize.c + 1)), rows = Math.min(20, Math.max(5, tableSize.r + 1)), cells = g.firstElementChild;
    /* The cells are rebuilt only when the grid grows, so the one under a press is still there when the click arrives. */
    if (cells.children.length !== cols * rows || +cells.style.getPropertyValue('--cols') !== cols) { cells.style.setProperty('--cols', cols); cells.innerHTML = '<i></i>'.repeat(cols * rows); }
    [...cells.children].forEach((i, n) => i.classList.toggle('on', n % cols < tableSize.c && Math.floor(n / cols) < tableSize.r));
    g.lastElementChild.textContent = `${tableSize.c} × ${tableSize.r}`;
    g.setAttribute('aria-label', `Table, ${tableSize.c} ${tableSize.c === 1 ? 'column' : 'columns'} by ${tableSize.r} ${tableSize.r === 1 ? 'row' : 'rows'}. Arrow keys change the size.`);
    /* A grid that grows past the foot of the screen scrolls inside its menu; the menu does not move under the pointer. */
    const m = g.closest('.mb-menu'); if (m && !m.hidden && !m.classList.contains('stack')) fit(m, m.getBoundingClientRect().left, m.getBoundingClientRect().top);
  };
  /* 18 pixels a cell: 16 and the 2 pixel gap (.tg-cells, styles/window.css). */
  const pointGrid = (g, e) => { const r = g.firstElementChild.getBoundingClientRect(); sizeGrid(g, Math.ceil((e.clientX - r.left) / 18), Math.ceil((e.clientY - r.top) / 18)); };
  const buildMenu = (items, ownerId) => {
    const menu = document.createElement('div'); menu.className = 'mb-menu'; menu.setAttribute('role', 'menu'); menu.setAttribute('aria-labelledby', ownerId); menu.hidden = true;
    items.forEach((it, n) => {
      if (it === '-' || it === '+') { const s = document.createElement('div'); s.setAttribute('role', 'separator'); if (it === '+') s.className = 'sep-all'; menu.appendChild(s); return; }
      const b = document.createElement('button'); b.type = 'button'; b.tabIndex = -1; b.id = `${ownerId}-${n}`; b.item = it;
      b.setAttribute('role', it.radio ? 'menuitemradio' : it.on ? 'menuitemcheckbox' : 'menuitem');
      if (it.grid) {
        b.className = 'mb-tgrid'; b.innerHTML = '<span class="tg-cells" aria-hidden="true"></span><span class="tg-size" aria-hidden="true"></span>'; sizeGrid(b, 1, 1);
        ['pointermove', 'pointerdown'].forEach(t => b.addEventListener(t, e => pointGrid(b, e)));
        menu.classList.add('mb-tgrid-menu'); menu.appendChild(b); return;
      }
      const icon = it.i || (preset.menuIcons || {})[it.t];
      /* A toggle with an icon keeps the icon and shows its tick on the right, one without shows the tick in the icon's place. Never both. */
      const lead = it.f ? `<span class="mi-flag" aria-hidden="true">${it.f}</span>` : icon ? icons.ICON(icon) : it.on ? CHECK : BLANK;
      const tail = it.sub ? ARROW : it.k ? `<kbd>${keys.kbHtml(it.k)}</kbd>` : it.on && icon ? CHECK : '';
      /* A toggle's tick goes before the Extension badge, so the badges line up at the row's end (Insert, Page numbers). */
      const tick = it.x && tail === CHECK;
      b.innerHTML = `${lead}<span class="mi-t">${esc(it.t)}${it.d ? `<small>${esc(it.d)}</small>` : ''}</span>${tick ? CHECK : ''}${it.x ? '<em class="mi-x">Extension</em>' : ''}${tick ? '' : tail}`;
      if (!it.sub) { menu.appendChild(b); return; }
      b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
      const wrap = document.createElement('div'); wrap.className = 'mi-wrap'; wrap.append(b, buildMenu(it.sub, b.id)); menu.appendChild(wrap);
    });
    /* A submenu belongs to its item, so it closes when a long menu scrolls the item away. */
    menu.addEventListener('scroll', () => { if ($('.mi-wrap > .mb-menu:not([hidden]):not(.stack)', menu)) closeSubs(menu); }, { passive: true });
    return menu;
  };
  preset.menus.forEach(([label, items], m) => {
    const wrap = document.createElement('div'); wrap.className = 'mb';
    const top = document.createElement('button'); top.type = 'button'; top.className = 'mb-top'; top.id = `mb-${m}`; top.textContent = label; top.tabIndex = m ? -1 : 0;
    top.setAttribute('role', 'menuitem'); top.setAttribute('aria-haspopup', 'menu'); top.setAttribute('aria-expanded', 'false');
    wrap.append(top, buildMenu(items, top.id)); menubar.appendChild(wrap); tops.push(top);
  });
  const itemsOf = (menu, all) => [...menu.children].map(c => (c.classList.contains('mi-wrap') ? c.firstElementChild : c)).filter(b => b.item && (all || !b.hidden));
  /* An item marked all shows only while the window shows its extras (the show-all class), as the toolbar's extra groups do. */
  /* An item with c runs that Froala command, and hides where the command is not loaded. RELEASE CHECK: the c names are Froala's
     command names, looked up in the COMMANDS of the FroalaEditor in use (core.FE), so one renamed in an update hides its item. */
  const available = (it, all = it.all) => (!all || core.studio.classList.contains('show-all')) && (!it.c || !!(core.FE && core.FE.COMMANDS[it.c]));
  let openTop = null;
  /* Items follow the editor when a menu opens: All features items and commands that are not loaded hide, checks and disabled states update. */
  const syncItems = menu => {
    const ed = core.heroEditor, collapsed = !ed || ed.selection.isCollapsed();
    itemsOf(menu, true).forEach(b => {
      const it = b.item; b.hidden = !available(it);
      if (it.sel) b.setAttribute('aria-disabled', String(collapsed));
      if (it.on) b.setAttribute('aria-checked', String(!!(ed && it.on(ed))));
      if (it.label && ed) b.querySelector('.mi-t').firstChild.textContent = it.label(ed);
    });
  };
  const closeSubs = menu => $$('.mi-wrap > .mb-menu', menu).forEach(s => { s.hidden = true; s.previousElementSibling.setAttribute('aria-expanded', 'false'); });
  /* Where menus sit, as Google Docs places them in a short window. They are fixed to the screen (styles/window.css), so the
     window's frame cuts none off and a long one can scroll inside itself while its submenus still show beside it. A menu
     opens under its name and ends at the foot of the screen, scrolling when it is longer. A submenu opens beside its item, to
     the right or, where the window ends, to the left; it moves up as far as it must to fit the screen, never above the site's
     bar, and scrolls when the screen is shorter than it. On a phone, where neither side has room, it opens under its item. */
  const EDGE = 8;
  const ceiling = () => { const h = !core.studio.classList.contains('is-full') && options.stickyUnder; return Math.max(EDGE, h ? h.getBoundingClientRect().bottom + EDGE : 0); };
  function fit(menu, x, y, lift = false) {
    menu.style.maxHeight = ''; menu.style.left = `${Math.round(x)}px`; menu.style.top = `${Math.round(y)}px`;
    const h = menu.scrollHeight, foot = innerHeight - EDGE;
    if (lift && y + h > foot) { y = Math.max(ceiling(), foot - h); menu.style.top = `${Math.round(y)}px`; }
    if (y + h > foot) menu.style.maxHeight = `${Math.max(96, Math.round(foot - y))}px`;
  }
  const bounds = () => { const box = core.studio.getBoundingClientRect(); return { box, left: Math.max(box.left, 0) + EDGE, right: Math.min(box.right, innerWidth) - EDGE }; };
  const placeMenu = menu => {
    const t = menu.previousElementSibling.getBoundingClientRect(), { box, left, right } = bounds();
    menu.style.width = box.width <= 600 ? `${Math.round(right - left)}px` : '';
    fit(menu, Math.max(left, Math.min(t.left, right - menu.offsetWidth)), t.bottom + (box.width <= 600 ? 2 : 4));
  };
  const placeSub = (sub, reveal) => {
    const r = sub.previousElementSibling.getBoundingClientRect(), { left, right } = bounds();
    sub.classList.remove('stack'); sub.style.maxHeight = ''; sub.style.left = '0px'; sub.style.top = '0px';
    const w = sub.offsetWidth, x = r.right - 4 + w <= right ? r.right - 4 : r.left + 4 - w >= left ? r.left + 4 - w : null;
    if (x === null) {
      /* Opened inside the menu, it makes the menu longer: the menu fits the screen again, and after a tap or a key, not under a
         passing pointer, scrolls to show what opened, so nothing moves under a finger on its way down. */
      sub.classList.add('stack'); sub.style.left = sub.style.top = '';
      const host = sub.parentElement.closest('.mb-menu:not(.stack)'), hr = host.getBoundingClientRect(); fit(host, hr.left, hr.top);
      const sr = sub.getBoundingClientRect(), h = host.getBoundingClientRect(); if (reveal && sr.bottom > h.bottom - EDGE) host.scrollTop += Math.min(sr.bottom - h.bottom + EDGE, sr.top - h.top - 48);
      return;
    }
    fit(sub, x, r.top - 6, true);
  };
  const openSub = (b, focus, reveal = focus) => {
    const sub = b.nextElementSibling; closeSubs(b.closest('.mb-menu')); syncItems(sub);
    const grid = sub.querySelector(':scope > .mb-tgrid'); if (grid) sizeGrid(grid, 1, 1);
    sub.hidden = false; b.setAttribute('aria-expanded', 'true'); placeSub(sub, reveal);
    if (focus) itemsOf(sub)[0].focus();
  };
  /* Open menus keep to their names as the page scrolls or the window changes size. */
  const followMenus = () => { if (!openTop) return; const menu = openTop.nextElementSibling; placeMenu(menu); $$('.mi-wrap > .mb-menu:not([hidden])', menu).forEach(placeSub); };
  addEventListener('scroll', e => { if (e.target === document) followMenus(); }, { capture: true, passive: true, signal: core.signal });
  addEventListener('resize', followMenus, { signal: core.signal });
  const closeSub = sub => { const owner = sub.previousElementSibling; sub.hidden = true; owner.setAttribute('aria-expanded', 'false'); owner.focus(); };
  const closeMenus = (focusTop = false) => {
    if (!openTop) return;
    const t = openTop, menu = t.nextElementSibling; closeSubs(menu); menu.hidden = true; t.setAttribute('aria-expanded', 'false'); openTop = null;
    document.documentElement.classList.remove('menu-open');
    if (focusTop) t.focus();
  };
  /* Escape closes an open menu wherever focus is, in the toolbar or the text too. */
  addEventListener('keydown', e => { if (e.key === 'Escape' && openTop && !menubar.contains(document.activeElement)) closeMenus(); }, { capture: true, signal: core.signal });
  const openMenu = (top, focusFirst = false) => {
    if (openTop && openTop !== top) closeMenus();
    /* Froala's popups, such as its bubble over a selection (AI edit, comment), sit above the window, so they close, and one
       that opens while the menu is open stays hidden until it closes (menu-open, window.css). */
    if (core.heroEditor) core.heroEditor.popups.hideAll();
    document.documentElement.classList.add('menu-open');
    const menu = top.nextElementSibling; syncItems(menu); menu.hidden = false; top.setAttribute('aria-expanded', 'true'); openTop = top; placeMenu(menu);
    tops.forEach(t => { t.tabIndex = t === top ? 0 : -1; });
    if (focusFirst) itemsOf(menu)[0].focus();
  };
  /* Runs a menu item. Froala's own commands keep the page where it was (keepPage, editor.js); an item that runs our code, such as
     a template or a building block, keeps it too, so inserting at the caret never scrolls the whole page past the window. A move
     made on purpose, bringing the caret into view, stays (showCaret, popups.js). */
  const runItem = async it => {
    closeMenus(); if (menuSearch) layers.closeLayer(menuSearch.pal);
    const ed = await core.editor(); layers.unpark(ed);
    if (it.run) { core.pageAt = scrollY; await it.run(ed, it.grid ? { ...tableSize } : undefined); core.keepPage(); } else { ed.commands.exec(it.c); popups.placePopup(ed, it.c); }
  };
  /* Mouse users keep their selection because nothing in the menus takes focus on press.
     Keyboard users arriving from the text park it on the way in. */
  menubar.addEventListener('mousedown', e => { if (e.target.closest('button')) e.preventDefault(); });
  menubar.addEventListener('focusin', e => { if (core.heroEditor && core.heroEditor.el.contains(e.relatedTarget)) layers.park(); });
  menubar.addEventListener('focusout', e => { const to = e.relatedTarget; if (!menubar.contains(to) && !(menuSearch && to === menuSearch.palIn) && !(core.heroEditor && core.heroEditor.el.contains(to))) { closeMenus(); layers.drop(); } });
  menubar.addEventListener('click', e => {
    const b = e.target.closest('.mb-menu [role^="menuitem"]');
    if (!b || b.getAttribute('aria-disabled') === 'true') return;
    if (b.item.sub) openSub(b, false, true); else runItem(b.item);
  });
  menubar.addEventListener('pointerover', e => {
    const b = e.target.closest('.mb-menu [role^="menuitem"]'); if (!b) return;
    if (b.item.sub) openSub(b, false); else closeSubs(b.closest('.mb-menu'));
  });
  menubar.addEventListener('keydown', e => {
    const b = e.target.closest('.mb-menu [role^="menuitem"]'); if (!b) return;
    const menu = b.closest('.mb-menu'), list = itemsOf(menu), at = list.indexOf(b), inSub = !!menu.closest('.mi-wrap');
    const go = n => list[(n + list.length) % list.length].focus();
    const step = b.item.grid && { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key];
    /* The grid takes the arrows to size the table; Up from one row and Left from one column leave it for the items around it. */
    if (step && !(e.key === 'ArrowLeft' && tableSize.c === 1) && !(e.key === 'ArrowUp' && tableSize.r === 1)) { sizeGrid(b, tableSize.c + step[0], tableSize.r + step[1]); e.preventDefault(); return; }
    if (e.key === 'ArrowDown') go(at + 1);
    else if (e.key === 'ArrowUp') go(at - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(list.length - 1);
    else if (e.key === 'ArrowRight') { if (b.item.sub) openSub(b, true); else openMenu(nextTop(openTop, 1), true); }
    else if (e.key === 'ArrowLeft') { if (inSub) closeSub(menu); else openMenu(nextTop(openTop, -1), true); }
    else if (e.key === 'Enter' || e.key === ' ') { if (b.getAttribute('aria-disabled') !== 'true') { if (b.item.sub) openSub(b, true); else runItem(b.item); } }
    else if (e.key === 'Escape') { if (inSub) closeSub(menu); else closeMenus(true); }
    else return;
    e.preventDefault();
  });
  tops.forEach(top => {
    top.addEventListener('click', () => (openTop === top ? closeMenus() : openMenu(top)));
    top.addEventListener('pointerenter', () => { if (openTop && openTop !== top) openMenu(top); });
    top.addEventListener('keydown', e => {
      const go = d => { const n = nextTop(top, d); n.tabIndex = 0; top.tabIndex = -1; n.focus(); if (openTop) openMenu(n); };
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') openMenu(top, true);
      else if (e.key === 'Escape') closeMenus(true);
      else return;
      e.preventDefault();
    });
  });
  document.addEventListener('pointerdown', e => { if (openTop && !menubar.contains(e.target)) closeMenus(); }, { signal: core.signal });
  /* A menu opened with the mouse leaves focus in the text, so Escape is caught at the page too. */
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && openTop && !menubar.contains(e.target)) closeMenus(); }, { signal: core.signal });
  core.track(() => document.documentElement.classList.remove('menu-open'));
  core.hook('calm', () => closeMenus());
  /* Opens a top menu by its name and returns the menu (the Demo's guided tour). */
  core.expose({ openMenu: label => { const t = tops.find(x => x.textContent === label); if (!t) return null; openMenu(t); return t.nextElementSibling; } });
  return { closeMenus, available, runItem, openMenu };
});
