/* ===== side-fit.js. Side panels beside the page: they narrow or lie over it so the sheet keeps its room, and resize by their edge. ===== */
FroalaShell.module('sideFit', ['runtime', 'core'], ({ runtime, core }) => {
  const { $ } = runtime;
  /* Froala sizes the AI Assist prompt to its whole box, so it ran over the AI chat beside the page. It spans the page's canvas.
     RELEASE CHECK: the 'aiAssist.promptPopup' name is a Froala internal. */
  const fitPrompt = ed => requestAnimationFrame(() => {
    const pop = ed.popups && ed.popups.get('aiAssist.promptPopup'), el = pop && pop[0]; if (!el || !el.offsetWidth) return;
    const box = ed.$box[0].getBoundingClientRect(), view = ed.$wp[0].getBoundingClientRect();
    Object.assign(el.style, { width: `${Math.max(260, view.width - 32)}px`, left: `${Math.round(view.left - box.left + 16)}px`, right: 'auto', marginLeft: '0', marginRight: '0' });
  });
  addEventListener('resize', () => { if (core.heroEditor) fitPrompt(core.heroEditor); }, { passive: true, signal: core.signal });
  /* A side panel makes room for the page. Where the sheet and its two 24 pixel strips no longer fit beside it, the open panel
     narrows by what is missing, so opening Comments, the chat or Variables does not scroll the canvas sideways; with room again it
     widens back. Where even 280 pixels would not leave the room, it lies over the right of the page instead, as it does in narrow
     windows (styles/window.css, --fit-w and side-over). The room comes from the paper's width (pageless text narrows down to 600
     pixels) and the panel's own width from its settings, so nothing is taken off to be measured, and the page is written to only
     when the answer changes: a write wakes watchPanel, which asks again. The chat carries its 48 pixel rail, so it lies over the
     page below 328; the folded rail and the canvas's scrollbar come off the room. RELEASE CHECK: .fr-collab-panel,
     .fr-ai-chat-panel and their --collapsed classes, and the inline width Froala gives its chat. */
  const FIT_MIN = 280, sized = new Set(); /* the panels a reader resized: their width is theirs (grip, and Froala's chat handle) */
  const PANEL_W = { chat: 408, comments: 340, vars: 320 };
  const fitSide = () => {
    const ed = core.heroEditor; if (!ed || !ed.$wp) return;
    const box = ed.$box[0], wp = ed.$wp[0], panels = [...box.querySelectorAll(':scope > :is(.vr-panel, .fr-collab-panel, .fr-ai-chat-panel)')];
    const open = panels.find(p => p.offsetWidth > 0 && !p.matches('.fr-ai-chat-panel--collapsed, .fr-collab-panel--collapsed'));
    const key = !open ? '' : open.classList.contains('fr-ai-chat-panel') ? 'chat' : open.classList.contains('fr-collab-panel') ? 'comments' : 'vars';
    let over = false, cap = 0;
    /* Up to 1000 pixels the window's CSS lays every panel over the page already. */
    if (open && core.studio.offsetWidth > 1000 && !sized.has(key)) {
      const natural = parseFloat(open.style.width) || PANEL_W[key], railW = key === 'chat' ? 0 : (box.querySelector(':scope > .fr-ai-chat-panel--collapsed') || {}).offsetWidth || 0;
      const paper = core.studio.classList.contains('pages') ? parseFloat(getComputedStyle(core.studio).getPropertyValue('--paper-w')) || 816 : 600;
      const room = box.clientWidth - railW - (wp.offsetWidth - wp.clientWidth) - Math.ceil((paper + 48) * (parseFloat(ed.el.style.zoom) || 1));
      if (room < natural) { if (room >= FIT_MIN + (key === 'chat' ? 48 : 0)) cap = room; else over = true; }
    }
    if (box.classList.contains('side-over') !== over) box.classList.toggle('side-over', over);
    panels.forEach(p => { const want = p === open && cap ? `${cap}px` : ''; if (p.style.getPropertyValue('--fit-w') !== want) { if (want) p.style.setProperty('--fit-w', want); else p.style.removeProperty('--fit-w'); } });
  };
  /* The room changes with the window, the outline, the zoom and the paper, which move the studio's, the sheet's or the canvas's
     width. */
  let fitWatch = null;
  core.track(() => { if (fitWatch) fitWatch.disconnect(); });
  const watchFit = ed => {
    if (fitWatch) fitWatch.disconnect();
    let last = '';
    fitWatch = new ResizeObserver(() => { const k = `${core.studio.offsetWidth} ${ed.$wp[0].clientWidth} ${Math.round(ed.el.getBoundingClientRect().width)}`; if (k !== last) { last = k; requestAnimationFrame(fitSide); } });
    [core.studio, ed.$wp[0], ed.el].forEach(x => fitWatch.observe(x));
  };
  const watchPanel = ed => {
    core.track(new MutationObserver(() => requestAnimationFrame(() => { if (!core.signal.aborted) { syncRight(); grips(); fitSide(); } }))).observe(ed.$box[0], { attributes: true, attributeFilter: ['class'], subtree: true });
    /* RELEASE CHECK: the AI chat's aiAssist.chatPanelResized event, sent when its handle is dragged. */
    ed.events.on('aiAssist.chatPanelResized', () => { sized.add('chat'); fitSide(); });
    syncRight(); grips(); watchFit(ed);
  };

  /* Side panels resize by dragging their inner edge, or with the arrow keys once the edge has focus, and a double click
     puts the width back. The outline, comments and version history get the handle Froala gives its AI chat, and keep their
     width when the editor is rebuilt (New, Make a copy). */
  const WIDE = { side: 260, comments: 340, history: 360 }, widths = { ...WIDE };
  const sizes = {
    side: { min: 200, max: 420, set: w => core.studio.style.setProperty('--side-w', `${w}px`) },
    comments: { min: 280, max: 560, set: w => { const p = core.heroEditor && core.heroEditor.$box[0].querySelector('.fr-collab-panel'); if (p) p.style.width = `${w}px`; } },
    history: { min: 280, max: 560, set: w => core.studio.style.setProperty('--vh-side', `${w}px`) }
  };
  const grip = (host, key, edge, label) => {
    if (!host || host.querySelector(':scope > .st-grip')) return;
    const g = document.createElement('div'), s = sizes[key], dir = edge === 'right' ? 1 : -1;
    g.className = `st-grip st-grip-${edge}`; g.tabIndex = 0; g.title = 'Drag to resize';
    Object.entries({ role: 'separator', 'aria-orientation': 'vertical', 'aria-label': label, 'aria-valuemin': s.min, 'aria-valuemax': s.max }).forEach(([k, v]) => g.setAttribute(k, v));
    const apply = w => { widths[key] = Math.round(Math.min(s.max, Math.max(s.min, w))); s.set(widths[key]); g.setAttribute('aria-valuenow', widths[key]); };
    g.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      e.preventDefault(); g.setPointerCapture(e.pointerId);
      const x0 = e.clientX, w0 = host.getBoundingClientRect().width;
      g.classList.add('on'); core.studio.classList.add('resizing');
      const move = ev => { if (!sized.has(key)) { sized.add(key); fitSide(); } apply(w0 + dir * (ev.clientX - x0)); };
      const end = () => { g.removeEventListener('pointermove', move); g.classList.remove('on'); core.studio.classList.remove('resizing'); };
      g.addEventListener('pointermove', move); g.addEventListener('pointerup', end, { once: true }); g.addEventListener('pointercancel', end, { once: true });
    });
    g.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return; e.preventDefault(); if (!sized.has(key)) { sized.add(key); fitSide(); } apply(widths[key] + dir * d * (e.shiftKey ? 64 : 16)); });
    g.addEventListener('dblclick', () => { sized.delete(key); apply(WIDE[key]); fitSide(); });
    host.appendChild(g); apply(widths[key]);
  };
  /* RELEASE CHECK, the comments and version history handles sit in Froala's .fr-collab-panel and .fr-vh-view__side. */
  const grips = () => {
    const box = core.heroEditor && core.heroEditor.$box && core.heroEditor.$box[0]; if (!box) return;
    grip(box.querySelector('.fr-collab-panel'), 'comments', 'left', 'Resize the comments panel');
    grip(box.querySelector('.fr-vh-view__side'), 'history', 'left', 'Resize the version history panel');
  };
  grip($('.side', core.studio), 'side', 'right', 'Resize the outline');
  /* Right panel. Where there is no right rail (phones, Simple), a button on the right edge opens Comments. It hides while
     Comments, Variables, the version history or the chat, folded or open, is showing. RELEASE CHECK: .fr-collab-panel-open and
     .fr-vh-view-active on the editor's box, and .fr-ai-chat-panel-visible. */
  const rightOpen = box => box.classList.contains('fr-collab-panel-open') || box.classList.contains('fr-vh-view-active') || box.classList.contains('vars-open') || !!box.querySelector('.fr-ai-chat-panel-visible');
  const syncRight = () => { $('#panel-open').hidden = !core.heroEditor || rightOpen(core.heroEditor.$box[0]); if (core.heroEditor) fitPrompt(core.heroEditor); };
  /* The chat opens 408 pixels wide, 360 for the chat and the 48 pixel rail that stays beside it open (styles/window.css). A
     rebuild keeps a width the reader dragged it to (sized), read while the chat is open, as folded it is the rail alone.
     RELEASE CHECK: .fr-ai-chat-panel and its --collapsed class. */
  let aiWidth = 408;
  core.hook('destroying', ed => { const ai = ed.$box[0].querySelector('.fr-ai-chat-panel'); if (ai && ai.offsetWidth && sized.has('chat') && !ai.classList.contains('fr-ai-chat-panel--collapsed')) aiWidth = ai.offsetWidth; });
  core.froalaOptions(() => ({ aiChatPanelWidth: aiWidth }));
  core.froalaEvents({ 'zoom.changed'() { requestAnimationFrame(fitSide); }, 'popups.show.aiAssist.promptPopup'() { fitPrompt(this); } });
  core.hook('settled', watchPanel);
  return { fitSide };
});
