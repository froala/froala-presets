/* ===== documents.js. New, Open and Make a copy, which ask first when there are changes; comments on a selection; named versions. ===== */
FroalaShell.module('documents', ['core', 'title', 'layers'], ({ core, title, layers }) => {
  /* New, From template and Open replace the document. When it has changes since it was opened or started, the reader is asked
     first. The text and the title as they were then are kept to compare against (markClean, after each fresh document). */
  let cleanHTML = null, cleanTitle = '', freshDoc = true;
  const markClean = ed => { cleanHTML = ed.html.get(); cleanTitle = title.name(); freshDoc = false; };
  const dirty = ed => cleanHTML !== null && (ed.html.get() !== cleanHTML || title.name() !== cleanTitle);
  const DISCARD = { title: 'Discard your changes?', text: 'This document has changes, and this demo keeps no copy of it. Download it from the File menu first to keep it.', cancel: 'Keep editing' };
  const discardFirst = (ed, label, go) => { if (!ed || !dirty(ed)) return go(); layers.ask({ ...DISCARD, ok: label }, go); };
  /* A new document is a new editor, so no undo history, comment or version brings the old text back. Resetting Froala's
     undo is not enough: the collaboration plugin keeps its own history, out of reach, and the undo button follows it. */
  let afterBuild = null;
  const newDoc = ed => {
    core.calm(ed);
    /* The plugin drops an empty heading it finds at start-up, so the heading goes in once the editor is up. */
    core.docHTML = ''; core.seedComments = false; freshDoc = true; title.setTitle('Untitled document');
    core.run('reset');
    afterBuild = fresh => {
      fresh.html.set('<h1><br></h1>'); fresh.events.focus(); fresh.selection.setAtStart(fresh.el.firstElementChild); fresh.selection.restore();
      core.edited = true; core.count(); core.say('A new, empty document. Give it a heading to start the outline.');
    };
    return core.build(false);
  };
  /* Make a copy keeps the text and leaves the comments and the versions behind, as Google Docs does by default. */
  const makeCopy = ed => {
    core.calm(ed); core.docHTML = ed.html.get(); core.seedComments = false; freshDoc = true;
    const name = `Copy of ${title.name() || 'Untitled document'}`; title.setTitle(name);
    afterBuild = fresh => { fresh.events.focus(); core.edited = true; core.count(); core.say(`${name}. The copy has the text, without the comments or versions.`); };
    return core.build(false);
  };
  /* With changes made, the copy asks first, as New and Open do: it keeps the text, but this document's comments, versions and undo
     history stay behind, and the demo keeps nothing. */
  const copyFirst = ed => {
    if (!ed || !dirty(ed)) return makeCopy(ed);
    layers.ask({ title: 'Make a copy and leave this document?', text: 'The copy keeps the text. This document\'s changes, comments and versions are not kept, as this demo saves nothing. Download it from the File menu first to keep it.', ok: 'Make a copy', cancel: 'Keep editing' }, () => makeCopy(ed));
  };

  /* A comment hangs on text. With only a caret, the word under it is selected first; with nothing there, the reader is told. */
  const commentTarget = ed => {
    const sel = getSelection();
    if (sel.rangeCount && ed.el.contains(sel.anchorNode) && sel.isCollapsed && sel.modify) {
      sel.modify('move', 'backward', 'word'); sel.modify('extend', 'forward', 'word');
      while (/\s$/.test(sel.toString())) sel.modify('extend', 'backward', 'character');
    }
    if (sel.rangeCount && ed.el.contains(sel.anchorNode) && sel.toString().trim()) return true;
    core.say('Select the words you want to comment on, then add your comment.');
    return false;
  };
  /* Name current version asks for a name first, as Google Docs does, with the time as the suggestion, then saves it to the history.
     Just the name, no line of explanation (owner, 29 October). */
  const saveVersion = async () => {
    const ed = await core.editor(), n = new Date(), suggested = `Version at ${n.getHours()}.${String(n.getMinutes()).padStart(2, '0')}`;
    layers.ask({ title: 'Name current version', input: { label: 'Version name', value: suggested }, ok: 'Save', cancel: 'Cancel' }, async name => {
      const named = (name || '').trim() || suggested;
      await ed.collaborative.saveVersion(named);
      core.say(`Saved as ${named}. Version history in the File menu lists it.`);
    }, true);
  };
  /* After the rest has settled, a new document or a copy gets its first touch, and the text as it opened is what changes
     are measured against. */
  core.hook('settled', ed => { if (afterBuild) { const f = afterBuild; afterBuild = null; f(ed); } if (freshDoc) markClean(ed); }, 2);
  core.froalaEvents({ 'commands.before'(cmd) { if (cmd === 'collabAddComment' && !commentTarget(this)) return false; return undefined; } });
  core.expose({ newDocument: () => newDoc(core.heroEditor) });
  return { discardFirst, newDoc, copyFirst, saveVersion };
});
