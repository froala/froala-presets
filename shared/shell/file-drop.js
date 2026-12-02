/* ===== file-drop.js. Files dropped from outside the browser: images and videos at the drop point, Word files opened. ===== */
FroalaShell.module('fileDrop', ['core', 'runtime'], ({ core, runtime }) => {
  /* Drop files from outside the browser anywhere on the window. Images and videos land where they are dropped, or at the caret
     when dropped beside the page, and a Word file opens as the document. A drag that starts on this page carries no new files,
     so moving an image inside the text never opens the drop zone. The AI chat keeps its own drop, for adding context files.
     A Word file waits for the plugin's library (mammoth) as the toolbar's Import does, so the first drop works too
     (runtime.lib; plans/site-hardening-plan.md, S13).
     RELEASE CHECK: .fr-ai-chat-panel, the chat's own drop target, and importFromWord.import and video.upload, which take a file. */
  let dragInside = false, dragDepth = 0;
  const signal = core.signal;
  addEventListener('dragstart', () => { dragInside = true; }, { capture: true, signal });
  addEventListener('dragend', () => { dragInside = false; }, { capture: true, signal });
  const outsideFiles = e => !dragInside && !!e.dataTransfer && [...e.dataTransfer.types].includes('Files') && !(e.target.closest && e.target.closest('.fr-ai-chat-panel'));
  core.studio.insertAdjacentHTML('beforeend', '<div class="studio-drop" aria-hidden="true"><p><b>Drop to add it to the document</b><span>Images, videos and Word files</span></p></div>');
  const endDrag = () => { dragDepth = 0; core.studio.classList.remove('dropping'); };
  core.studio.addEventListener('dragenter', e => { if (!outsideFiles(e)) return; dragDepth++; core.studio.classList.add('dropping'); }, true);
  core.studio.addEventListener('dragover', e => { if (!outsideFiles(e)) { if (core.studio.classList.contains('dropping') && e.target.closest('.fr-ai-chat-panel')) endDrag(); return; } e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }, true);
  core.studio.addEventListener('dragleave', e => { if (core.studio.classList.contains('dropping') && --dragDepth <= 0) endDrag(); }, true);
  addEventListener('drop', endDrag, { signal }); addEventListener('dragend', endDrag, { signal });
  const isWord = f => /\.docx$/i.test(f.name), isImage = f => /^image\//.test(f.type), isVideo = f => /^video\//.test(f.type);
  core.studio.addEventListener('drop', e => {
    if (!outsideFiles(e)) return;
    e.preventDefault(); e.stopPropagation(); endDrag();
    const ed = core.heroEditor, files = [...e.dataTransfer.files]; if (!ed || !files.length) return;
    const word = files.find(isWord), images = files.filter(isImage), videos = files.filter(isVideo), skipped = files.length - images.length - videos.length - (word ? 1 : 0);
    if (word) { core.wordScroll = [scrollX, scrollY]; core.say(`Opening ${word.name}.`); runtime.lib('import_from_word', ed, () => ed.importFromWord.import(word)); return; }
    const at = document.caretRangeFromPoint && document.caretRangeFromPoint(e.clientX, e.clientY);
    ed.events.focus();
    if (at && ed.el.contains(at.startContainer)) { const sel = getSelection(); sel.removeAllRanges(); sel.addRange(at); } else ed.selection.setAtEnd(ed.el);
    ed.selection.restore();
    if (images.length) ed.image.upload(images);
    videos.forEach(v => ed.video.upload([v]));
    if (skipped) core.say(skipped === files.length ? 'Drop an image, a video or a Word file.' : 'Added what this editor can take. Images, videos and Word files work here.');
  }, true);
});
