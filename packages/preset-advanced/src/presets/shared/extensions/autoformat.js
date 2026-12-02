  /* Markdown habits while typing. "## " makes a heading, "- " a list, "[] " a checklist, "**x**" bold, "`x`" code. */
  function autoformat(FroalaEditor) {
    const BLOCKS = [
      [/^#$/, ed => ed.paragraphFormat.apply('H1')], [/^##$/, ed => ed.paragraphFormat.apply('H2')], [/^###$/, ed => ed.paragraphFormat.apply('H3')],
      [/^[-*]$/, ed => ed.lists.format('UL')], [/^1[.)]$/, ed => ed.lists.format('OL')], [/^>$/, ed => ed.quote.apply('increase')],
      [/^\[ ?\]$/, ed => FroalaEditor.COMMANDS.todoList && ed.commands.exec('todoList')]
    ];
    const MARKS = [[/\*\*([^*\s][^*]*)\*\*$/, 'strong'], [/(?:^|[^*])\*([^*\s][^*]*)\*$/, 'em'], [/(?:^|\s)_([^_\s][^_]*)_$/, 'em'], [/~~([^~]+)~~$/, 's'], [/`([^`]+)`$/, 'code']];
    FroalaEditor.DEFAULTS.autoformat = true;
    FroalaEditor.PLUGINS.autoformat = function (editor) {
      const caret = () => {
        const s = editor.win.getSelection(); if (!s.rangeCount) return null;
        const r = s.getRangeAt(0); return r.collapsed && r.startContainer.nodeType === 3 ? r : null;
      };
      const onKeyup = e => {
        if (!editor.opts.autoformat) return;
        const r = caret(); if (!r) return;
        const node = r.startContainer, before = node.textContent.slice(0, r.startOffset).replace(/\u00a0/g, ' ');
        const block = editor.selection.blocks()[0];
        if (e.key === ' ' && block) {
          /* The text from the start of the line to the caret, whatever spans it sits in. */
          const head = editor.doc.createRange(); head.setStart(block, 0); head.setEnd(node, r.startOffset);
          const typed = head.toString().replace(/\u00a0/g, ' ').replace(/\u200B/g, '');
          const rule = typed.endsWith(' ') && BLOCKS.find(([re]) => re.test(typed.slice(0, -1)));
          if (rule) {
            head.deleteContents(); if (!block.textContent) block.innerHTML = '<br>';
            editor.selection.setAtStart(block); editor.selection.restore();
            rule[1](editor); editor.undo.saveStep(); return;
          }
        }
        for (const [re, tag] of MARKS) {
          const m = before.match(re); if (!m) continue;
          const whole = m[0].replace(/^[^*_~`]/, ''), start = r.startOffset - whole.length;
          const rest = node.splitText(r.startOffset), marked = node.splitText(start);
          const el = editor.doc.createElement(tag); el.textContent = m[1]; marked.replaceWith(el);
          if (!rest.textContent) rest.textContent = '\u200B';
          const range = editor.doc.createRange(); range.setStart(rest, rest.textContent === '\u200B' ? 1 : 0); range.collapse(true);
          const s = editor.win.getSelection(); s.removeAllRanges(); s.addRange(range);
          editor.undo.saveStep(); return;
        }
      };
      /* "---" and Enter on an empty line becomes a horizontal rule. */
      const onKeydown = e => {
        if (e.key !== 'Enter' || !editor.opts.autoformat) return;
        const block = editor.selection.blocks()[0];
        if (block && block.tagName === 'P' && block.textContent.trim() === '---') {
          block.innerHTML = '<br>'; editor.selection.setAtStart(block); editor.selection.restore();
          editor.commands.insertHR(); editor.undo.saveStep(); return false;
        }
      };
      return { _init() { editor.events.on('keyup', onKeyup); editor.events.on('keydown', onKeydown, true); } };
    };
  }
  define('autoformat', autoformat);
