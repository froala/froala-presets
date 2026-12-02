/* ===== core.js. The window and the editor in it: the window's elements and state, the status line, the events the host
   listens to, building Froala from the preset's options, the theme, the counts, a failed load, and the instance the host
   drives. It names no feature. A feature plugs in through these, as it starts:

     core.froalaOptions(FE => ({...}))  Froala options, over the preset's (preset.editor)
     core.froalaEvents({ name() {} })   Froala events; several handlers of one event run in the order their modules started, and
                                        the first that returns false stops the rest and cancels the event
     core.hook(step, fn, order)         a step: register(FE) once Froala has loaded, before an editor is made; initialized(ed);
                                     settled(ed, { edited }) a moment later, after the host's built event; counted(ed) when
                                     the counts change; calm(ed) back to a clean window; reset() before a new document;
                                     destroying(ed) before the editor is replaced or the window destroyed. Hooks run in the order their modules
                                        started, a higher order after the rest (1, then 2).
     core.expose(methods, state)        methods for the instance the host gets from FroalaShell.mount, and what state() reports
     core.signal, core.track(x)         for what a feature starts outside its own elements: a listener on window, document or
                                        the host's elements takes { signal: core.signal }, and track(x) keeps an observer (or a
                                        function) for destroy, which disconnects (or calls) it

   The window's parts are found by id inside options.root (#studio by default): #studio-body for the document,
   #studio-toolbar for the toolbar, .studio-main for the height, #ov-tip for the status line, #ov-words, #ov-chars and
   #ov-read for the counts, and #tpl-doc for the sample document. Each may be missing; what needs it then stays off.

   What the host may pass besides its adapters, for an app that runs the preset (the package's mount, packages/preset-advanced):
     FroalaEditor       its own FroalaEditor, with the plugins it imported; nothing then loads from the CDN (runtime/loader.js)
     editor, key        Froala options over everything else, or a function of FroalaEditor that returns them, and the license key;
                        their events run after the preset's own, and collabConfig adds to the preset's
     libs               where the helper libraries come from (runtime/loader.js, LIBS)
     cdn                false loads nothing from a CDN: Froala must be the host's, and a library libs does not name stays off
     googleFonts        false keeps the preset's Google fonts from loading
     froalaDefaults     options the preset sets that this host leaves to Froala's default (the package: attribution)
     extensionCss       false when the page has the extensions' CSS from a style sheet already (the package's styles.css)
   The Demo passes none of them. ===== */
FroalaShell.module('core', ['runtime', 'preset', 'adapters', 'options'], ({ runtime, preset, adapters, options }) => {
  const { $, $$, fmt, is } = runtime;
  const studio = options.root || $('#studio'), studioBody = $('#studio-body', studio), tipEl = $('#ov-tip', studio), tpl = $('#tpl-doc', studio);
  /* The document the window opens with: the host's, or the preset's sample from the window's template. */
  const SAMPLE = typeof adapters.document === 'string' ? adapters.document : tpl ? tpl.innerHTML.trim() : '';
  const O = { theme: 'light', zoom: 1, fit: false };
  let heroEditor = null, docHTML = SAMPLE, edited = false, ready = null, tipTimer = 0, mdSeed = null, FE = null;
  /* The preset's Google fonts, unless the host turns them off. */
  const googleFonts = options.googleFonts === false ? null : preset.googleFonts;
  /* Comment highlights come off the HTML and their text stays (a rebuild, print). Each mark or span carrying data-comment-id
     goes with its own close tag, found by pairing the tags of its name, so nested comments and styled text inside one keep
     their shape; a pattern up to the first close tag left the inner comment, or stretched a colour over the following text. */
  const unmarkComments = html => {
    const tags = /<(\/?)(mark|span)\b[^>]*>/gi, open = []; let out = '', from = 0;
    for (let m; (m = tags.exec(html));) {
      const name = m[2].toLowerCase(), cut = () => { out += html.slice(from, m.index); from = tags.lastIndex; };
      if (!m[1]) { const drop = /\sdata-comment-id="/.test(m[0]); open.push({ name, drop }); if (drop) cut(); continue; }
      let i = open.length - 1; while (i >= 0 && open[i].name !== name) i--;
      if (i >= 0 && open.splice(i, 1)[0].drop) cut();
    }
    return out + html.slice(from);
  };
  const say = (msg, ms = 7000) => { if (!tipEl) return; tipEl.textContent = msg; tipEl.classList.add('on'); clearTimeout(tipTimer); tipTimer = setTimeout(() => tipEl.classList.remove('on'), ms); };
  /* Events for the host (built, theme, and the ones features add, such as level): instance.on subscribes to them. */
  const LISTENERS = {};
  const on = (name, fn) => { (LISTENERS[name] = LISTENERS[name] || []).push(fn); };
  const emit = (name, ...args) => (LISTENERS[name] || []).forEach(fn => fn(...args));
  /* What features plug in (the header above). */
  const HOOKS = {}, OPTIONS = [], EVENTS = [], STATES = [];
  /* Everything started outside the window's own elements ends with destroy (the header above). */
  const life = new AbortController(), signal = life.signal, tracked = [];
  const track = x => { tracked.push(x); return x; };
  const hook = (step, fn, order = 0) => { (HOOKS[step] = HOOKS[step] || []).push({ fn, order: +order }); };
  const run = (step, ...args) => [...(HOOKS[step] || [])].sort((a, b) => a.order - b.order).forEach(h => h.fn(...args));
  const froalaOptions = fn => { OPTIONS.push(fn); };
  const froalaEvents = map => { EVENTS.push(map); };
  const readTime = words => `${Math.max(1, Math.round(words / 200))} min read`;
  const selectIn = (ed, el, collapse) => {
    ed.el.focus({ preventScroll: true });
    const r = document.createRange(); r.selectNodeContents(el); if (collapse) r.collapse(false);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r);
  };
  const caretEnd = (ed, el) => selectIn(ed, el, true);
  /* The same buttons at every width. Froala's smaller toolbars regroup the buttons into its own More groups, in another order, at
     widths of the browser window rather than of the editor. The preset's rows, then its extra groups (toolbar.extra). */
  const toolbars = () => { const row = [...preset.toolbar.rows, ...(preset.toolbar.extra || [])]; return { toolbarButtons: row, toolbarButtonsMD: row, toolbarButtonsSM: row, toolbarButtonsXS: row }; };
  const loadFonts = () => { const href = googleFonts; if (href && !document.querySelector(`link[href="${href}"]`)) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href; document.head.appendChild(l); } };
  const text = (sel, t) => { const el = $(sel, studio); if (el) el.textContent = t; };
  /* Counts follow the text, from Froala's own word and character counters, and features that count (the outline, pages) follow. */
  const count = () => {
    /* An editor being replaced, by New document for one, has no counters left. A preset counts what its plugins count. */
    const ed = heroEditor; if (!ed || !(ed.wordCounter || ed.charCounter)) return;
    if (ed.wordCounter) { const words = ed.wordCounter.wordCount(); text('#ov-words', `${fmt(words)} words`); text('#ov-read', readTime(words)); }
    if (ed.charCounter) text('#ov-chars', `${fmt(ed.charCounter.count())} characters`);
    run('counted', ed);
  };
  let countTimer = 0;
  const countSoon = () => { clearTimeout(countTimer); countTimer = setTimeout(count, 120); };

  /* Comments, suggestions and versions live in the collaboration plugin's memory, so every build starts empty. The built
     event says whether a build holds the sample document, which the Demo seeds with comments and a first version (demo.js);
     a copy or a new document does not. */
  let seedComments = true;
  /* Comments start closed: the right rail's Comments button opens them (rail.js). */
  const placePanel = ed => {
    const c = ed.collaborative; if (!c || !c.setPanelState) return;
    try { c.setPanelState('hidden'); } catch (e) { /* no panel yet */ }
  };

  /* Froala fixes for the whole page, once (compat.js): Esc closes Froala's own windows too, such as Insert Code Snippet; its
     markup's names; focus by pointer; hints under a still pointer; taps in popups. */
  FroalaCompat.escapeClosesWindows(signal); FroalaCompat.ariaMarkup(); FroalaCompat.pointerFocus(signal); FroalaCompat.scrollHints(signal); FroalaCompat.popupTaps(signal);

  /* Undo stops at the text as the reader first touched it (FroalaCompat.undoFloor, compat.js). The first press of a key
     or a pointer anywhere in the window, or in what the host names as options.activity (the Demo's stage, with its guided
     tour), comes before any change the reader makes. */
  let touchUndo = () => {};
  ['pointerdown', 'keydown', 'paste'].forEach(t => (options.activity || studio).addEventListener(t, () => touchUndo(), { capture: true, signal }));
  addEventListener('drop', () => touchUndo(), { capture: true, signal });

  /* Froala scrolls its own wrapper only when it knows the height, otherwise it scrolls the page to follow the caret. A window
     with a .studio-main gives the editor its height; one without lets the editor grow with its text.
     RELEASE CHECK: size.refresh reads ed.opts.height again, set here after the editor is built. */
  const docHeight = () => { const main = $('.studio-main', studio); return main ? Math.max(320, main.clientHeight) : undefined; };
  const fitHeight = () => { const ed = heroEditor, h = docHeight(); if (!ed || h === undefined) return; ed.opts.height = h; if (ed.size && ed.size.refresh) ed.size.refresh(); };
  addEventListener('resize', () => requestAnimationFrame(fitHeight), { signal });

  /* A dropdown opens with its current choice in view. Froala scrolls the list by its own item height, which the fonts' own
     faces change, so the font list opened on Arial, its first entry, with Arial half cut off. The choice is shown whole.
     RELEASE CHECK, dropdown markup: .fr-dropdown.fr-active on the open button, its menu as the button's next sibling,
     .fr-dropdown-wrapper and .fr-dropdown-content inside it, and .fr-command.fr-active on the choice. */
  const keepChoice = ed => { const tb = ed.$tb[0]; track(new MutationObserver(ms => ms.forEach(m => {
    /* While a dropdown is open, Froala's bubble over a selection stays hidden, as it does for the menus (window.css). */
    document.documentElement.classList.toggle('dd-open', !!tb.querySelector('.fr-dropdown.fr-active'));
    const b = m.target; if (!b.classList || !b.classList.contains('fr-dropdown') || !b.classList.contains('fr-active')) return;
    requestAnimationFrame(() => {
      const menu = b.nextElementSibling; if (!menu) return;
      const sc = [menu, $('.fr-dropdown-wrapper', menu), $('.fr-dropdown-content', menu)].find(e => e && e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY)); if (!sc) return;
      const on = $('.fr-command.fr-active', menu), box = sc.getBoundingClientRect();
      if (!on) { sc.scrollTop = 0; return; }
      const r = on.getBoundingClientRect();
      if (r.top < box.top + 6) sc.scrollTop -= box.top + 6 - r.top; else if (r.bottom > box.bottom - 6) sc.scrollTop += r.bottom - box.bottom + 6;
    });
  }))).observe(tb, { subtree: true, attributes: true, attributeFilter: ['class'] }); };
  /* A command leaves the page where it was, as Google Docs does. Bigger text pushes the end of a selection down, and the
     browser would scroll the whole page to keep it in view; the text's own frame may still scroll. A popup that brings the
     caret into view moves the page on purpose (showCaret, popups.js), and that move stays. */
  let pageAt = null, pageMoved = 0;
  const keepPage = () => {
    if (pageAt === null) return; const y = pageAt, moved = pageMoved; pageAt = null;
    const back = () => { if (moved === pageMoved && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' }); };
    back(); requestAnimationFrame(back); setTimeout(back, 120);
  };
  /* Inline styles replace one another, as paragraph styles do (paragraphMultipleStyles), so picking one takes the others off. */
  const clearInline = (ed, keep) => Object.keys(ed.opts.inlineClasses || {}).forEach(c => { if (c !== keep && ed.format.is('span', { class: c })) ed.format.remove('span', { class: c }); });
  const inlineOnly = (ed, cls) => { clearInline(ed, cls); ed.inlineClass.apply(cls); };
  /* The collaboration plugin's modes, Editing, Suggesting and Viewing, with what the status line says (preset.modes). */
  const setMode = (ed, m) => { try { ed.collaborative.setMode(m); if (preset.modes && preset.modes[m]) say(preset.modes[m][2]); } catch (e) { /* no collaboration plugin */ } };
  let wordScroll = null;
  const keepScroll = () => { if (!wordScroll) return; const [x, y] = wordScroll; [0, 80, 300].forEach(t => setTimeout(() => scrollTo(x, y), t)); };
  /* What the host hands the editor, as Froala options: the people mentions offer, the signed-in user, the AI model, the
     document's variables. With no AI adapter the chat answers that no model is connected. */
  const adapted = () => ({
    mentionPeople: () => (adapters.people ? adapters.people.list().map(([, name, title]) => [name, title]) : []),
    aiAssistRequest: (adapters.ai && adapters.ai.request) || (async () => ({ answer: (preset.strings && preset.strings.noModel) || 'No AI model is connected to this editor yet.' })),
    ...(preset.variables ? { variables: preset.variables } : {})
  });
  const user = () => adapters.user || { id: 'you', name: 'You', role: 'editor' };
  /* Froala events: the core's own first, then each feature's, in the order the modules started. */
  const merged = (own, host) => {
    const all = {};
    [own, ...EVENTS, host || {}].forEach(map => Object.entries(map).forEach(([k, fn]) => (all[k] = all[k] || []).push(fn)));
    return Object.fromEntries(Object.entries(all).map(([k, fns]) => [k, fns.length === 1 ? fns[0] : function (...a) {
      for (const fn of fns) { const out = fn.apply(this, a); if (out === false) return false; }
      return undefined;
    }]));
  };
  /* Builds the editor: on load, for New and Make a copy, and when a feature asks. Themes change it in place, so comments and
     versions survive. */
  const build = (keep = true) => {
    if (heroEditor) { if (keep) docHTML = heroEditor.html.get(); run('destroying', heroEditor); heroEditor.destroy(); heroEditor = null; }
    docHTML = unmarkComments(docHTML);
    /* The plugin keeps suggested edits in memory too, so a rebuild takes the text back to before them: what was suggested goes,
       what was suggested for deletion stays. RELEASE CHECK: the ins and del marks are the collaborative plugin's. */
    docHTML = docHTML.replace(/<ins\b[^>]*data-suggestion-id="[^"]*"[^>]*>[\s\S]*?<\/ins>/g, '').replace(/<del\b[^>]*data-suggestion-id="[^"]*"[^>]*>([\s\S]*?)<\/del>/g, '$1');
    studio.classList.toggle('theme-dark', O.theme === 'dark'); studio.classList.remove('primed');
    const old = $('#studio-doc', studioBody); if (old) old.remove();
    const host = document.createElement('div'); host.id = 'studio-doc'; host.className = 'doc'; host.innerHTML = docHTML; studioBody.prepend(host);
    loadFonts();
    const attempt = runtime.load(preset.froala, { FroalaEditor: options.FroalaEditor, libs: options.libs, cdn: options.cdn }).then(loaded => new Promise(res => {
      if (signal.aborted) { res(null); return; } /* the window was destroyed while Froala loaded */
      if (!host.isConnected) { ready.then(res); return; } /* a newer build replaced this one while Froala loaded */
      FE = loaded;
      FroalaExtensions.install(FE, preset.extensions, { css: options.extensionCss !== false }); run('register', FE);
      const skel = $('.tb-skel', studio); if (skel) skel.remove();
      const base = preset.editor(FE);
      (options.froalaDefaults || []).forEach(k => { delete base[k]; });
      /* The host's own options and its key go over everything, its events after the preset's. */
      const { events: hostEvents, ...given } = (typeof options.editor === 'function' ? options.editor(FE) : options.editor) || {};
      heroEditor = new FE(host, Object.assign({}, base, adapted(), {
        height: docHeight(), toolbarContainer: $('#studio-toolbar', studio) ? '#studio-toolbar' : base.toolbarContainer,
        collabConfig: Object.assign({}, base.collabConfig, { user: user() }), zoom: O.fit ? 'fit' : O.zoom
      }, ...OPTIONS.map(fn => fn(FE)), {
        events: merged({
          initialized() {
            this.el.addEventListener('load', countSoon, true); /* an image that loads moves the page ends */
            track(new ResizeObserver(countSoon)).observe(this.$wp[0]); /* and the frame's width moves the pages across */
            runtime.prefetch(); keepChoice(this);
            run('initialized', this);
            loadedOK(); FroalaCompat.pasteInert(this); FroalaCompat.popupsFollow(this); touchUndo = FroalaCompat.undoFloor(this); FroalaCompat.shortcuts(this); FroalaCompat.primeLabels(this); FroalaCompat.dropdownNames(this);
            FroalaCompat.toolbarTab(this, (preset.strings && preset.strings.toolbar) || 'Formatting'); FroalaCompat.popupBackEsc(this); FroalaCompat.editingArea(this, (preset.strings && preset.strings.text) || 'Document content'); FroalaCompat.historyView(this);
            studio.classList.add('primed');
            setTimeout(() => { if (signal.aborted) return; const was = edited, sample = seedComments; seedComments = true; emit('built', this, { sample }); placePanel(this); FroalaCompat.primeLabels(this); edited = was; count(); run('settled', this, { edited: was }); }, 60);
            count(); res(this);
          },
          contentChanged() { edited = true; countSoon(); },
          'zoom.changed'(z, fit) { O.zoom = z; O.fit = fit; countSoon(); },
          'commands.before'(cmd, param) {
            pageAt = studio.classList.contains('is-full') ? null : scrollY;
            if (cmd === 'inlineClass') clearInline(this, param);
            if (cmd === 'markdown' && this.markdown && !this.markdown.isEnabled()) mdSeed = this.html.get();
            /* The Word picker focuses a file field at the end of the page, and the browser scrolls to it. The page goes back where it was. */
            if (cmd === 'import_from_word') { wordScroll = [scrollX, scrollY]; addEventListener('focus', keepScroll, { once: true, signal }); }
          },
          'word.afterImport'() { keepScroll(); if (this.$wp) this.$wp[0].scrollTop = 0; },
          'commands.after'(cmd) {
            keepPage();
            if (cmd === 'markdown' && mdSeed !== null && this.markdown.isEnabled()) { try { runtime.showMarkdown(this, runtime.htmlToMd(mdSeed)); } catch (e) { /* keeps the empty pane */ } }
            if (cmd === 'markdown') mdSeed = null;
          }
        }, hostEvents)
      }, toolbars(), O.theme === 'dark' ? { theme: 'dark' } : {}, given, given.collabConfig ? { collabConfig: Object.assign({}, base.collabConfig, { user: user() }, given.collabConfig) } : {},
      options.key ? { key: options.key } : {}));
    }));
    attempt.catch(() => { if (ready === attempt) ready = null; loadFailed(); });
    return (ready = attempt);
  };
  /* Froala itself did not arrive (offline, a blocked CDN). The document stays readable as it was, the toolbar's place says
     what happened and offers a fresh try (any menu starts one too), and the status line counts the text on screen. */
  const loadFailed = () => {
    studio.classList.add('load-failed');
    const bar = $('#studio-toolbar', studio), skel = bar && $('.tb-skel', bar); if (skel) skel.hidden = true;
    let note = bar && $('.tb-fail', bar);
    if (bar && !note) {
      note = document.createElement('div'); note.className = 'tb-fail'; note.setAttribute('role', 'alert');
      note.innerHTML = '<span></span><button type="button" class="tb-retry">Try again</button>'; bar.prepend(note);
      $('.tb-retry', note).addEventListener('click', () => { $('span', note).textContent = 'Loading the editor'; $('.tb-retry', note).disabled = true; editor(); });
    }
    if (note) { $('span', note).textContent = 'The editor could not load. Check the connection, then try again.'; $('.tb-retry', note).disabled = false; }
    const doc = $('#studio-doc', studio), words = doc ? (doc.innerText.match(/\S+/g) || []).length : 0;
    text('#ov-words', `${fmt(words)} words`); text('#ov-chars', `${fmt(doc ? doc.innerText.replace(/\n/g, '').length : 0)} characters`); text('#ov-read', readTime(words));
  };
  const loadedOK = () => {
    studio.classList.remove('load-failed'); const note = $('.tb-fail', studio); if (note) note.remove();
    /* An extra that did not download leaves out its own buttons; the reader hears which. */
    const list = runtime.missing().join(', ').replace(/, ([^,]*)$/, ' and $1');
    if (list) say(`${list[0].toUpperCase()}${list.slice(1)} did not load, so their buttons are left out. Reload the page to try again.`, 12000);
  };
  /* Losing the connection. Editing goes on, and the status line says what waits for the network (preset.strings.offline). */
  addEventListener('offline', () => say((preset.strings && preset.strings.offline) || 'You are offline. Editing still works.', 12000), { signal });
  addEventListener('online', () => say('Back online.', 4000), { signal });
  /* The editor, built once. Clicks during the first load wait for that build instead of starting another. A destroyed window
     builds none. */
  const editor = () => (signal.aborted ? Promise.resolve(null) : ready || build(true));

  /* The theme switches in place, so comments and versions survive. Froala keys its dark styles off the dark-theme class.
     RELEASE CHECK: Froala reads ed.opts.theme as it builds a popup or window later, and dark-theme on the box, the toolbar,
     .fr-popup, .fr-modal and .fr-tooltip is all its dark look needs. */
  const setTheme = t => {
    if (t === O.theme) return;
    O.theme = t; emit('theme', t); studio.classList.toggle('theme-dark', t === 'dark');
    const ed = heroEditor; if (!ed) return;
    ed.opts.theme = t === 'dark' ? 'dark' : null;
    [ed.$box && ed.$box[0], ed.$tb && ed.$tb[0], ...$$('.fr-popup, .fr-modal, .fr-tooltip')].forEach(el => el && el.classList.toggle('dark-theme', t === 'dark'));
  };

  /* Back to a clean window, with no popup, side view or layer open: before a guided tour step, a new document or a copy.
     RELEASE CHECK: Froala's buttons found by their text (Cancel or Close in an open .fr-popup, Cancel in .fr-collab-panel, Back),
     and .fr-ai-chat-panel-visible without --collapsed for an open chat. */
  const labelOf = el => (el.textContent || el.getAttribute('title') || el.getAttribute('aria-label') || '').trim();
  const calm = ed => {
    $$('.fr-popup.fr-active').forEach(pp => { const x = [...pp.querySelectorAll('button, .fr-command')].find(b => /^(cancel|close)$/i.test(labelOf(b))); if (x) x.click(); });
    if (ed.popups && ed.popups.hideAll) ed.popups.hideAll();
    /* Froala's own Cancel and Back, never a link in the document that happens to read Back. */
    const box = ed.$box[0], press = (sel, label) => { const b = [...box.querySelectorAll(sel)].find(x => x.offsetParent && !ed.el.contains(x) && x.textContent.trim() === label); if (b) b.click(); };
    press('.fr-collab-panel button', 'Cancel'); press('button, [role="button"], a', 'Back');
    /* An open chat folds back to the rail; the folded one counts as visible too, and the command would open it (tour, slash step). */
    if (box.querySelector('.fr-ai-chat-panel-visible:not(.fr-ai-chat-panel--collapsed)')) ed.commands.exec('aiChatAssistant');
    run('calm', ed);
    if (is.html(ed)) ed.commands.exec('html');
    if (is.markdown(ed)) ed.commands.exec('markdown');
  };

  /* The window goes away: the editor is destroyed, every listener and observer the modules started outside their own elements
     ends (signal, track), the timers stop and the root is emptied, so the host can mount again on the same element. */
  const destroy = () => {
    if (signal.aborted) return;
    if (heroEditor) { run('destroying', heroEditor); heroEditor.destroy(); heroEditor = null; }
    life.abort(); tracked.splice(0).forEach(x => (typeof x === 'function' ? x() : x.disconnect()));
    clearTimeout(tipTimer); clearTimeout(countTimer); ready = null;
    document.documentElement.classList.remove('dd-open');
    studio.replaceChildren(); emit('destroyed');
  };

  /* The instance FroalaShell.mount hands the host, the way a host application drives a preset (plans/presets-platform-plan.md,
     Task 4). Features add their own methods and state (expose). */
  const instance = {
    /* The editor, built on first use, and the one there is now. */
    ready: () => editor(), editor: () => heroEditor, on,
    state: () => Object.assign({ theme: O.theme }, ...STATES.map(fn => fn())),
    setTheme, setMode: m => heroEditor && setMode(heroEditor, m), calm: () => heroEditor && calm(heroEditor),
    select: (el, collapse) => heroEditor && selectIn(heroEditor, el, collapse), say, destroy,
    /* The preset's toolbar rows, as Install exports them where the preset says how (preset.install), and the Froala version. */
    preset: () => Object.assign({ rows: { main: preset.toolbar.rows, extra: preset.toolbar.extra || [] } }, preset.install, { froala: runtime.V })
  };
  const expose = (methods, state) => { Object.assign(instance, methods); if (state) STATES.push(state); };

  return {
    studio, studioBody, O, say, emit, on, hook, run, froalaOptions, froalaEvents, expose, instance, readTime, selectIn, caretEnd, unmarkComments, signal, track,
    count, countSoon, build, editor, setTheme, setMode, calm, fitHeight, keepPage, inlineOnly,
    get heroEditor() { return heroEditor; }, get docHTML() { return docHTML; }, set docHTML(v) { docHTML = v; },
    /* The FroalaEditor in use, the host's or the one the CDN gave, once it has loaded; the preset's Google fonts or null. */
    get FE() { return FE; }, googleFonts,
    get edited() { return edited; }, set edited(v) { edited = v; }, get seedComments() { return seedComments; }, set seedComments(v) { seedComments = v; },
    get pageAt() { return pageAt; }, set pageAt(v) { pageAt = v; }, get pageMoved() { return pageMoved; }, set pageMoved(v) { pageMoved = v; },
    get wordScroll() { return wordScroll; }, set wordScroll(v) { wordScroll = v; },
    /* The window builds its editor once every module has started, so every feature's hooks are in place. */
    started: () => { build(false); }
  };
});
