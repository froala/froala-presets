  /* Checklists. Turn any bulleted list into a checklist, then click a box, or press Mod+Enter in an item, to tick it. */
  function todoLists(FroalaEditor) {
    const list = ed => { const b = ed.selection.blocks()[0]; return b && b.closest ? b.closest('ul') : null; };
    FroalaEditor.DefineIcon('todoList', { NAME: 'checklist', template: 'line', PATH: 'M3.5 7.25l2.25 2.25L10 5.25M3.5 15.25l2.25 2.25L10 13.25M13.5 8h7M13.5 16h7' });
    FroalaEditor.RegisterCommand('todoList', {
      title: 'Checklist', focus: true, undo: true, refreshAfterCallback: true,
      callback() {
        let ul = list(this);
        if (ul && ul.classList.contains('frx-todo')) { ul.classList.remove('frx-todo'); [...ul.children].forEach(li => li.removeAttribute('data-checked')); return; }
        if (!ul) { this.lists.format('UL'); ul = list(this); }
        if (ul) { ul.classList.add('frx-todo'); [...ul.children].forEach(li => { if (!li.dataset.checked) li.dataset.checked = 'false'; }); }
      },
      refresh($btn) { const ul = list(this); $btn.toggleClass('fr-active', !!ul && ul.classList.contains('frx-todo')); }
    });
    FroalaEditor.PLUGINS.todoLists = function (editor) {
      const tick = li => { li.dataset.checked = li.dataset.checked === 'true' ? 'false' : 'true'; editor.undo.saveStep(); editor.events.trigger('contentChanged'); };
      return {
        _init() {
          editor.events.on('click', e => {
            const li = e.target.closest && e.target.closest('ul.frx-todo > li');
            if (li && e.clientX - li.getBoundingClientRect().left <= 26) tick(li);
          });
          editor.events.on('keydown', e => {
            if (e.key !== 'Enter' || !(e.metaKey || e.ctrlKey)) return;
            const b = editor.selection.blocks()[0], li = b && b.closest && b.closest('ul.frx-todo > li');
            if (li) { tick(li); return false; }
          }, true);
        }
      };
    };
  }
  define('todoLists', todoLists, `ul.frx-todo{list-style:none!important;padding-left:4px!important}
ul.frx-todo>li{position:relative;padding-left:30px}
ul.frx-todo>li::before{content:"";position:absolute;left:0;top:.28em;width:16px;height:16px;border:1.5px solid #8A94A6;border-radius:4px;background:#fff;cursor:pointer}
ul.frx-todo>li[data-checked="true"]{color:#8A94A6;text-decoration:line-through}
ul.frx-todo>li[data-checked="true"]::before{border-color:#0098F7;background:#0098F7 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 8.5l2.5 2.5L12 5.5' fill='none' stroke='white' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E") center/14px no-repeat}`);
