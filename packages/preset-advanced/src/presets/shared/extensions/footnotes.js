  /* Footnotes, as Google Docs inserts them: a number at the caret and its note under a rule at the end of the document, with
     the caret in the note to type it. Numbers follow the order of the text, so moving or deleting a reference renumbers
     them all, and a note whose number is gone goes with it. Clicking a number goes to its note. */
  function footnotes(FroalaEditor) {
    FroalaEditor.DefineIcon('insertFootnote', { NAME: 'footnote', template: 'line', PATH: 'M4 7h10M4 12h10M4 17h6M17 4.5h2V10M16.5 10h3.5' });
    FroalaEditor.PLUGINS.footnotes = function (editor) {
      const list = () => editor.el.querySelector('.frx-footnotes ol');
      let busy = false;
      /* Numbers and notes in the order of the text; notes without a number leave, and so does the list once it is empty. */
      const renumber = () => {
        if (busy) return; busy = true;
        const refs = [...editor.el.querySelectorAll('sup.frx-fn-ref[data-fn]')].filter(r => !r.closest('.frx-footnotes'));
        const ol = list();
        if (ol) {
          const notes = new Map([...ol.querySelectorAll(':scope > li[data-fn]')].map(li => [li.dataset.fn, li]));
          refs.forEach((r, i) => { const a = r.querySelector('a'); if (a && a.textContent !== String(i + 1)) a.textContent = String(i + 1); });
          const live = new Set(refs.map(r => r.dataset.fn));
          notes.forEach((li, id) => { if (!live.has(id)) li.remove(); });
          /* The notes move only when their order differs from the numbers'. */
          const want = refs.map(r => notes.get(r.dataset.fn)).filter(Boolean);
          if (want.some((li, i) => ol.children[i] !== li)) want.forEach(li => ol.appendChild(li));
          if (!ol.children.length) ol.closest('.frx-footnotes').remove();
        }
        busy = false;
      };
      const insert = () => {
        const id = `fn${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
        editor.undo.saveStep();
        editor.html.insert(`<sup class="frx-fn-ref" data-fn="${id}" contenteditable="false"><a href="#${id}">0</a></sup>`);
        let ol = list();
        if (!ol) { editor.el.insertAdjacentHTML('beforeend', '<div class="frx-footnotes"><hr><ol></ol></div>'); ol = list(); }
        ol.insertAdjacentHTML('beforeend', `<li id="${id}" data-fn="${id}"><br></li>`);
        renumber();
        const li = editor.el.querySelector(`.frx-footnotes li[data-fn="${id}"]`);
        if (li) { li.scrollIntoView({ block: 'nearest' }); editor.selection.setAtStart(li); editor.selection.restore(); }
        editor.undo.saveStep(); editor.events.trigger('contentChanged');
        /* A page layout that moves the notes (the Advanced preset's Pages) brings the new one into view once it has moved it. */
        if (li) editor.events.trigger('footnotes.inserted', [li]);
      };
      /* A number goes to its note, inside the text's own frame, with the caret at the note's end. */
      const jump = e => {
        const a = e.target && e.target.closest && e.target.closest('sup.frx-fn-ref a');
        if (!a || !editor.el.contains(a)) return;
        const li = editor.el.querySelector(`.frx-footnotes li[data-fn="${a.parentElement.dataset.fn}"]`); if (!li) return;
        li.scrollIntoView({ block: 'center' }); editor.selection.setAtEnd(li); editor.selection.restore();
        e.preventDefault(); return false;
      };
      return {
        _init() {
          editor.events.on('contentChanged', renumber);
          editor.events.on('click', jump, true);
          editor.events.on('html.set', renumber);
        },
        insert, renumber
      };
    };
    FroalaEditor.RegisterCommand('insertFootnote', {
      title: 'Footnote', focus: true, undo: false, refreshAfterCallback: false,
      callback() { this.footnotes.insert(); }
    });
  }
  define('footnotes', footnotes, `.fr-element sup.frx-fn-ref{line-height:0;user-select:none}
.fr-element sup.frx-fn-ref a{padding:0 1px;font-weight:700;color:#0077C8;text-decoration:none;cursor:pointer}
.fr-element .frx-footnotes{margin-top:2em;font-size:.86em}
.fr-element .frx-footnotes hr{width:30%;margin:0 0 .6em;border:0;border-top:1px solid currentColor;opacity:.35}
.fr-element .frx-footnotes ol{margin:0;padding-left:1.6em}
.fr-element .frx-footnotes li{margin:.2em 0}
.dark-theme .fr-element sup.frx-fn-ref a{color:#4DB8FF}`);
