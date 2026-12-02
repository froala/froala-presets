  /* Templates. A toolbar button that opens the host's template picker, given as the templateOpen option, as in a word processor. */
  function templatePicker(FroalaEditor) {
    FroalaEditor.DEFAULTS.templateOpen = null;
    FroalaEditor.DefineIcon('insertTemplate', { NAME: 'template', template: 'line', PATH: 'M4 4h7v16H4zM14 4h6v7h-6zM14 14h6v6h-6z' });
    FroalaEditor.RegisterCommand('insertTemplate', { title: 'Insert template', focus: true, undo: false, refreshAfterCallback: false, callback() { if (this.opts.templateOpen) this.opts.templateOpen(this); } });
  }
  define('templatePicker', templatePicker);
