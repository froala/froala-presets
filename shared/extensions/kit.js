  /* ===== Extensions for the word processor preset, layer 4 of plans/presets-platform-plan.md. Each file adds one with
     define(): a function that takes FroalaEditor and uses only its public API, and the CSS it needs. They run in their own
     script scope, so they cannot reach the page's code: the page hands them what they need as editor options. ===== */
  /* HELPERS holds what an extension offers a host's own menus (spacing.js, spacingItems); install.js hands them on. */
  const EXTENSIONS = [], EXT_CSS = {}, EXT_NAME = new Map(), HELPERS = {};
  const define = (name, install, css = '') => { EXTENSIONS.push(install); EXT_CSS[name] = css; EXT_NAME.set(install, name); };
  const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const initials = name => name.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();
  /* An option may be a list, or a function that returns one, so the host can hand over data that changes. */
  const listOf = v => (typeof v === 'function' ? v() : v) || [];

  /* Our classes carry our own prefix, frx-, so they never meet Froala's fr- (decided 31 October 2026). Content saved or pasted
     before then still says fr-todo, fr-merge, fr-mention, fr-toc, fr-footnotes or fr-fn-ref; upgrade reads it as frx-. */
  const OLD = /(^|\s)fr-(todo|merge|mention|toc|footnotes|fn-ref)(?=[\s-]|$)/g;
  const upgrade = cls => cls.replace(OLD, '$1frx-$2');
