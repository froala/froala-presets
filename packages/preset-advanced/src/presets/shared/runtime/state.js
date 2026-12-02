/* ===== state.js. What state an editor is in, for the menus' checks and the views a module leaves: is.html(ed) and the rest.
   A predicate on a plugin the editor does not have answers false. ===== */
/* A state Froala keeps on its toolbar button only, such as Track changes. RELEASE CHECK: data-cmd and fr-active on its buttons. */
const btnOn = (ed, cmd) => { const b = ed.$tb && ed.$tb[0] && ed.$tb[0].querySelector(`[data-cmd="${cmd}"]`); return !!b && b.classList.contains('fr-active'); };
const block = ed => ed.selection.blocks()[0];
const is = Object.freeze({
  html: ed => !!(ed.codeView && ed.codeView.isActive()), markdown: ed => !!(ed.markdown && ed.markdown.isEnabled()),
  trackChanges: ed => btnOn(ed, 'trackChanges'), blocks: ed => ed.el.classList.contains('frx-show-blocks'),
  mode: m => ed => { try { return ed.collaborative.getMode() === m; } catch (e) { return m === 'editing'; } },
  panel: state => ed => { try { return ed.collaborative.getPanelState() === state; } catch (e) { return false; } },
  tag: tag => ed => { const b = block(ed); return !!b && b.tagName === tag; }
});
