/* ===== case.js. Format, Capitalization: change case on the selected text, keeping its formatting. ===== */
FroalaShell.module('textCase', ['core'], ({ core }) => {
  /* Change case on the selected text, keeping its formatting. Title and sentence case look at the whole selection. */
  const CASES = {
    upper: t => t.toUpperCase(), lower: t => t.toLowerCase(),
    /* An apostrophe starts a word only as an opening quote, not inside one (it's, O'neil's). */
    title: t => t.toLowerCase().replace(/(^|[\s(\["]|(?<![\p{L}\p{N}])')(\p{L})/gu, (m, a, b) => a + b.toUpperCase()),
    sentence: t => t.toLowerCase().replace(/(^\s*|[.!?]\s+)(\p{L})/gu, (m, a, b) => a + b.toUpperCase())
  };
  const changeCase = (ed, how) => {
    const r = ed.selection.ranges(0);
    if (!r || r.collapsed) { core.say('Select the text whose case you want to change.'); return; }
    const root = r.commonAncestorContainer.nodeType === 3 ? r.commonAncestorContainer.parentNode : r.commonAncestorContainer;
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), parts = [];
    while (walk.nextNode()) { const n = walk.currentNode; if (r.intersectsNode(n)) parts.push([n, n === r.startContainer ? r.startOffset : 0, n === r.endContainer ? r.endOffset : n.length]); }
    const whole = parts.map(([n, a, b]) => n.textContent.slice(a, b)).join(''), next = CASES[how](whole);
    if (next.length !== whole.length) return;
    ed.undo.saveStep();
    let at = 0;
    parts.forEach(([n, a, b]) => { const len = b - a; n.textContent = n.textContent.slice(0, a) + next.slice(at, at + len) + n.textContent.slice(b); at += len; });
    const sel = getSelection(), [first] = parts, last = parts[parts.length - 1];
    sel.removeAllRanges(); const nr = document.createRange(); nr.setStart(first[0], first[1]); nr.setEnd(last[0], last[2]); sel.addRange(nr);
    ed.undo.saveStep(); ed.events.trigger('contentChanged');
  };
  return { changeCase };
});
