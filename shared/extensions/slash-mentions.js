  /* Slash commands and mentions. "/" on an empty line opens a block menu, "@" suggests people from the mentionPeople option:
     [name, detail] rows, or a function that returns them. */
  function slashAndMentions(FroalaEditor) {
    const BLOCKS = [
      ['Heading 1', 'Big section title', ed => ed.paragraphFormat.apply('H1')], ['Heading 2', 'Medium section title', ed => ed.paragraphFormat.apply('H2')],
      ['Heading 3', 'Small section title', ed => ed.paragraphFormat.apply('H3')], ['Bulleted list', 'A simple list', ed => ed.lists.format('UL')],
      ['Numbered list', 'Steps in order', ed => ed.lists.format('OL')], ['Checklist', 'Tasks to tick off', ed => ed.commands.exec('todoList'), 'todoList'],
      ['Quote', 'Call out a line', ed => ed.quote.apply('increase')], ['Table', 'Rows and columns', ed => ed.commands.exec('insertTable'), 'insertTable'],
      ['Image', 'Upload or link', ed => ed.commands.exec('insertImage'), 'insertImage'], ['Code block', 'Monospaced, highlighted', ed => ed.commands.exec('codeSnippet'), 'codeSnippet'],
      ['Divider', 'A horizontal line', ed => ed.commands.insertHR()], ['Page break', 'Start a new page', ed => ed.commands.exec('pageBreak'), 'pageBreak'],
      ['Table of contents', 'Links to every heading', ed => ed.commands.exec('insertToc'), 'insertToc']
    ];
    Object.assign(FroalaEditor.DEFAULTS, { slashCommands: true, mentions: true, mentionPeople: [] });
    FroalaEditor.PLUGINS.slashAndMentions = function (editor) {
      let menu = null, open = null, items = [], at = 0;
      const ctx = () => {
        const s = editor.win.getSelection(); if (!s.rangeCount) return null;
        const r = s.getRangeAt(0); if (!r.collapsed || r.startContainer.nodeType !== 3) return null;
        const before = r.startContainer.textContent.slice(0, r.startOffset), block = editor.selection.blocks()[0];
        const slash = block && block.textContent.replace(/\u200B/g, '') === before.replace(/\u200B/g, '') && before.replace(/\u200B/g, '').match(/^\/([\w ]{0,20})$/);
        const mention = before.match(/(?:^|\s)@([\w]{0,20})$/);
        if (slash && editor.opts.slashCommands) return { kind: 'slash', q: slash[1].toLowerCase(), r, len: slash[0].length };
        if (mention && editor.opts.mentions) return { kind: 'at', q: mention[1].toLowerCase(), r, len: mention[1].length + 1 };
        return null;
      };
      /* The text keeps focus, so it points screen readers at the highlighted option. */
      const optionId = i => `frx-suggest-${editor.id}-${i}`;
      const close = () => { if (menu) menu.hidden = true; open = null; ['aria-activedescendant', 'aria-controls', 'aria-autocomplete'].forEach(a => editor.el.removeAttribute(a)); };
      const paint = () => {
        menu.innerHTML = items.map((it, i) => `<div class="frx-suggest-item${i === at ? ' on' : ''}" id="${optionId(i)}" role="option" aria-selected="${i === at}" data-i="${i}"><b>${it[0]}</b><span>${it[1]}</span></div>`).join('') || '<div class="frx-suggest-none">No match</div>';
        if (items.length) editor.el.setAttribute('aria-activedescendant', optionId(at)); else editor.el.removeAttribute('aria-activedescendant');
      };
      const show = c => {
        /* People are read on every keystroke, so someone the host adds can be mentioned at once. */
        items = (c.kind === 'slash' ? BLOCKS.filter(b => !b[3] || FroalaEditor.COMMANDS[b[3]]) : listOf(editor.opts.mentionPeople)).filter(it => it[0].toLowerCase().includes(c.q)).slice(0, 8);
        at = Math.min(at, Math.max(0, items.length - 1)); open = c;
        menu.setAttribute('aria-label', c.kind === 'slash' ? 'Insert a block' : 'Mention someone');
        menu.classList.toggle('dark-theme', editor.opts.theme === 'dark');
        menu.hidden = false; paint();
        /* Placed against whatever holds the list, which is the page unless the editor sits in a positioned box. */
        const box = c.r.getBoundingClientRect(), host = menu.offsetParent, hr = host && host !== document.body ? host.getBoundingClientRect() : { left: -scrollX, top: -scrollY };
        const sx = host && host !== document.body ? host.scrollLeft : 0, sy = host && host !== document.body ? host.scrollTop : 0;
        /* Under the line, as tall as the screen allows and scrolling inside; above it only when not even three choices fit below. */
        menu.style.maxHeight = ''; const full = menu.offsetHeight, below = innerHeight - 8 - (box.bottom + 6), above = box.top - 6 - 8;
        const up = below < Math.min(full, 120) && above > below, h = Math.min(full, up ? above : below);
        menu.style.maxHeight = h < full ? `${Math.max(64, Math.floor(h))}px` : '';
        menu.style.left = `${Math.round(box.left - hr.left + sx)}px`; menu.style.top = `${Math.round((up ? box.top - 6 - menu.offsetHeight : box.bottom + 6) - hr.top + sy)}px`;
        editor.el.setAttribute('aria-controls', menu.id); editor.el.setAttribute('aria-autocomplete', 'list');
      };
      const pick = i => {
        const it = items[i], c = open; if (!it || !c) return close();
        const node = c.r.startContainer, end = c.r.startOffset;
        node.textContent = node.textContent.slice(0, end - c.len) + node.textContent.slice(end);
        const range = editor.doc.createRange(); range.setStart(node, end - c.len); range.collapse(true);
        const s = editor.win.getSelection(); s.removeAllRanges(); s.addRange(range); close();
        if (c.kind === 'at') editor.html.insert(`<span class="frx-mention" contenteditable="false" data-user="${it[0].toLowerCase().replace(/\s+/g, '-')}">@${it[0]}</span>&nbsp;`);
        else { if (!node.textContent) node.parentNode.innerHTML = '<br>'; it[2](editor); }
        editor.undo.saveStep();
      };
      const onKeyup = e => { if (['ArrowUp', 'ArrowDown', 'Enter', 'Escape', 'Tab'].includes(e.key)) return; const c = ctx(); if (c) { if (!open) at = 0; show(c); } else close(); };
      const onKeydown = e => {
        if (!open) return;
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { at = (at + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % Math.max(1, items.length); paint(); return false; }
        if ((e.key === 'Enter' || e.key === 'Tab') && !items.length) { close(); return; }
        if (e.key === 'Enter' || e.key === 'Tab') { pick(at); return false; }
        if (e.key === 'Escape') { close(); return false; }
      };
      return {
        _init() {
          menu = document.createElement('div'); menu.className = 'frx-suggest'; menu.id = `frx-suggest-${editor.id}`; menu.setAttribute('role', 'listbox'); menu.hidden = true;
          menu.addEventListener('mousedown', e => { e.preventDefault(); const el = e.target.closest('[data-i]'); if (el) pick(+el.dataset.i); });
          /* In the landmark that holds the editor, so the list is part of the page around it. */
          (editor.$box[0].closest('main, [role="main"], dialog, [role="dialog"], aside') || document.body).appendChild(menu);
          editor.events.on('keyup', onKeyup); editor.events.on('keydown', onKeydown, true);
          editor.events.on('blur', close); editor.events.on('destroy', () => menu.remove());
        },
        /* Lets a button open the menu, for example from the guided tour. */
        start(kind) {
          /* A mention starts a word, so after a letter or a full stop it gets a space first. */
          const sel = editor.win.getSelection(), r = sel.rangeCount && sel.getRangeAt(0);
          const prev = r && r.startContainer.nodeType === 3 ? r.startContainer.textContent.slice(0, r.startOffset).slice(-1) : '';
          editor.html.insert(kind === 'at' ? (prev && !/\s/.test(prev) ? ' @' : '@') : '/'); const c = ctx(); if (c) { at = 0; show(c); }
        }
      };
    };
  }
  define('slashAndMentions', slashAndMentions, `.frx-suggest{position:absolute;z-index:9999;min-width:240px;max-height:320px;overflow:auto;padding:6px;border-radius:12px;background:#fff;box-shadow:0 22px 48px -18px rgb(15 30 60/.35),0 0 0 1px #E3E7ED;font:14px/1.3 Nunito,system-ui,sans-serif}
.frx-suggest-item{display:grid;gap:2px;padding:8px 10px;border-radius:8px;cursor:pointer}
.frx-suggest-item b{color:#11161D;font-weight:700}.frx-suggest-item span{color:#5B6270;font-size:12.5px}
.frx-suggest-item.on,.frx-suggest-item:hover{background:rgb(0 152 247/.1)}
.frx-suggest-none{padding:8px 10px;color:#5B6270}
.frx-mention{padding:1px 6px;border-radius:6px;background:rgb(0 152 247/.12);color:#0067B0;font-weight:700;white-space:nowrap}
.frx-suggest.dark-theme{background:#23272F;box-shadow:0 22px 48px -18px rgb(0 0 0/.6),0 0 0 1px #323844}
.frx-suggest.dark-theme .frx-suggest-item b{color:#E6E9EF}.frx-suggest.dark-theme .frx-suggest-item span,.frx-suggest.dark-theme .frx-suggest-none{color:#A7AEBB}
.frx-suggest.dark-theme .frx-suggest-item.on,.frx-suggest.dark-theme .frx-suggest-item:hover{background:rgb(77 184 255/.16)}`);
