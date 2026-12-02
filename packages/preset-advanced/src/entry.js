/* ===== entry.js. The package's entry, @froala/preset-advanced, which tools/build_preset.py --package fills in and writes to
   dist/index.js. Planned, not published (packages/preset-advanced/README.md has the API).

   The preset's scripts are the site's own, the runtime, compat, the extensions and the shell with the preset's config
   (src/presets), each in a scope of its own as the site's pages run them. Here each scope sits inside make(), which runs the
   first time register or mount asks for it, so importing the package runs nothing and touches neither window nor document:
   it is safe in a module a server renders (Next.js, Nuxt, Angular). The names the scopes share, FroalaRuntime, FroalaCompat,
   FroalaExtensions and FroalaShell, live on scope instead of on window, and scope.FroalaEditor is the app's FroalaEditor
   once register has it, or the one the CDN loader put on window.

   Nothing loads from another host unless the app asks. Froala is the app's (mount wants FroalaEditor), a helper library loads
   only from where libs says, and the Google fonts stay off. cdn: true takes Froala and the helper libraries from jsDelivr and
   cdnjs, each file with its checksum (src/shared/integrity.json), and googleFonts: true the fonts. ===== */
const SLUG = {{SLUG}};
export const version = {{VERSION}};
/* The window's markup: mount puts it into the host element; a server can render it from here or from window.html. */
export const windowHtml = {{WINDOW}};
/* The Froala options the package leaves to Froala, though the site's Demo sets them: attribution, and the Demo's welcome line,
   which says its answers are scripted. */
const LEFT_TO_FROALA = ['attribution', 'aiChatWelcomeMessage'];
/* Buttons only the window answers (the template picker is the window's), left out of options(). */
const WINDOW_ONLY = new Set(['insertTemplate']);

/* The site's toolbar order (src/shared/toolbar-order.json) and froalaToolbar(), which sorts any set of buttons by it
   (src/blocks/toolbar.js). */
{{TOOLBAR}}

let made = null;
const make = () => made || (made = (scope => {
  let FE = null;
  Object.defineProperty(scope, 'FroalaEditor', { get: () => FE || window.FroalaEditor, set: v => { FE = v; } });
{{PARTS}}
  return scope;
})({}));

/* Froala event maps run as one: each name's handlers in order, and the first that returns false cancels the event. */
const chain = (...maps) => {
  const all = {};
  maps.filter(Boolean).forEach(map => Object.entries(map).forEach(([k, fn]) => (all[k] = all[k] || []).push(fn)));
  return Object.fromEntries(Object.entries(all).map(([k, fns]) => [k, function (...a) {
    for (const fn of fns) { if (fn.apply(this, a) === false) return false; }
    return undefined;
  }]));
};
const isFroala = FE => typeof FE === 'function' && !!FE.PLUGINS && typeof FE.RegisterCommand === 'function';

let registered = null, head = null;
/* register(FroalaEditor, { libs, cdn }) installs the preset's extensions and its language, Google Docs' names in sentence case,
   and its keys on the app's FroalaEditor, once; the buttons that need a helper library (Word, PDF, code snippets, image editing)
   wait for it on first use, from where libs says, or from the CDN with cdn: true. A library neither names stays off, and its
   button runs as Froala ships it. The extensions' CSS comes from styles.css. */
export function register(FroalaEditor, { libs, cdn } = {}) {
  if (!isFroala(FroalaEditor)) throw new TypeError('@froala/preset-advanced: register(FroalaEditor) takes the FroalaEditor class from froala-editor.');
  if (registered === FroalaEditor) return;
  if (registered) throw new Error('@froala/preset-advanced: register() already ran with another FroalaEditor. An app runs one copy of froala-editor.');
  const s = make();
  s.FroalaEditor = FroalaEditor;
  s.FroalaExtensions.install(FroalaEditor, undefined, { css: false });
  /* The language and the keys are the labels module's (src/presets/shared/shell/labels.js), started without the window. */
  const hooks = [], events = [];
  const core = { hook: (step, fn) => { if (step === 'register') hooks.push(fn); }, froalaEvents: map => { events.push(map); }, froalaOptions() {}, expose() {}, say() {}, get FE() { return FroalaEditor; } };
  head = Object.assign({ events }, s.FroalaShell.headless(SLUG, ['labels'], { core }));
  hooks.forEach(fn => fn(FroalaEditor));
  s.FroalaRuntime.load({}, { FroalaEditor, libs, cdn: cdn === true });
  /* Froala fixes for the whole page, once, as the Demo and the Features page make them (src/presets/shared/compat.js). */
  const C = s.FroalaCompat;
  C.escapeClosesWindows(); C.ariaMarkup(); C.pointerFocus(); C.scrollHints(); C.popupTaps();
  registered = FroalaEditor;
}

/* options({ view, key, ...editor }) gives the editor's own Froala options for a view, for Froala's official wrappers or new
   FroalaEditor(el, options(...)): the toolbar in the site's order, the plugins, fonts, sizes and palette, and the extensions'
   options. The window's parts (menus, rail, panels) come only with mount. */
export function options({ view, key, ...editor } = {}) {
  if (!registered) throw new Error('@froala/preset-advanced: call register(FroalaEditor) before options().');
  const s = make(), preset = head.preset, list = preset.views.list, name = view || preset.views.start, v = list[name];
  if (!v) throw new RangeError(`@froala/preset-advanced: view is one of ${Object.keys(list).join(', ')}, not ${view}.`);
  const rows = v.toolbar || (v.extras ? [...preset.toolbar.rows, ...(preset.toolbar.extra || [])] : preset.toolbar.rows);
  const base = preset.editor(registered);
  LEFT_TO_FROALA.forEach(k => { delete base[k]; });
  const { events, collabConfig, ...rest } = editor;
  const strings = preset.strings || {}, C = s.FroalaCompat, R = s.FroalaRuntime;
  /* Froala's Markdown view shows Markdown, and Froala writes none from rich text, so the text goes in as the Demo does it. */
  let seed = null;
  const own = {
    initialized() {
      C.pasteInert(this); C.shortcuts(this); C.dropdownNames(this); C.toolbarTab(this, strings.toolbar || 'Formatting');
      C.popupBackEsc(this); C.editingArea(this, strings.text || 'Document content'); C.historyView(this);
    },
    'commands.before'(cmd) { if (cmd === 'markdown' && this.markdown && !this.markdown.isEnabled()) seed = this.html.get(); },
    'commands.after'(cmd) {
      if (cmd === 'markdown' && seed !== null && this.markdown.isEnabled()) { try { R.showMarkdown(this, R.htmlToMd(seed)); } catch (e) { /* keeps the empty pane */ } }
      if (cmd === 'markdown') seed = null;
    }
  };
  return Object.assign(base, {
    variables: preset.variables,
    aiAssistRequest: async () => ({ answer: strings.noModel || 'No AI model is connected to this editor yet.' }),
    collabConfig: Object.assign({}, base.collabConfig, { user: { id: 'you', name: 'You', role: 'editor' } }, collabConfig)
  }, froalaToolbar(rows.flat().filter(b => !WINDOW_ONLY.has(b))), key ? { key } : {}, rest, { events: chain(own, ...head.events, events) });
}

/* mount(el, options) builds the whole window inside el and returns its instance; destroy() takes it all away again. */
export function mount(el, { FroalaEditor, key, editor, view, adapters, libs, cdn, googleFonts, stickyUnder, activity } = {}) {
  if (!el || el.nodeType !== 1) throw new TypeError('@froala/preset-advanced: mount(el, options) takes the element to build the window in.');
  if (!FroalaEditor && cdn !== true) throw new TypeError('@froala/preset-advanced: mount(el, { FroalaEditor }) takes the FroalaEditor class from froala-editor, or cdn: true to load Froala from jsDelivr.');
  if (FroalaEditor) register(FroalaEditor, { libs, cdn });
  const s = make();
  el.innerHTML = windowHtml;
  const root = el.querySelector('#studio');
  /* The window's bars stick under the site's header on froala.com (65 pixels unless the host says, stickyUnder). A page without
     one passed keeps them at the top, the toolbar under the title bar. */
  let bar = null;
  if (!stickyUnder) {
    root.style.setProperty('--site-head', '0px');
    const top = root.querySelector('.studio-bar');
    if (top) { bar = new ResizeObserver(() => root.style.setProperty('--studio-bar', `${top.offsetHeight}px`)); bar.observe(top); }
  }
  const inst = s.FroalaShell.mount(SLUG, {
    root, adapters, stickyUnder, activity, view, FroalaEditor, key, editor, libs, cdn: cdn === true, googleFonts: googleFonts === true,
    froalaDefaults: LEFT_TO_FROALA, extensionCss: false
  });
  let gone = false;
  return Object.freeze(Object.assign({}, inst, {
    destroy() { if (gone) return; gone = true; if (bar) bar.disconnect(); if (inst.destroy) inst.destroy(); el.replaceChildren(); }
  }));
}
