/* ===== review.js. Tools, Review suggested edits: Google Docs' box for going through the edits typed in Suggesting mode. ===== */
FroalaShell.module('review', ['runtime', 'core'], ({ runtime, core }) => {
  const { $, $$, esc } = runtime;
  /* Froala's collaborative plugin marks each suggested edit in the text, all of its pieces under one data-suggestion-id, and
     decides it from the Accept and Reject buttons on its card in the comments panel; it has no call to list the edits, step
     through them, decide them all or preview the result (plans/suggested-edits-plan.md). The box reads the marks, presses the
     card's own buttons, so the plugin keeps every rule and its record, and previews by hiding marks.
     RELEASE CHECK: the mark classes and the card buttons are Froala internals; retest the box after an update. */
  const rv = $('#review'), rvSel = $('#rv-view'), rvWhat = $('#rv-what'), rvCount = $('#rv-count');
  let rvAt = 0, rvWatch = null;
  /* The edits in the order they read: one per id, its pieces, what it does and who suggested it, from Froala's card. */
  const edits = () => {
    const ed = core.heroEditor; if (!ed) return [];
    const by = new Map();
    $$('[data-suggestion-id]', ed.el).forEach(m => { const id = m.dataset.suggestionId; if (!by.has(id)) by.set(id, []); by.get(id).push(m); });
    return [...by].map(([id, marks]) => {
      const card = $(`#studio .fr-collab-card-suggestion[data-suggestion-id="${window.CSS.escape(id)}"]`);
      const del = marks.filter(m => m.tagName === 'DEL').map(m => m.textContent).join(''), ins = marks.filter(m => m.tagName === 'INS').map(m => m.textContent).join('');
      const q = t => { const x = t.replace(/\s+/g, ' ').trim(); return `“${x.length > 60 ? `${x.slice(0, 57).trimEnd()}…` : x}”`; };
      const what = del && ins ? `Replace ${q(del)} with ${q(ins)}` : ins ? `Add ${q(ins)}` : del ? `Delete ${q(del)}` : `Format ${q(marks.map(m => m.textContent).join(''))}`;
      return { id, marks, card, what, who: card ? [$('.fr-collab-card__author', card), $('.fr-collab-card__time', card)].filter(Boolean).map(x => x.textContent.trim()).join(', ') : '' };
    });
  };
  const rvPaint = () => {
    const all = edits(); rvAt = Math.min(rvAt, Math.max(0, all.length - 1));
    const e = all[rvAt], none = !all.length;
    rvCount.textContent = none ? '' : `${rvAt + 1} of ${all.length}`;
    rvWhat.innerHTML = none ? '<p class="rv-none">No suggested edits. Switch Editing to Suggesting, and every change you type waits here for review.</p>'
      : `<p class="rv-who">${esc(e.who)}</p><p class="rv-edit">${esc(e.what)}</p>`;
    $$('#review [data-rv]').forEach(b => { if (b.dataset.rv !== 'close') b.disabled = none; });
    return all;
  };
  /* The current edit's first mark gets the caret and comes into view; Froala then lights it and its card. */
  const rvGo = (step = 0) => {
    const all = edits(); if (!all.length) { rvPaint(); return; }
    rvAt = (rvAt + step + all.length) % all.length;
    const m = all[rvAt].marks[0], ed = core.heroEditor;
    if (rvSel.value === 'show') { ed.events.focus(); const r = document.createRange(); r.setStart(m.firstChild || m, 0); r.collapse(true); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }
    m.scrollIntoView({ block: 'center' }); rvPaint();
  };
  /* Accept or reject presses the card's own button for that id; All does it for every edit, in the order they read. */
  const press = (e, how) => { const b = e.card && $(`.fr-btn-${how}[data-suggestion-id="${window.CSS.escape(e.id)}"]`, e.card); if (b) b.click(); return !!b; };
  const rvDecide = (how, all) => {
    const list = edits(), todo = all ? list : list.slice(rvAt, rvAt + 1);
    const done = todo.filter(e => press(e, how)).length;
    core.say(done ? `${all ? `All ${done} suggested edit${done === 1 ? '' : 's'}` : 'The suggested edit'} ${how === 'accept' ? 'accepted' : 'rejected'}.` : 'Only an editor can decide suggested edits.');
    setTimeout(() => rvGo(0), 120);
  };
  /* The previews are views of the text: Accept all hides what would go and shows what would come in as plain text, Reject all the
     other way round. The text is read-only while one shows, as in Google Docs. */
  const rvView = v => {
    const ed = core.heroEditor; if (!ed) return;
    ed.el.classList.toggle('rv-accept', v === 'accept'); ed.el.classList.toggle('rv-reject', v === 'reject');
    if (v === 'show') ed.edit.on(); else ed.edit.off();
    rvPaint();
  };
  rvSel.addEventListener('change', () => rvView(rvSel.value));
  rv.addEventListener('click', e => {
    const b = e.target.closest('[data-rv]'); if (!b) return;
    const a = b.dataset.rv;
    if (a === 'prev') rvGo(-1); else if (a === 'next') rvGo(1);
    else if (a === 'close') closeReview();
    else if (a === 'more-accept' || a === 'more-reject') { const menu = $(`#rv-${a.slice(5)}-all`); const open = menu.hidden; $$('#review .rv-menu').forEach(x => { x.hidden = true; }); menu.hidden = !open; b.setAttribute('aria-expanded', String(open)); if (open) menu.firstElementChild.focus(); }
    else { $$('#review .rv-menu').forEach(x => { x.hidden = true; }); rvDecide(a.replace('-all', ''), a.endsWith('-all')); }
  });
  rv.addEventListener('keydown', e => { if (e.key === 'Escape') { e.preventDefault(); closeReview(); } });
  function openReview() {
    const ed = core.heroEditor; if (!ed) return;
    rv.hidden = false; rvSel.value = 'show'; rvView('show'); rvAt = 0; rvGo(0);
    const n = edits().length;
    if (n) core.say(`${n} suggested edit${n === 1 ? '' : 's'} to review.`);
    /* The box follows the text as edits come and go; Froala fires no event for them. */
    if (rvWatch) rvWatch.disconnect();
    rvWatch = core.track(new MutationObserver(() => { if (!rv.hidden) rvPaint(); }));
    rvWatch.observe(ed.el, { subtree: true, childList: true, attributes: true, attributeFilter: ['data-suggestion-id'] });
    $('#rv-next').focus();
  }
  function closeReview() {
    if (rv.hidden) return;
    rv.hidden = true; rvView('show'); if (rvWatch) rvWatch.disconnect();
  }
  return { openReview };
});
