/* ===== history.js. Version history as Google Docs reads it, on Froala's own views: the count, Show changes, Restore this version. ===== */
FroalaShell.module('versions', ['runtime', 'core', 'layers'], ({ runtime, core, layers }) => {
  const { $ } = runtime;
  /* Opens Froala's version history, from the title bar's clock, the File menu and the guided tour. */
  /* RELEASE CHECK: the versionControl command and its 'open' parameter. */
  const openHistory = async () => (await core.editor()).commands.exec('versionControl', ['open']);
  /* Froala heads Version history with "Total Edits: n", where n counts the saved versions and leaves out the current one, so two
     cards read as one edit however much was typed. The heading counts the versions the list shows instead. RELEASE CHECK,
     version history markup (.fr-vh-view__total, .fr-vh-card). */
  const versionCount = ed => {
    const box = ed.$box[0];
    const fix = () => {
      const t = box.querySelector('.fr-vh-view__total'), n = box.querySelectorAll('.fr-vh-view-root .fr-vh-card').length; if (!t || !n) return;
      const text = `${n} version${n === 1 ? '' : 's'}`; if (t.textContent !== text) t.textContent = text;
    };
    new MutationObserver(fix).observe(box, { childList: true, subtree: true, characterData: true, attributeFilter: ['data-total'] });
  };
  /* Froala's Compare sets a version against the current text, and offered itself on a version with nothing before it. It reads
     Show changes, as Google Docs names it, compares with the version before (versionFlow) and hides on the oldest version. Froala counts every word and every space as an edit, so one added sentence read 1 of 10 Edits and its label
     showed a quoted space. A change is a run of marks with no text between them, a word replaced is one change too: the count,
     the arrows, the highlight and the label go by changes. RELEASE CHECK, version compare markup (.fr-vh-card__compare,
     .fr-vh-diff-add, .fr-vh-diff-del, data-hunk-index, .fr-vh-compare__counter-text, data-action vh-next and vh-prev,
     .fr-vh-hunk-popup). */
  const compareChanges = ed => {
    const box = ed.$box[0];
    const groups = () => {
      const all = [...box.querySelectorAll('.fr-vh-compare-root :is(.fr-vh-diff-add, .fr-vh-diff-del)[data-hunk-index]')], out = [];
      all.forEach(h => {
        const g = out[out.length - 1], prev = g && g[g.length - 1];
        const joined = prev && prev.nextSibling === h; /* the very next node, so no unchanged text sits between them */
        if (joined) g.push(h); else out.push([h]);
      });
      return out;
    };
    const at = gs => gs.findIndex(g => g.some(h => h.classList.contains('fr-vh-hunk-active')));
    const text = (g, kind) => g.filter(h => h.classList.contains(`fr-vh-diff-${kind}`)).map(h => h.textContent).join('').replace(/\s+/g, ' ').trim();
    const paint = () => {
      const cards = [...box.querySelectorAll('.fr-vh-view-root .fr-vh-card')];
      box.querySelectorAll('.fr-vh-card__compare').forEach(b => {
        if (b.textContent !== 'Show changes') { b.textContent = 'Show changes'; b.title = 'Highlight what this version changed'; }
        /* The oldest version has nothing before it to show changes against (versionFlow). */
        const i = cards.indexOf(b.closest('.fr-vh-card')), none = i < 0 || i === cards.length - 1; if (b.hidden !== none) b.hidden = none;
      });
      const counter = box.querySelector('.fr-vh-compare__counter-text'); if (!counter) return;
      const gs = groups(), n = at(gs), words = gs.length ? `${Math.max(1, n + 1)} of ${gs.length} change${gs.length === 1 ? '' : 's'}` : 'No changes';
      if (counter.textContent !== words) counter.textContent = words;
      box.querySelectorAll('.ov-hunk-on').forEach(h => { if (!(gs[n] || []).includes(h)) h.classList.remove('ov-hunk-on'); });
      (gs[n] || []).forEach(h => h.classList.add('ov-hunk-on'));
      const pop = box.querySelector('.fr-vh-hunk-popup'); if (!pop || !gs[n]) return;
      const label = pop.querySelector('.fr-vh-hunk-popup__label'), body = pop.querySelector('.fr-vh-hunk-popup__text');
      const added = text(gs[n], 'add'), gone = text(gs[n], 'del');
      const [say, what] = added && gone ? ['Replaced', `“${gone}” with “${added}”`] : gone ? ['Deleted', `“${gone}”`] : ['Added', `“${added}”`];
      if (label && label.textContent !== say) label.textContent = say;
      if (body && body.textContent !== what) body.textContent = what;
    };
    let busy = false;
    const watch = new MutationObserver(() => { if (!busy) { busy = true; requestAnimationFrame(() => { paint(); watch.takeRecords(); busy = false; }); } });
    watch.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
    /* The arrows step by change: Froala's own steps by mark, so its arrow is pressed until the next change is reached. */
    box.addEventListener('click', e => {
      const btn = e.target.closest('[data-action="vh-next"], [data-action="vh-prev"]'); if (!btn || btn.dataset.stepping) return;
      const gs = groups(), n = at(gs); if (gs.length < 2) return;
      e.stopPropagation(); e.preventDefault();
      const to = (n + (btn.dataset.action === 'vh-next' ? 1 : -1) + gs.length) % gs.length;
      btn.dataset.stepping = '1';
      for (let i = 0; i < 200 && at(groups()) !== to; i++) btn.click();
      delete btn.dataset.stepping;
      /* Going back, Froala lands on the change's last mark; its first is where the change starts. */
      const g = groups()[to]; if (g && g.length > 1 && btn.dataset.action === 'vh-prev') for (let i = 0; i < g.length - 1; i++) { btn.dataset.stepping = '1'; btn.click(); delete btn.dataset.stepping; }
      paint();
    }, true);
    paint();
  };
  /* Version history as Google Docs reads it, on Froala's own views. Show changes marks what the selected version changed, so it
     compares the version with the one before it; Froala compares it with the current text. The selected saved version shows Restore
     this version on its card as well as in its menu, and either way the restore asks first and saves the text as it is now as a
     version, so a restore can be undone from the history; Froala restores at once and keeps nothing. RELEASE CHECK, version
     history markup (data-version-id, the '__current__' card, .fr-vh-card-active, .fr-vh-card__title, .fr-vh-card__menu,
     data-card-action="restore", .fr-vh-card__compare, .fr-vh-compare__target-wrap and its data-target-id, .fr-vh-view__back) and
     its newest first order. */
  const versionFlow = ed => {
    const box = ed.$box[0], cards = () => [...box.querySelectorAll('.fr-vh-view-root .fr-vh-card[data-version-id]')];
    const before = id => { const l = cards(), i = l.findIndex(x => x.dataset.versionId === id); return i >= 0 && l[i + 1] ? l[i + 1].dataset.versionId : null; };
    const title = card => ((card && card.querySelector('.fr-vh-card__title')) || {}).textContent || 'this version';
    let base = null;
    const restore = card => {
      const id = card.dataset.versionId, name = title(card);
      layers.ask({ title: 'Restore this version?', text: `The document goes back to ${name}. What it says now is saved as a version first, so you can come back to it.`, ok: 'Restore', cancel: 'Cancel' }, async () => {
        await ed.collaborative.saveVersion(`Before restoring ${name}`);
        await ed.collaborative.restoreVersion(id);
        const back = box.querySelector('.fr-vh-view__back'); if (back) back.click();
        core.say(`Restored ${name}. The text from before is in Version history as Before restoring ${name}.`);
      });
    };
    box.addEventListener('click', e => {
      const show = e.target.closest('.fr-vh-view-root .fr-vh-card__compare');
      if (show) { base = before(show.closest('.fr-vh-card').dataset.versionId); return; }
      const r = e.target.closest('.fr-vh-view-root [data-card-action="restore"], .ov-vh-restore');
      if (r) { e.preventDefault(); e.stopPropagation(); const menu = r.closest('.fr-vh-card__menu'); if (menu) menu.hidden = true; restore(r.closest('.fr-vh-card')); }
    }, true);
    const paint = () => {
      /* Froala's compare opens with the current text as its base; the version before the selected one takes its place. */
      if (base) { const t = box.querySelector(`.fr-vh-compare-root .fr-vh-compare__target-wrap[data-target-id="${window.CSS.escape(base)}"]`); if (t) { base = null; if (!t.querySelector('.fr-vh-card-active')) (t.querySelector('.fr-vh-card') || t).click(); } }
      cards().forEach(card => {
        const want = card.classList.contains('fr-vh-card-active') && card.dataset.versionId !== '__current__', btn = card.querySelector(':scope > .ov-vh-restore');
        if (want && !btn) card.insertAdjacentHTML('beforeend', '<button type="button" class="ov-vh-restore">Restore this version</button>'); else if (!want && btn) btn.remove();
      });
    };
    let busy = false;
    const watch = new MutationObserver(() => { if (!busy) { busy = true; requestAnimationFrame(() => { paint(); watch.takeRecords(); busy = false; }); } });
    watch.observe(box, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  };
  $('#btn-history').addEventListener('click', openHistory);
  core.hook('settled', ed => { versionCount(ed); compareChanges(ed); versionFlow(ed); });
  core.expose({ openHistory });
  return { openHistory };
});
