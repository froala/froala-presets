/* ===== labels.js. Froala's own words in the preset's names and case, the preset's keys, and their hints in the tooltips.

   preset.words.names maps a Froala string to the preset's name for it ('Font family' reads Font); every other string reads in
   sentence case, but for the words in preset.words.keep and the signed-in user's name (adapters.user). They reach Froala as
   the language en_docs, which the preset's options pick. preset.words.keys lists the keys the preset adds, as [key code,
   value, shift, alt, letter]; Froala runs a shortcut's command without its value, so they arrive as docsKey and run below.
   RELEASE CHECK: a Froala update can add Title Case strings; they are lowered on their own, names need adding to keep.
   SHORTCUTS_MAP and its key format ('^' Shift, '@' Alt, then the key code) are Froala internals. ===== */
FroalaShell.module('labels', ['core', 'preset', 'adapters'], ({ core, preset, adapters }) => {
  const { names: DOCS_NAMES, keys: DOCS_KEYS } = preset.words;
  const KEEP = new Set([...preset.words.keep, ...String((adapters.user && adapters.user.name) || '').split(/\s+/).filter(Boolean)]);
  /* A word that starts a sentence keeps its capital. */
  const sentence = t => { const s = t.replace(/(\s)([A-Z][a-z']+)\b/g, (m, sp, w, at, all) => KEEP.has(w) || /[.!?:]$/.test(all.slice(0, at)) ? m : sp + w.toLowerCase()); return DOCS_NAMES[s] || s; };
  const docsWords = FE => {
    FE.LANGUAGE = FE.LANGUAGE || {};
    if (!FE.LANGUAGE.en_docs) FE.LANGUAGE.en_docs = { direction: 'ltr', translation: new Proxy({}, { get: (o, k) => typeof k === 'string' ? sentence(k) : undefined }) };
  };
  const docsKeys = FE => {
    if (FE.COMMANDS.docsKey) return;
    [83, 68, 80, 77].forEach(k => delete FE.SHORTCUTS_MAP[k]);
    FE.RegisterShortcut(88, 'strikeThrough', null, 'X', true, false);
    FE.RegisterShortcut(77, 'collabAddComment', null, 'M', false, true);
    FE.RegisterCommand('docsKey', { title: 'Shortcut', undo: true, callback() {} });
    DOCS_KEYS.forEach(([code, val, shift, alt, letter]) => FE.RegisterShortcut(code, 'docsKey', val, letter, shift, alt));
  };
  /* Tooltips name Google Docs' keys, as Froala's own do (Bold (⌘B)). Froala hints only the keys it runs itself, and the ones above
     run as docsKey, so their buttons and menu items get the hint here. RELEASE CHECK: helpers.isMac, and data-cmd, data-param1 and
     .fr-options on the toolbar's buttons. */
  const docsHints = ed => {
    const mac = ed.helpers.isMac();
    DOCS_KEYS.forEach(([, val, shift, alt, letter]) => {
      const hint = mac ? `⌘${shift ? '⇧' : ''}${alt ? '⌥' : ''}${letter}` : `Ctrl+${shift ? 'Shift+' : ''}${alt ? 'Alt+' : ''}${letter}`;
      const sel = /^(N|H\d)$/.test(val) ? `[data-cmd="paragraphFormat"][data-param1="${val}"]` : ['left', 'center', 'right', 'justify'].includes(val) ? `[data-cmd="align"][data-param1$="${val}"]` : `[data-cmd="${val}"]:not(.fr-options, [data-param1])`;
      ed.$tb[0].querySelectorAll(sel).forEach(b => { if (b.title && !/\)$/.test(b.title)) b.title = `${b.title} (${hint})`; });
    });
  };
  /* RELEASE CHECK: findReplace.showPopup, and the COMMANDS lookup by command name, on the FroalaEditor in use (core.FE, the host's
     or the CDN's). */
  const docsKey = (ed, v) => {
    if (/^(N|H\d)$/.test(v)) ed.paragraphFormat.apply(v);
    else if (['left', 'center', 'right', 'justify'].includes(v)) ed.align.apply(v);
    else if (v === 'replace') { if (ed.findReplace) ed.findReplace.showPopup(); }
    else if (v === 'save') core.say((preset.strings && preset.strings.save) || 'Nothing to save. Your changes stay while this page is open.');
    else if (core.FE && core.FE.COMMANDS[v]) ed.commands.exec(v);
    if (v !== 'replace' && v !== 'save') ed.undo.saveStep();
  };
  core.hook('register', FE => { docsWords(FE); docsKeys(FE); });
  core.hook('initialized', docsHints);
  core.froalaEvents({ shortcut(e, cmd, val) { if (cmd !== 'docsKey') return undefined; e.preventDefault(); docsKey(this, val); return false; } });
  return { sentence, docsKey };
});
