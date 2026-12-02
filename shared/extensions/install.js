  /* What the page sees: install(FroalaEditor, names) registers the extensions and their CSS once, and the helpers a host's own
     menus use (HELPERS, from the extensions this script holds). names, the names they define() with, picks some; without it
     every extension in this script is installed. The line icons always are. { css: false } leaves their CSS out of the page,
     for a page that has it from a style sheet already (the package's styles.css). Nothing else leaves this scope. */
  let installed = false;
  window.FroalaExtensions = Object.freeze({
    install(FE, names, { css = true } = {}) {
      if (installed) return; installed = true;
      const on = EXTENSIONS.filter(fn => !names || EXT_NAME.get(fn) === 'lineIcons' || names.includes(EXT_NAME.get(fn)));
      on.forEach(fn => fn(FE));
      /* Content from before the frx- prefix: the editor's own text as it starts or is set, and every paste (kit.js, upgrade). */
      FE.PLUGINS.legacyClasses = function (editor) {
        const lift = () => editor.el.querySelectorAll('[class*="fr-"]').forEach(el => { const c = upgrade(el.className); if (c !== el.className) el.className = c; });
        return { _init() { lift(); editor.events.on('html.set', lift); editor.events.on('paste.afterCleanup', html => html.replace(/class="([^"]*)"/g, (m, c) => `class="${upgrade(c)}"`)); } };
      };
      if (!css) return;
      const st = document.createElement('style'); st.dataset.froalaExtensions = ''; st.textContent = on.map(fn => EXT_CSS[EXT_NAME.get(fn)]).filter(Boolean).join('\n'); document.head.appendChild(st);
    },
    names: () => EXTENSIONS.map(fn => EXT_NAME.get(fn)),
    initials, ...HELPERS
  });
