/* ===== details.js. Word count and Document details, from Froala's counters and the document. ===== */
FroalaShell.module('details', ['runtime', 'core', 'title?', 'layers'], ({ runtime, core, title, layers }) => {
  const { $, esc, fmt } = runtime;
  /* Word count, from Froala's counters plus a few numbers read off the document. File, Details opens the same window as
     Document details, as in Google Docs: the name, when it was opened and last edited, then the size. */
  const wcLayer = $('#wc-dialog'), opened = new Date();
  let lastEdit = null;
  const clock = d => d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const openCount = async details => {
    const ed = await core.editor(), el = ed.el, words = ed.wordCounter.wordCount(), n = sel => fmt(el.querySelectorAll(sel).length);
    const size = [['Words', fmt(words)], ['Characters', fmt(ed.charCounter.count())], ['Paragraphs', n('p')], ['Headings', n('h1, h2, h3, h4')], ['Links', n('a[href]')], ['Images', n('img')], ['Reading time', core.readTime(words)]];
    const rows = details === true ? [['Name', esc((title && title.name()) || 'Untitled document')], ['Opened', clock(opened)], ['Last edited', lastEdit ? clock(lastEdit) : 'Not yet'], ...size.slice(0, 2), size[6]] : size;
    $('#wc-title').textContent = details === true ? 'Document details' : 'Word count';
    $('#wc-list').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
    layers.openLayer(wcLayer, $('#wc-close'));
  };
  $('#wc-close').addEventListener('click', () => layers.closeLayer(wcLayer));
  core.froalaEvents({ contentChanged() { lastEdit = new Date(); } });
  /* The host's own changes as the editor is built (the Demo's sample comments) are not the reader's edits. */
  core.hook('settled', (ed, { edited }) => { if (!edited) lastEdit = null; });
  return { openCount };
});
