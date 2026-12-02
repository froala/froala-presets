/* ===== downloads.js. Downloads Froala does not ship, as text, HTML and Markdown, and Paste from the menu. ===== */
FroalaShell.module('downloads', ['runtime', 'core', 'title?'], ({ runtime, core, title }) => {
  const { esc, MAC, htmlToMd } = runtime;
  /* Downloads that Froala does not ship take a few lines each, from the editor's own HTML. */
  const fileName = ext => `${(title ? title.name() : '').trim().replace(/[^\p{L}\p{N}\- ]+/gu, '').replace(/\s+/g, '-').toLowerCase() || 'document'}.${ext}`;
  const download = (ext, type, body) => {
    const name = fileName(ext), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type })); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    core.say(`${name} is on its way to your downloads.`);
  };
  const DOWNLOADS = {
    txt: ed => download('txt', 'text/plain', ed.el.innerText.replace(/\u200B/g, '')),
    html: ed => download('html', 'text/html', `<!DOCTYPE html>\n<html lang="en">\n<head><meta charset="utf-8"><title>${esc(title ? title.name() : 'Document')}</title></head>\n<body>\n${ed.html.get()}\n</body>\n</html>\n`),
    md: ed => download('md', 'text/markdown', `${htmlToMd(ed.html.get())}\n`)
  };

  /* Paste from the menu. Browsers open the clipboard only after the visitor agrees. */
  const pasteFrom = async (ed, plain) => {
    try {
      if (!plain && navigator.clipboard.read) {
        const html = (await navigator.clipboard.read()).find(i => i.types.includes('text/html'));
        if (html) { ed.html.insert(await (await html.getType('text/html')).text(), true); return; }
      }
      ed.html.insert(esc(await navigator.clipboard.readText()).replace(/\n/g, '<br>'));
    } catch (e) { core.say(`The browser kept the clipboard closed. Press ${MAC ? '⌘' : 'Ctrl+'}V instead.`); }
  };
  core.froalaEvents({ 'commands.before'(cmd) { if (cmd === 'getPDF') this.opts.pdfFileName = fileName('pdf'); return undefined; } });
  return { fileName, DOWNLOADS, pasteFrom };
});
