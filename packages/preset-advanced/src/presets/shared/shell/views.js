/* ===== views.js. Named views of one window, as the preset declares them in preset.views: the Demo's Simple, Advanced and All
   features. A view switches in place, so comments and versions survive. Each one may say:
     toolbar   the buttons it keeps, as toolbar rows; the rest hide (the window's tb-limited class, each kept button tb-in-view)
     menus     false hides the menu bar (menus-off)
     ai        false keeps the AI chat and its rail closed (rail-off)
     extras    true shows the toolbar's extra groups and the menus' all items (show-all)
     reveal    picked by the reader, it opens More once, so the reader sees where the extra tools went
     leave     commands turned off on the way out, the views whose controls it alone shows (html, markdown, showBlocks,
               trackChanges)
   preset.views.start names the view the window opens in, unless the host names another (options.view). The host picks one
   with setView(name, picked) and hears view. ===== */
FroalaShell.module('views', ['runtime', 'core', 'preset', 'options', 'toolbar?', 'rail?'], ({ runtime, core, preset, options, toolbar, rail }) => {
  const { $$, is } = runtime;
  const ALL = preset.views.list, ON = { html: is.html, markdown: is.markdown, showBlocks: is.blocks, trackChanges: is.trackChanges };
  let now = ALL[options.view] ? options.view : preset.views.start;
  const view = () => ALL[now] || {};
  /* The view's buttons are marked, so CSS hides the others and switching never rebuilds the editor. */
  /* RELEASE CHECK: .fr-btn[data-cmd], Froala's toolbar buttons. */
  const mark = ed => { const keep = new Set((view().toolbar || []).flat()); $$('.fr-btn[data-cmd]', ed.$tb[0]).forEach(b => b.classList.toggle('tb-in-view', keep.has(b.dataset.cmd))); };
  const paint = () => {
    const v = view(), s = core.studio.classList;
    s.toggle('show-all', !!v.extras); s.toggle('menus-off', v.menus === false); s.toggle('rail-off', v.ai === false); s.toggle('tb-limited', !!v.toolbar);
    Object.keys(ALL).forEach(n => s.toggle(`view-${n}`, n === now));
  };
  const setView = (name, picked = false) => {
    if (!ALL[name]) return;
    const was = view(); now = name; const v = view(), ed = core.heroEditor;
    if (ed) mark(ed);
    paint(); if (toolbar) toolbar.refit();
    core.emit('view', name); /* the Demo's setting, Install and GitHub follow it */
    /* A view without AI closes the chat, and the chat comes back folded to its rail when the AI does. */
    if (ed && rail && v.ai === false && rail.aiOpen(ed)) ed.aiChatAssistant.togglePanel(); else if (ed && rail && v.ai !== false && was.ai === false) rail.foldAI(ed);
    /* Picked by the reader, a view that adds the extras opens More once (the owner's call, 30 October); it closes as it always does. */
    if (picked && ed && v.reveal && !was.extras) setTimeout(() => { if (toolbar && toolbar.toolbarFit && view() === v) toolbar.toolbarFit.open(true); }, 0);
    /* Leaving a view also leaves the views whose controls only it shows, so nobody is stuck in one. */
    if (ed && was !== v) (was.leave || []).filter(cmd => !(v.leave || []).includes(cmd)).forEach(cmd => { if (ON[cmd] && ON[cmd](ed)) ed.commands.exec(cmd); });
  };
  paint();
  /* Each new toolbar marks its buttons; the row fits again, as the marks change what shows. */
  core.hook('initialized', ed => { mark(ed); if (toolbar) toolbar.refit(); });
  core.expose({ setView }, () => ({ view: now }));
  return { setView, current: () => now };
});
