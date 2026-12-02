/* ===== loader.js. Loads Froala and the plugins a preset names, and, on first use, the libraries a plugin needs.

   A preset names its plugins in its config (froala: core, coreCss, extras, extrasCss, thirdParty, styles; src/presets/README.md).
   The core plugins arrive file by file, run in order, and must all succeed; each extra arrives on its own, and one that fails
   leaves out only its own buttons (missing). The libraries a plugin needs (Word, PDF, Prism, CodeMirror, TOAST UI) load when the
   pointer rests on its button or on the first click (prefetch, LIBS). This is the home page's loader, made to take the
   plugins as an argument; tools/release_check.py keeps its library versions equal to the home page's.

   An app that runs Froala itself passes its FroalaEditor (load(froala, { FroalaEditor }), the package's mount and register):
   it has imported the plugins it wants, so nothing loads from the CDN, and the fixes below go onto its FroalaEditor. The
   helper libraries still wait for first use, from the addresses in LIBS or from where the app says (libs): a list of
   addresses (scripts, a .css style sheet, TOAST UI's .svg icons), a function that loads the library and leaves it where
   Froala reads it (window.html2pdf and the rest), or false, which leaves the command as Froala ships it.

   cdn: false (the package's default) loads nothing from a CDN: without the app's FroalaEditor the load fails and says so, and a
   helper library the app does not name in libs stays off. Every file this loader takes from a CDN carries its checksum (SRI,
   src/shared/integrity.json, written by tools/integrity.py), so the browser refuses a file that is not the one pinned. That is
   why Froala comes file by file and not as one jsDelivr combined file, whose bytes jsDelivr does not promise to keep. ===== */
/* RELEASE CHECK, the Froala version. tools/build_preset.py fills it in from src/shared/versions.json, the one place it is set. */
const V = 'froala-editor@{{FROALA_VERSION}}', VERSION = V.split('@')[1];
const froalaFile = f => `https://cdn.jsdelivr.net/npm/${V}/${f}`;
/* The checksum of every CDN file this preset can load, by its address. RELEASE CHECK: tools/build_preset.py fills it in from
   src/shared/integrity.json and stops when an address has none; after a version changes, run python3 -I tools/integrity.py. */
const SRI = {{INTEGRITY}};
const sri = (el, url) => { if (SRI[url]) { el.integrity = SRI[url]; el.crossOrigin = 'anonymous'; } return el; };
/* inOrder: downloads alongside the others and runs in the order added (a plugin after Froala, a mode after CodeMirror). */
const addScript = (src, inOrder) => new Promise((res, rej) => { const s = sri(document.createElement('script'), src); s.src = src; if (inOrder) s.async = false; s.onload = res; s.onerror = e => { s.remove(); rej(e); }; document.head.appendChild(s); });
const addCss = href => { const l = sri(document.createElement('link'), href); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); return l; };
let froalaReady;
const loadFroala = froala => {
  if (froalaReady) return froalaReady;
  /* The editor CSS styles the interface and the style CSS the content (image and video alignment, captions, table styles,
     emoji), as Froala sets them up (plans/site-hardening-plan.md, S6). */
  const css = ['css/froala_editor.min.css', 'css/froala_style.min.css', 'css/themes/dark.min.css', ...(froala.coreCss || []).map(p => `css/plugins/${p}.min.css`)];
  const js = ['js/froala_editor.min.js', ...(froala.core || []).map(p => `js/plugins/${p}.min.js`)];
  const links = css.map(f => addCss(froalaFile(f)));
  /* A failed download can be tried again: the next call starts afresh. */
  froalaReady = Promise.all(js.map(f => addScript(froalaFile(f), true))).then(() => window.FroalaEditor, e => {
    froalaReady = null; links.forEach(l => l.remove()); js.forEach(f => { const s = document.querySelector(`script[src="${froalaFile(f)}"]`); if (s) s.remove(); }); throw e;
  });
  return froalaReady;
};
/* Advanced image editing. Froala's imageTUI plugin opens TOAST UI Image Editor, in the versions Froala's own example loads.
   RELEASE CHECK, compare with froala.com/wysiwyg-editor/examples/tui-advanced-image-editor/ after every Froala update. */
const TUI = { css: ['https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/tui-image-editor.css'],
  icons: ['https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/svg/icon-a.svg', 'https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/svg/icon-b.svg', 'https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/svg/icon-c.svg', 'https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/svg/icon-d.svg'],
  js: ['https://cdnjs.cloudflare.com/ajax/libs/fabric.js/1.6.7/fabric.min.js', 'https://cdn.jsdelivr.net/npm/tui-code-snippet@1.4.0/dist/tui-code-snippet.min.js', 'https://cdn.jsdelivr.net/npm/tui-image-editor@3.2.2/dist/tui-image-editor.min.js'] };
/* froala.com's WordPress puts a CodeMirror on every page without its stylesheet, and Froala's Code View takes window.CodeMirror
   as it loads, so it then comes up empty and thousands of pixels tall. A CodeMirror counts only with its stylesheet on the page
   (codemirror.css makes .CodeMirror 300 pixels tall), as in the shared loader (plans/site-hardening-plan.md, S3). */
const HOST_CM = window.CodeMirror;
const styledCM = () => {
  if (!window.CodeMirror) return false;
  const t = document.createElement('div'); t.className = 'CodeMirror'; t.style.cssText = 'position:absolute;visibility:hidden';
  document.body.appendChild(t); const styled = getComputedStyle(t).height === '300px'; t.remove(); return styled;
};
/* RELEASE CHECK, helper library versions. Match what the Froala docs for each plugin load. */
const LIBS = {
  export_to_word: { name: 'Word export', urls: ['https://cdn.jsdelivr.net/npm/html-docx-js@0.3.1/dist/html-docx.js', 'https://cdnjs.cloudflare.com/ajax/libs/FileSaver.js/2.0.5/FileSaver.min.js'], ready: () => window.htmlDocx && window.saveAs },
  import_from_word: { name: 'Word import', urls: ['https://cdnjs.cloudflare.com/ajax/libs/mammoth/1.13.0/mammoth.browser.min.js'], ready: () => window.mammoth, set: ed => { ed.opts.importFromWordMammoth = window.mammoth; } },
  /* Froala's PDF button runs html2pdf with fixed settings, and html2canvas then shifts the capture by how far the page has
     scrolled, which left a blank band at the top of the file. The wrapper keeps Froala's settings, captures from the top
     and names the file after the document (pdfFileName) instead of file.pdf. */
  getPDF: { name: 'PDF export', urls: ['https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.14.0/html2pdf.bundle.min.js'], ready: () => window.html2pdf,
    set: ed => { ed.opts.html2pdf = () => { const w = window.html2pdf(), set = w.set.bind(w);
      w.set = o => set(Object.assign({}, o, { filename: ed.opts.pdfFileName || 'froala-document.pdf', html2canvas: Object.assign({}, o && o.html2canvas, { scrollX: 0, scrollY: 0 }) }));
      return w; }; } },
  /* HTML source. Froala's code view runs on CodeMirror, for line numbers and colours, and keeps its plain field when the
     download fails (optional). It takes a styled CodeMirror the page already has with its xml mode, or loads its own and keeps
     that copy, putting the host's back on window. RELEASE CHECK, CodeMirror 5, the major version Froala's code view
     documentation loads; its xml mode is the one text/html needs. */
  html: { name: 'the HTML source view', optional: true, css: ['https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.20/codemirror.min.css'],
    urls: ['https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.20/codemirror.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/codemirror/5.65.20/mode/xml/xml.min.js'],
    after: () => { LIBS.html.own = window.CodeMirror; if (HOST_CM && HOST_CM !== window.CodeMirror) window.CodeMirror = HOST_CM; },
    ready: () => !!LIBS.html.own || (styledCM() && !!window.CodeMirror.modes && !!window.CodeMirror.modes.xml),
    set: ed => { ed.opts.codeMirror = LIBS.html.own || window.CodeMirror; ed.opts.codeMirrorOptions = Object.assign({}, ed.opts.codeMirrorOptions, { indentWithTabs: false, indentUnit: 2, tabSize: 2, viewportMargin: Infinity }); } },
  /* Prism with the grammars of the languages Froala's code snippet offers (codeSnippetLanguage: prism.min.js holds HTML, CSS and
     JavaScript; C++ needs C), each with its checksum, in place of Prism's autoloader, which fetches grammars without one. A
     Prism the page has already is used as it is, as before.
     RELEASE CHECK, codeSnippetLanguage in js/plugins/code_snippet.min.js names these languages. */
  codeSnippet: { name: 'code snippets', urls: ['https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/prism.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-typescript.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-python.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-java.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-c.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-cpp.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-sql.min.js', 'https://cdnjs.cloudflare.com/ajax/libs/prism/1.30.0/components/prism-json.min.js'], ready: () => window.Prism },
  imageTUI: { name: 'advanced image editing', plugin: true, css: TUI.css, urls: TUI.js, after: () => inlineIcons(TUI.icons), ready: () => window.tui && window.tui.ImageEditor && iconsIn,
    set: ed => { ed.opts.tui = window.tui; const o = ed.opts.imageTUIOptions, theme = Object.assign({}, o.includeUI.theme);
      ['menu.normalIcon', 'menu.activeIcon', 'menu.disabledIcon', 'menu.hoverIcon', 'submenu.normalIcon', 'submenu.activeIcon'].forEach(k => { theme[k + '.path'] = ''; });
      ed.opts.imageTUIOptions = Object.assign({}, o, { includeUI: Object.assign({}, o.includeUI, { theme }) }); } }
};
/* Browsers do not draw SVG icons referenced from another domain, so the TOAST UI icon sprites are copied into the page
   and the editor theme points at them with an empty path. */
let iconsIn = false;
const inlineIcons = urls => Promise.all(urls.map(u => fetch(u, SRI[u] ? { integrity: SRI[u] } : {}).then(r => r.ok ? r.text() : Promise.reject(new Error(u))))).then(all => {
  const box = document.createElement('div'); box.setAttribute('aria-hidden', 'true'); box.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  box.innerHTML = all.map(t => t.replace(/<\?xml[^>]*>|<!DOCTYPE[^>]*>/gi, '')).join(''); document.body.appendChild(box); iconsIn = true;
});
Object.values(LIBS).forEach(L => { L.load = () => {
  if (!L.cssOn) { L.cssOn = true; (L.css || []).forEach(addCss); }
  return L.p || (L.p = Promise.all(L.urls.map(u => addScript(u, true))).then(() => L.after && L.after()).catch(e => { L.p = null; throw e; }));
}; });
/* Runs fn once the library is ready. The cursor shows progress while the first click waits for the download, and a
   download that fails says so in Froala's own notice instead of leaving the click without an answer. */
const libFailed = (ed, what) => { if (ed && ed.toast) ed.toast.show({ description: `The download for ${what} did not arrive. Check the connection and try again.`, type: 'error', position: 'ct-tp' }); };
const withLib = (L, ed, fn) => {
  if (L.ready()) { if (L.set) L.set(ed); return fn(); }
  document.body.classList.add('lib-wait');
  return L.load().then(() => { if (L.set) L.set(ed); return fn(); }).catch(() => L.optional ? fn() : libFailed(ed, L.name || 'this feature')).finally(() => document.body.classList.remove('lib-wait'));
};
/* The same wait for a shell module that calls a plugin outside its command, such as a Word file dropped on the window (lib). */
const lib = (cmd, ed, fn) => { const L = LIBS[cmd]; return !L || L.off ? fn() : withLib(L, ed, fn); };
/* An extra that fails to download (a network hiccup, a blocker) leaves out its own buttons and menu items, never the whole
   editor. missingExtras names what is missing, for the host to say. */
const EXTRA_NAMES = { ai_assist: 'AI tools', collaborative: 'collaboration tools', code_snippet: 'code snippets', link_to_anchor: 'bookmarks',
  files_manager: 'file uploads', export_to_word: 'Word export', import_from_word: 'Word import', font_awesome: 'icons', embedly: 'link previews', image_tui: 'advanced image editing' };
let extrasReady, missingExtras = [];
/* The extras, the third-party plugins and their styles, after the core. */
const loadExtras = (FE, froala) => {
  const extraJs = [...(froala.extras || []).map(p => `js/plugins/${p}.min.js`), ...(froala.thirdParty || []).map(p => `js/third_party/${p}.min.js`)];
  const extraCss = [...(froala.extrasCss || []).map(p => `css/plugins/${p}.min.css`), ...(froala.thirdPartyCss || []).map(p => `css/third_party/${p}.min.css`)];
  extraCss.forEach(f => addCss(froalaFile(f)));
  (froala.styles || []).forEach(addCss);
  return Promise.allSettled(extraJs.map(f => addScript(froalaFile(f)))).then(done => {
    missingExtras = extraJs.filter((f, i) => done[i].status === 'rejected').map(f => EXTRA_NAMES[f.split('/').pop().replace('.min.js', '')] || f);
    return FE;
  });
};
/* Where the app says a helper library comes from (libs, the header above). Without the CDN (cdn: false), a library the app
   does not name stays off. */
const fromApp = (libs, cdn) => {
  if (cdn === false) Object.keys(LIBS).forEach(cmd => { if (!libs || !(cmd in libs)) LIBS[cmd].off = true; });
  fromLibs(libs);
};
const fromLibs = libs => Object.entries(libs || {}).forEach(([cmd, how]) => {
  const L = LIBS[cmd]; if (!L) return;
  if (how === false) L.off = true;
  else if (typeof how === 'function') L.load = () => L.p || (L.p = Promise.resolve().then(how).catch(e => { L.p = null; throw e; }));
  else if (Array.isArray(how)) {
    const is = ext => u => new RegExp(`\\.${ext}(\\?|#|$)`).test(u);
    L.urls = how.filter(u => !is('css')(u) && !is('svg')(u)); L.css = how.filter(is('css'));
    if (how.some(is('svg'))) L.after = () => inlineIcons(how.filter(is('svg')));
  }
});
/* The fixes every FroalaEditor gets, the CDN's or the app's, once it has its plugins. */
const prepare = (FE, libs, cdn) => {
  fromApp(libs, cdn);
  /* Code View keeps Froala's own field until the HTML source view brings a CodeMirror (LIBS.html). */
  if (FE.DEFAULTS.codeMirror && !styledCM()) FE.DEFAULTS.codeMirror = false;
  /* Files Manager resets the image popup's buttons when it loads. These scripts load in parallel, so when it lands after
     the TOAST UI plugin, Advanced Edit drops out of the popup. It goes back in here.
     RELEASE CHECK, image popup buttons. Open an image in the Demo after an update and look for Advanced Edit. */
  if (FE.PLUGINS.imageTUI && !FE.DEFAULTS.imageEditButtons.includes('imageTUI')) FE.DEFAULTS.imageEditButtons.push('imageTUI');
  /* A command that needs a helper library waits for it. RELEASE CHECK: FE.COMMANDS[cmd].callback, a Froala internal, wrapped on the
     CDN's FroalaEditor or the app's. */
  Object.entries(LIBS).forEach(([cmd, L]) => {
    const C = FE.COMMANDS[cmd]; if (L.plugin || L.off || !C || C.lazyLib) return;
    const run = C.callback; C.lazyLib = true;
    C.callback = function (...args) { return withLib(L, this, () => run.apply(this, args)); };
  });
  /* The image popup and Files Manager both open the image editor through imageTUI.launch, so launch waits for TOAST UI.
     RELEASE CHECK, this wraps the plugin object. Retest Advanced Edit on an image after every Froala update. */
  const tui = FE.PLUGINS.imageTUI;
  if (tui && !tui.lazyLib && !LIBS.imageTUI.off) {
    FE.PLUGINS.imageTUI = function (ed) { const p = new tui(ed), launch = p.launch; p.launch = (...a) => withLib(LIBS.imageTUI, ed, () => launch(...a)); return p; };
    FE.PLUGINS.imageTUI.lazyLib = true;
  }
  return FE;
};
/* Froala with the preset's plugins, once: the core first, then the extras, or the app's own FroalaEditor as it is. */
const noFroala = () => Promise.reject(new Error('Froala is not loaded: pass your FroalaEditor, or cdn: true to load it from jsDelivr.'));
const load = (froala = {}, { FroalaEditor: given, libs, cdn } = {}) => extrasReady || (extrasReady = (given ? Promise.resolve(given) : cdn === false ? noFroala() : loadFroala(froala).then(FE => loadExtras(FE, froala)))
  .then(FE => prepare(FE, libs, cdn)).catch(e => { extrasReady = null; throw e; }));

/* Helper libraries start to load when the pointer rests on their button, in a toolbar or in a popup such as the image popup. */
let prefetching = false;
const prefetch = () => {
  if (prefetching) return; prefetching = true;
  document.addEventListener('pointerover', e => { const b = e.target.closest && e.target.closest('.fr-toolbar [data-cmd], .fr-popup [data-cmd]'); if (b && LIBS[b.dataset.cmd] && !LIBS[b.dataset.cmd].off) LIBS[b.dataset.cmd].load(); });
};
