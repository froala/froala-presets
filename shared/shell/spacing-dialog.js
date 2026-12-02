/* ===== spacing-dialog.js. Custom spacing, the window behind the spacing extension's Custom item. ===== */
FroalaShell.module('spacingDialog', ['runtime', 'core', 'layers'], ({ runtime, core, layers }) => {
  const { $ } = runtime;
  /* Custom spacing: line spacing and the space before and after, in points, for the spacing extension (spacing.js in src/presets/shared/extensions). */
  const spLayer = $('#sp-dialog'), spLine = $('#sp-line'), spBefore = $('#sp-before'), spAfter = $('#sp-after');
  const openSpacing = ed => {
    const now = ed.spacing.current(); if (!now) return core.say('Put the caret in a paragraph first.');
    spLine.value = now.line; spBefore.value = now.before; spAfter.value = now.after;
    layers.park(); layers.openLayer(spLayer, spLine); spLine.select();
  };
  $('#sp-form').addEventListener('submit', async e => {
    e.preventDefault();
    const ed = await core.editor(), line = Math.min(4, Math.max(.5, +spLine.value || 1)), before = Math.max(0, +spBefore.value || 0), after = Math.max(0, +spAfter.value || 0);
    layers.closeLayer(spLayer); ed.spacing.set({ line, before, after });
  });
  $('#sp-cancel').addEventListener('click', () => layers.closeLayer(spLayer));
  core.froalaOptions(() => ({ spacingCustom: ed => openSpacing(ed) }));
  core.froalaEvents({ 'spacing.changed'(msg) { core.say(msg); } });
  return { openSpacing };
});
