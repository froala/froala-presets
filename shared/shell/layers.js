/* ===== layers.js. Layers over the window and the question window. They keep the text's selection while they have the focus. ===== */
FroalaShell.module('layers', ['runtime', 'core'], ({ runtime, core }) => {
  const { $, $$ } = runtime;
  /* Menus and search take focus away from the text. The selection waits as Froala markers and comes back before the command runs.
     RELEASE CHECK: .fr-marker, the elements selection.save writes; drop takes them out when nothing restores them. */
  let parked = false;
  const park = () => { const ed = core.heroEditor; if (ed && !parked && ed.selection.inEditor()) { ed.selection.save(); parked = true; } };
  const drop = () => { if (parked) { $$('.fr-marker', core.heroEditor.el).forEach(m => m.remove()); parked = false; } };
  const unpark = ed => { ed.events.focus(); if (parked) { ed.selection.restore(); parked = false; } };
  /* One question window serves every question: its words, a name to type when it asks for one (o.input, handed to go), and whether
     the text keeps its selection for what follows. */
  let askThen = null, askKeep = false;
  const ask = (o, go, keep = false) => {
    $('#nd-title').textContent = o.title; $('#nd-text').textContent = o.text || ''; $('#nd-text').hidden = !o.text; $('#nd-cancel').textContent = o.cancel; $('#nd-ok').textContent = o.ok;
    const field = $('#nd-field'), input = $('#nd-input'); field.hidden = !o.input;
    if (o.input) { $('#nd-label').textContent = o.input.label; input.value = o.input.value || ''; }
    askThen = go; askKeep = keep; park(); openLayer($('#nd-dialog'), o.input ? input : $('#nd-cancel'));
    if (o.input) input.select();
  };
  /* Layers. Search the menus and the word count open over the window and hand focus back to the text when they close. */
  const openLayer = (layer, focus) => { layer.hidden = false; focus.focus(); };
  const closeLayer = layer => { if (layer.hidden) return; layer.hidden = true; if (core.heroEditor) unpark(core.heroEditor); };
  $$('.studio-layer').forEach(layer => {
    layer.addEventListener('click', e => { if (e.target === layer) closeLayer(layer); });
    /* Tab stays inside the layer: it moves between a dialog's fields and wraps at the ends. */
    layer.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); closeLayer(layer); return; }
      if (e.key !== 'Tab') return;
      const f = $$('input, button, select, textarea', layer).filter(x => !x.disabled && x.offsetParent), i = f.indexOf(document.activeElement);
      if (f.length < 2 || (e.shiftKey ? i <= 0 : i === f.length - 1)) { e.preventDefault(); if (f.length > 1) f[e.shiftKey ? f.length - 1 : 0].focus(); }
    });
  });

  $('#nd-cancel').addEventListener('click', () => closeLayer($('#nd-dialog')));
  $('#nd-ok').addEventListener('click', () => { const go = askThen, value = $('#nd-field').hidden ? undefined : $('#nd-input').value; askThen = null; if (askKeep) closeLayer($('#nd-dialog')); else { $('#nd-dialog').hidden = true; drop(); } if (go) go(value); });
  $('#nd-input').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('#nd-ok').click(); } });
  core.hook('calm', () => { $$('.studio-layer', core.studio).forEach(l => { l.hidden = true; }); drop(); });
  return { ask, openLayer, closeLayer, park, unpark, drop };
});
