/* ===== variables.js. The Variables panel, as Google Docs keeps its variables in a sidebar (plans/variables-plan.md): New
     variable, then a card per variable with its name, its value, how often the text uses it and Insert. Insert, Variable asks
     for a name first, puts the chip at the caret and opens the panel. The variables and their chips are the mergeFields
     extension's; the panel is the window's, in the right rail beside the AI chat and Comments, one open at a time. ===== */
FroalaShell.module('variables', ['runtime', 'core', 'layers'], ({ runtime, core, layers }) => {
  const { $, $$, esc, escAttr } = runtime;
  const VARS = $('#vars'), VLIST = $('.vr-list', VARS);
  const usesText = n => (n === 0 ? 'Not used yet' : n === 1 ? 'Used once' : n === 2 ? 'Used twice' : `Used ${n} times`);
  const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/></svg>';
  const BIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5"/></svg>';
  /* Where the caret was in the text when the panel or Create variable took the focus, for Insert. A copy of the range, not
     Froala's selection.save(), which writes marker elements into the text and leaves them there if nothing restores them. */
  let varsCaret = null;
  const keepCaret = ed => { const s = getSelection(); if (s.rangeCount && ed.el.contains(s.anchorNode)) varsCaret = s.getRangeAt(0).cloneRange(); };
  const backToCaret = ed => {
    ed.events.focus();
    if (varsCaret && ed.el.contains(varsCaret.startContainer)) { const s = getSelection(); s.removeAllRanges(); s.addRange(varsCaret); }
    else { ed.selection.setAtEnd(ed.el); ed.selection.restore(); }
    varsCaret = null;
  };
  const cardHTML = ([k, n]) => `<div class="vr-card" role="listitem" data-k="${escAttr(k)}">
    <div class="vr-top"><b class="vr-name">${esc(n)}</b><button type="button" class="vr-btn vr-edit" title="Edit name" aria-label="Edit the name of ${escAttr(n)}">${PENCIL}</button><button type="button" class="vr-btn vr-del" title="Delete" aria-label="Delete ${escAttr(n)}">${BIN}</button></div>
    <input class="vr-value" type="text" placeholder="No value" aria-label="Value of ${escAttr(n)}" maxlength="120" spellcheck="false">
    <div class="vr-foot"><span class="vr-uses"></span><button type="button" class="vr-insert">Insert</button></div>
  </div>`;
  /* Cards follow the variables in place, so a value being typed keeps its field and the focus. */
  const paintVars = () => {
    const ed = core.heroEditor; if (VARS.hidden || !ed || !ed.mergeFields) return;
    const rows = ed.mergeFields.list(), keys = rows.map(([k]) => k);
    $$('.vr-card', VLIST).forEach(c => { if (!keys.includes(c.dataset.k)) c.remove(); });
    $$('.vr-gone', VLIST).forEach(g => { if (keys.includes(g.dataset.k)) g.remove(); });
    rows.forEach(([k, n, v], i) => {
      let c = $(`.vr-card[data-k="${window.CSS.escape(k)}"]`, VLIST);
      if (!c) { const t = document.createElement('template'); t.innerHTML = cardHTML([k, n]); c = t.content.firstElementChild; }
      const cards = $$('.vr-card', VLIST); if (cards[i] !== c) VLIST.insertBefore(c, cards[i] || null);
      const name = $('.vr-name', c); if (name && name.textContent !== n) { name.textContent = n; $('.vr-edit', c).setAttribute('aria-label', `Edit the name of ${n}`); $('.vr-del', c).setAttribute('aria-label', `Delete ${n}`); $('.vr-value', c).setAttribute('aria-label', `Value of ${n}`); }
      const val = $('.vr-value', c); if (document.activeElement !== val && val.value !== v) val.value = v;
      $('.vr-uses', c).textContent = usesText(ed.mergeFields.uses(k));
    });
    $('.vr-none', VARS).hidden = rows.length > 0;
  };
  const cardOf = k => $(`.vr-card[data-k="${window.CSS.escape(k)}"]`, VLIST);
  const lightCard = k => { const c = k && cardOf(k); if (!c) return; $$('.vr-card.on', VLIST).forEach(x => x.classList.remove('on')); c.classList.add('on'); c.scrollIntoView({ block: 'nearest' }); };
  /* One side panel at a time: opening Variables closes Comments and folds the AI chat to the rail. RELEASE CHECK: the open chat's
     .fr-ai-chat-panel-visible and .fr-ai-chat-panel__collapse-btn, and collaborative.getPanelState's 'expanded'. */
  const openVariables = (key = null, focus = false) => {
    const ed = core.heroEditor; if (!ed) return;
    const box = ed.$box[0];
    try { if (ed.collaborative && ed.collaborative.getPanelState() === 'expanded') ed.collaborative.setPanelState('hidden'); } catch (e) { /* no panel yet */ }
    const fold = box.querySelector('.fr-ai-chat-panel:not(.fr-ai-chat-panel--collapsed).fr-ai-chat-panel-visible .fr-ai-chat-panel__collapse-btn'); if (fold) fold.click();
    placeVars(ed); VARS.hidden = false; box.classList.add('vars-open'); paintVars(); railVars(); lightCard(key);
    if (focus) ($(`.vr-card[data-k="${window.CSS.escape(key || '')}"] .vr-value`, VLIST) || $('.vr-new', VARS)).focus();
  };
  const closeVariables = (back = false) => {
    if (VARS.hidden) return; VARS.hidden = true; $$('.vr-gone', VLIST).forEach(g => g.remove());
    if (core.heroEditor) core.heroEditor.$box[0].classList.remove('vars-open');
    railVars(); if (back) { const b = core.heroEditor && core.heroEditor.$box[0].querySelector('.ov-rail-vars'); if (b && b.offsetWidth) b.focus(); else if (core.heroEditor) core.heroEditor.events.focus(); }
  };
  /* The panel sits in the editor's box, before the AI chat's rail; every build of the editor gets it back. RELEASE CHECK:
     .fr-ai-chat-panel as a child of the editor's box. */
  const placeVars = ed => { const box = ed.$box[0], ai = box.querySelector(':scope > .fr-ai-chat-panel'); if (VARS.parentElement !== box || (ai && VARS.nextElementSibling !== ai)) box.insertBefore(VARS, ai || null); };
  const railVars = () => { const b = core.heroEditor && core.heroEditor.$box[0].querySelector('.ov-rail-vars'); if (b) { b.setAttribute('aria-pressed', String(!VARS.hidden)); b.classList.toggle('on', !VARS.hidden); } };
  /* Create variable, as Google Docs asks: a name, Variable 1 or the next free number suggested. */
  const nextName = ed => { const names = new Set(ed.mergeFields.list().map(([, n]) => n)); let i = 1; while (names.has(`Variable ${i}`)) i++; return `Variable ${i}`; };
  const createVariable = (ed, insertIt) => {
    if (insertIt) keepCaret(ed);
    layers.ask({ title: 'Create variable', input: { label: 'Variable name', value: nextName(ed) }, ok: 'Create', cancel: 'Cancel' }, name => {
      const k = ed.mergeFields.add(name || nextName(ed));
      if (insertIt) { backToCaret(ed); ed.mergeFields.insert(k); }
      openVariables(k, !insertIt);
    });
  };
  /* The panel takes the focus away from the text; Insert puts the chip where the caret was. */
  VARS.addEventListener('focusin', () => { if (core.heroEditor) keepCaret(core.heroEditor); });
  const insertAtCaret = (ed, k) => { backToCaret(ed); ed.mergeFields.insert(k); };
  /* Delete leaves a line in the card's place with Undo, as Gmail does, which puts the variable and its chips back. One at a time:
     another Delete, or closing the panel, lets the last one go. */
  const deleteVariable = (ed, c) => {
    const k = c.dataset.k, n = $('.vr-name', c).textContent;
    $$('.vr-gone', VLIST).forEach(g => g.remove());
    const g = document.createElement('div'); g.className = 'vr-gone'; g.setAttribute('role', 'listitem'); g.dataset.k = k;
    g.innerHTML = `<span>Deleted ${esc(n)}</span><button type="button" class="vr-undo">Undo</button>`;
    c.replaceWith(g); ed.mergeFields.remove(k); $('.vr-undo', g).focus();
  };
  VARS.addEventListener('click', e => {
    const ed = core.heroEditor; if (!ed) return;
    if (e.target.closest('.vr-x')) { closeVariables(true); return; }
    const undo = e.target.closest('.vr-undo');
    if (undo) { const g = undo.closest('.vr-gone'), k = g.dataset.k; g.remove(); ed.mergeFields.unremove(k); paintVars(); const v = $(`.vr-card[data-k="${window.CSS.escape(k)}"] .vr-value`, VLIST); if (v) v.focus(); return; }
    if (e.target.closest('.vr-new')) { createVariable(ed, false); return; }
    const c = e.target.closest('.vr-card'), k = c && c.dataset.k; if (!c) return;
    if (e.target.closest('.vr-insert')) { insertAtCaret(ed, k); core.say(`Inserted ${ed.mergeFields.list().find(r => r[0] === k)[1]}.`); }
    else if (e.target.closest('.vr-del')) deleteVariable(ed, c);
    else if (e.target.closest('.vr-edit')) editName(ed, c);
  });
  /* A value fills every chip as it is typed. */
  VARS.addEventListener('input', e => { if (!e.target.matches('.vr-value')) return; const ed = core.heroEditor; if (ed) ed.mergeFields.value(e.target.closest('.vr-card').dataset.k, e.target.value); });
  VARS.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !e.target.matches('.vr-name-input')) { e.preventDefault(); closeVariables(true); }
    if (e.key === 'Enter' && e.target.matches('.vr-value')) { e.preventDefault(); e.target.blur(); }
  });
  /* Edit name turns the name into a field: Enter or leaving it renames, Esc keeps the old name. */
  const editName = (ed, c) => {
    const b = $('.vr-name', c); if (!b) return; const old = b.textContent;
    const f = document.createElement('input'); f.className = 'vr-name-input'; f.type = 'text'; f.value = old; f.maxLength = 40; f.setAttribute('aria-label', `Name of ${old}`);
    b.replaceWith(f); f.focus(); f.select();
    let done = false;
    const end = keep => {
      if (done) return; done = true;
      const n = f.value.trim(), back = document.createElement('b'); back.className = 'vr-name'; back.textContent = old; f.replaceWith(back);
      if (keep && n && n !== old) { const k = ed.mergeFields.rename(c.dataset.k, n); c.dataset.k = k; }
      paintVars(); $('.vr-edit', cardOf(c.dataset.k) || c).focus();
    };
    f.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); end(true); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(false); } });
    f.addEventListener('blur', () => end(true));
  };
  /* A rebuilt editor (New, Make a copy) gets the open panel back in its box. */
  const keepVars = ed => { if (VARS.hidden) return; placeVars(ed); ed.$box[0].classList.add('vars-open'); paintVars(); railVars(); };
  core.froalaOptions(() => ({ variablesManage: (ed, key) => openVariables(key, !!key) }));
  core.froalaEvents({ contentChanged() { paintVars(); }, 'variables.changed'(msg) { core.say(msg); }, 'variables.updated'() { paintVars(); } });
  core.hook('settled', keepVars);
  return { openVariables, VARS, closeVariables, railVars, createVariable };
});
