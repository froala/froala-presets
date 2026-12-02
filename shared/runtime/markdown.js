/* ===== markdown.js. Froala's Markdown view shows Markdown source, and Froala does not write it from rich text, so htmlToMd does; showMarkdown puts it in the pane. ===== */
const htmlToMd = src => {
  const box = document.createElement('div'); box.innerHTML = src;
  const inline = n => [...n.childNodes].map(c => {
    if (c.nodeType === 3) return c.textContent.replace(/\s+/g, ' ');
    if (c.nodeType !== 1) return '';
    const t = c.tagName, s = inline(c);
    if (t === 'STRONG' || t === 'B') return s.trim() ? `**${s.trim()}**` : '';
    if (t === 'EM' || t === 'I') return s.trim() ? `*${s.trim()}*` : '';
    if (t === 'CODE') return '`' + c.textContent + '`';
    if (t === 'A') return `[${s.trim()}](${c.getAttribute('href') || ''})`;
    return s;
  }).join('');
  const out = [];
  [...box.children].forEach(el => {
    const t = el.tagName;
    if (/^H[1-6]$/.test(t)) out.push('#'.repeat(+t[1]) + ' ' + inline(el).trim());
    else if (t === 'UL' || t === 'OL') [...el.children].forEach((li, i) => out.push((t === 'OL' ? `${i + 1}. ` : '- ') + inline(li).trim()));
    else if (t === 'BLOCKQUOTE') out.push('> ' + inline(el).trim());
    else if (t === 'TABLE') { const rows = [...el.rows].map(r => [...r.cells].map(c => inline(c).trim())); if (rows.length) { out.push(`| ${rows[0].join(' | ')} |`, `|${rows[0].map(() => ' --- ').join('|')}|`); rows.slice(1).forEach(r => out.push(`| ${r.join(' | ')} |`)); } }
    else if (t === 'HR') out.push('---');
    else if (t === 'PRE') out.push('```', el.textContent.trim(), '```');
    else { const s = inline(el).trim(); if (s) out.push(s); else return; }
    out.push('');
  });
  return out.join('\n').trim();
};
const showMarkdown = (ed, md) => {
  ed.markdown.setMarkdown(md);
  /* The plugin collapses blank lines in the source pane, so show one paragraph per line.
     RELEASE CHECK, this writes into the plugin's own pane. Retest the Markdown preset after an update. */
  const pane = ed.$box[0].querySelector('.fr-markdown-editor');
  if (pane) pane.innerHTML = md.split('\n').map(l => l ? '<p>' + l.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</p>' : '<p><br></p>').join('');
};
