  /* Outline and table of contents. Headings get ids, and the command inserts linked contents. */
  function outlineAndToc(FroalaEditor) {
    /* Prefixed, so a heading called Plugins never takes over a page anchor like #plugins. */
    const slug = t => `toc-${t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'section'}`;
    FroalaEditor.DefineIcon('insertToc', { NAME: 'toc', template: 'line', PATH: 'M4 6h2M9 6h11M4 12h2M9 12h11M7 18h1M11 18h9' });
    FroalaEditor.RegisterCommand('insertToc', {
      title: 'Table of contents', focus: true, undo: true, refreshAfterCallback: false,
      callback() {
        const heads = [...this.el.querySelectorAll('h2, h3')], used = new Set();
        /* A heading that repeats another's id is numbered after it: toc-plugins, toc-plugins-2, toc-plugins-3. */
        heads.forEach(h => { const base = h.id || slug(h.textContent); let id = base; for (let n = 2; used.has(id); n++) id = `${base}-${n}`; used.add(id); h.id = id; });
        const safe = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
        const items = heads.map(h => `<li class="frx-toc-${h.tagName.toLowerCase()}"><a href="#${safe(h.id)}">${safe(h.textContent)}</a></li>`).join('');
        const toc = `<div class="frx-toc"><p><strong>Contents</strong></p><ul>${items}</ul></div>`, old = this.el.querySelector('.frx-toc');
        /* One table of contents per document. Inserting again brings the existing one up to date. */
        if (old) { old.outerHTML = toc; this.undo.saveStep(); this.events.trigger('contentChanged'); return; }
        this.html.insert(`${toc}<p><br></p>`);
      }
    });
    /* The contents link to headings in the same document, so a click goes to the heading, as in Google Docs, instead of
       opening Froala's link editor. The text's own frame scrolls, and the caret lands at the start of the heading. */
    FroalaEditor.PLUGINS.tocLinks = function (editor) {
      const jump = e => {
        const a = e && e.target && e.target.closest && e.target.closest('.frx-toc a[href^="#"]');
        if (!a || !editor.el.contains(a)) return;
        const h = editor.el.ownerDocument.getElementById(decodeURIComponent(a.getAttribute('href').slice(1)));
        if (!h || !editor.el.contains(h)) return;
        const w = editor.$wp && editor.$wp[0];
        if (w) w.scrollTo({ top: w.scrollTop + h.getBoundingClientRect().top - w.getBoundingClientRect().top - 24, behavior: 'smooth' });
        editor.selection.setAtStart(h); editor.selection.restore();
        return false;
      };
      return { _init() { editor.events.on('window.mouseup', jump, true); } };
    };
  }
  define('outlineAndToc', outlineAndToc, `.frx-toc{margin:0 0 16px;padding:14px 18px;border:1px solid #E3E7ED;border-radius:10px;background:#F6F8FA}
.frx-toc p{margin:0 0 6px}.frx-toc ul{margin:0!important;padding-left:18px!important}.frx-toc li.frx-toc-h3{margin-left:16px}.frx-toc a{cursor:pointer}`);
