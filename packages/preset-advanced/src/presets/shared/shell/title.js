/* ===== title.js. The document's name in the title bar (#doc-title): click it and type. Other modules read it with name(). ===== */
FroalaShell.module('title', ['core'], ({ core }) => {
  const titleEl = core.studio.querySelector('#doc-title');
  /* Document name. Click it and type, as in any online document. Enter keeps the new name, Escape puts the old one back. */
  const fitTitle = () => { if (!window.CSS.supports('field-sizing', 'content')) titleEl.size = Math.max(6, titleEl.value.length + 1); };
  let titleWas = titleEl.value;
  const renameStart = () => { titleEl.focus(); titleEl.select(); };
  const renameEnd = keep => {
    const name = titleEl.value.replace(/\s+/g, ' ').trim();
    titleEl.value = keep && name ? name : titleWas; fitTitle();
    if (titleEl.value !== titleWas) { core.edited = true; titleWas = titleEl.value; core.say(`Renamed to ${titleEl.value}.`); }
  };
  const setTitle = name => { titleEl.value = titleWas = name; fitTitle(); };
  titleEl.addEventListener('focus', () => { titleWas = titleEl.value; });
  titleEl.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); renameEnd(e.key === 'Enter'); titleEl.blur(); } });
  titleEl.addEventListener('input', fitTitle);
  titleEl.addEventListener('blur', () => renameEnd(true));
  fitTitle();
  const name = () => titleEl.value;
  return { setTitle, renameStart, name };
});
