/* ===== rail.js. The right rail: the AI chat folded to it, Comments with the open count and Variables, one panel at a time. ===== */
FroalaShell.module('rail', ['runtime', 'core', 'icons', 'variables?', 'adapters'], ({ runtime, core, icons, variables, adapters }) => {
  const { $, esc } = runtime;
  /* AI chat. The scripted answers and the quick actions' questions live in demo-ai.js, Froala's aiAssistRequest hook. */
  /* Quick actions sit under the welcome note, then follow the conversation as small pills, so another one is a click away. */
  const ACTIONS = (adapters.ai && adapters.ai.actions) || [];
  const aiQuick = () => `<div class="ai-quick" role="group" aria-label="Quick actions"><p class="ai-quick-h"><span class="aq-first">Try one</span><span class="aq-next">Try another</span></p>${ACTIONS.map((a, n) => `<button type="button" class="ai-quick-btn" data-q="${n}">${icons.ICON(a.i)}<span>${esc(a.t)}</span></button>`).join('')}</div>`;
  /* Folded, a click anywhere on the rail opens the chat, as its sparkle does; Comments and Variables keep their own clicks.
     RELEASE CHECK, AI chat rail markup (.fr-ai-chat-panel--collapsed, .fr-ai-chat-panel__rail, .fr-ai-chat-panel__rail-expand). */
  const railOpens = ed => ed.$box[0].addEventListener('click', e => {
    const rail = e.target.closest('.fr-ai-chat-panel--collapsed .fr-ai-chat-panel__rail');
    if (rail && !e.target.closest('.fr-ai-chat-panel__rail-expand, .ov-rail-comments')) rail.querySelector('.fr-ai-chat-panel__rail-expand').click();
  });
  /* After the first answer only three show, the ones not tried yet. Froala's Insert on a rewrite reads Apply, as it replaces the text.
     RELEASE CHECK: .fr-ai-chat-diff-insert-btn, found by its text Insert; the chat's .fr-ai-chat-transcript, .fr-ai-chat-message and
     .fr-ai-chat-chip--selection; aiChatAssistant.removeContextSource('selection') and aiChatAssistant.sendMessage. */
  const quickActions = ed => {
    const box = ed.$box[0], used = new Set();
    const put = () => {
      box.querySelectorAll('.fr-ai-chat-diff-insert-btn').forEach(b => { if (b.textContent.trim() === 'Insert') b.textContent = 'Apply'; });
      const tr = box.querySelector('.fr-ai-chat-transcript'); if (!tr) return;
      let q = tr.querySelector(':scope > .ai-quick'); if (!q) { tr.insertAdjacentHTML('beforeend', aiQuick()); q = tr.lastElementChild; } else if (tr.lastElementChild !== q) tr.appendChild(q);
      const talk = !!tr.querySelector('.fr-ai-chat-message'); if (used.size >= ACTIONS.length) used.clear();
      let shown = 0; q.querySelectorAll('.ai-quick-btn').forEach(b => { const hide = talk && (used.has(+b.dataset.q) || shown >= 3); if (!hide) shown++; if (b.hidden !== hide) b.hidden = hide; });
    };
    new MutationObserver(put).observe(box, { childList: true, subtree: true }); put();
    /* Quick actions are about the whole document, so a selection attached as context is let go first. */
    box.addEventListener('click', e => {
      const b = e.target.closest('.ai-quick-btn'); if (!b) return;
      if (box.querySelector('.fr-ai-chat-chip--selection')) try { ed.aiChatAssistant.removeContextSource('selection'); } catch (err) { /* nothing attached */ }
      used.add(+b.dataset.q); ed.aiChatAssistant.sendMessage(ACTIONS[+b.dataset.q].q);
    });
  };
  /* The chat starts folded to the right rail, so the page has the room (the owner's call, 27 October): it opens from the rail, and
     in All features from the menus and the toolbar. Phones show no rail. RELEASE CHECK: .fr-ai-chat-panel-visible, the open
     panel's .fr-ai-chat-panel__collapse-btn and aiChatAssistant.togglePanel. */
  const aiOpen = ed => !!ed.$box[0].querySelector('.fr-ai-chat-panel-visible');
  const foldAI = ed => {
    if (!ed || !ed.aiChatAssistant || core.studio.classList.contains('rail-off') || core.studio.offsetWidth < 768) return;
    if (!aiOpen(ed)) ed.aiChatAssistant.togglePanel();
    const box = ed.$box[0], fold = box.querySelector('.fr-ai-chat-panel:not(.fr-ai-chat-panel--collapsed) .fr-ai-chat-panel__collapse-btn'); if (fold) fold.click();
    rightRail(ed);
  };
  /* AI chat from the toolbar, the menus or the guided tour opens the folded chat, and folds an open one back to the rail, where
     Froala's toggle would hide the rail with it. RELEASE CHECK: the aiChatAssistant command's callback. */
  const chatCommand = FE => {
    const c = FE.COMMANDS.aiChatAssistant; if (!c || c.railAware) return;
    const run = c.callback; c.railAware = true;
    c.callback = function (...a) {
      const ai = this.$box && this.$box[0].querySelector('.fr-ai-chat-panel');
      if (ai && core.studio.contains(this.el) && ai.classList.contains('fr-ai-chat-panel-visible')) {
        const b = ai.querySelector(ai.classList.contains('fr-ai-chat-panel--collapsed') ? '.fr-ai-chat-panel__rail-expand' : '.fr-ai-chat-panel__collapse-btn'); if (b) { b.click(); return undefined; }
      }
      return run.apply(this, a);
    };
  };
  /* The right rail, as Google Docs' side panel strip: the folded AI chat, under it Comments with the count of open comments, then
     Variables. One
     panel opens at a time beside the page, and folding or hiding one returns it to the rail. Froala's own comments rail (the panel's
     collapsed state) is not used: it was a second strip that appeared beside the first. */
  const rightRail = ed => {
    const box = ed.$box[0], ai = box.querySelector('.fr-ai-chat-panel'), rail = ai && ai.querySelector('.fr-ai-chat-panel__rail'), collab = ed.collaborative;
    if (!rail || !collab || rail.querySelector('.ov-rail-comments')) return;
    /* Froala's folded chat shows a panel icon that opens it and, under it, its AI mark on a blue tile that read as a pressed
       button. The mark becomes the opening button's own icon, grey at rest like Comments beside it, and the tile goes.
       RELEASE CHECK, AI chat rail markup (.fr-ai-chat-panel__rail-expand, .fr-ai-chat-panel__rail-badge). */
    const expand = rail.querySelector('.fr-ai-chat-panel__rail-expand'), mark = rail.querySelector('.fr-ai-chat-panel__rail-badge svg');
    if (expand && mark) { expand.replaceChildren(mark.cloneNode(true)); expand.classList.add('ov-rail-ai'); }
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'ov-rail-comments'; btn.title = 'Comments';
    btn.innerHTML = `${icons.ICON('comment')}<span class="ov-rail-count" aria-hidden="true"></span>`; rail.appendChild(btn);
    /* Variables under Comments, as Google Docs lists its side panels (variables.js). */
    const vars = document.createElement('button'); vars.type = 'button'; vars.className = 'ov-rail-vars'; vars.title = 'Variables'; vars.setAttribute('aria-label', 'Variables');
    if (variables) {
      vars.innerHTML = $('.vr-head svg', variables.VARS).outerHTML; rail.appendChild(vars); /* the panel's own mark; the panel may be out of the page */
      vars.addEventListener('click', e => { e.stopPropagation(); if (variables.VARS.hidden) variables.openVariables(); else variables.closeVariables(); });
      variables.railVars();
    }
    const state = () => { try { return collab.getPanelState(); } catch (e) { return 'hidden'; } };
    const aiState = () => !ai.classList.contains('fr-ai-chat-panel-visible') ? 'off' : ai.classList.contains('fr-ai-chat-panel--collapsed') ? 'folded' : 'wide';
    const foldChat = () => { const f = ai.querySelector('.fr-ai-chat-panel__collapse-btn'); if (f && aiState() === 'wide') f.click(); };
    const paint = () => {
      const n = new Set([...ed.el.querySelectorAll('[data-comment-id]')].map(m => m.dataset.commentId)).size, open = state() === 'expanded';
      btn.querySelector('.ov-rail-count').textContent = n || ''; btn.setAttribute('aria-label', n ? `Comments, ${n} open` : 'Comments');
      btn.setAttribute('aria-pressed', String(open)); btn.classList.toggle('on', open);
      if (expand) { const wide = aiState() === 'wide'; expand.setAttribute('aria-pressed', String(wide)); expand.classList.toggle('on', wide); }
    };
    /* The open chat keeps the rail beside it (styles/window.css), where its sparkle folds it, as Comments and Variables close from
       theirs. Froala's own handler on that button would only open it again, so the click stops on the rail on its way down. */
    rail.addEventListener('click', e => { if (aiState() === 'wide' && e.target.closest('.ov-rail-ai')) { e.stopPropagation(); foldChat(); } }, true);
    btn.addEventListener('click', e => { e.stopPropagation(); if (state() === 'expanded') collab.setPanelState('hidden'); else { foldChat(); if (variables) variables.closeVariables(); collab.setPanelState('expanded'); } });
    let was = { ai: aiState(), c: state() };
    new MutationObserver(() => {
      const now = { ai: aiState(), c: state() };
      if (now.c === 'collapsed') { collab.setPanelState('hidden'); now.c = 'hidden'; }
      /* Froala hides the chat outright for its own reasons: its dock when the comments open (dockPanel coexistence, RELEASE CHECK), Viewing
         mode, the version history. Here it stays, folded, as the rail; only Simple closes it, and the history view keeps the box to itself.
         RELEASE CHECK: .fr-vh-view-active and .fr-vh-compare-active on the box, and collaborative.getPanelState's 'collapsed'. */
      const viewing = box.classList.contains('fr-vh-view-active') || box.classList.contains('fr-vh-compare-active');
      if (now.ai === 'off' && !core.studio.classList.contains('rail-off') && !viewing && core.studio.offsetWidth >= 768) { ai.classList.add('fr-ai-chat-panel-visible', 'fr-ai-chat-panel--collapsed'); now.ai = 'folded'; }
      /* One panel at a time: the chat opening wide or Comments opening puts Variables away. */
      if ((now.ai === 'wide' && was.ai !== 'wide') || (now.c === 'expanded' && was.c !== 'expanded')) { if (variables) variables.closeVariables(); }
      if (now.ai === 'wide' && was.ai !== 'wide' && now.c === 'expanded') { collab.setPanelState('hidden'); now.c = 'hidden'; }
      else if (now.c === 'expanded' && was.c !== 'expanded' && now.ai === 'wide') { foldChat(); now.ai = 'folded'; }
      was = now; paint();
    }).observe(box, { attributes: true, attributeFilter: ['class'], subtree: true });
    new MutationObserver(paint).observe(ed.el, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-comment-id'] });
    paint();
  };

  const commentsPanel = async state => { (await core.editor()).collaborative.setPanelState(state); };
  $('#panel-open').addEventListener('click', () => commentsPanel('expanded'));
  core.hook('register', chatCommand);
  core.hook('settled', ed => { quickActions(ed); railOpens(ed); foldAI(ed); }, 1);
  return { commentsPanel, aiOpen, foldAI };
});
