  /* ===== Compat, layer 3 of plans/presets-platform-plan.md: workarounds for Froala bugs and rough edges, one function
     each, in their own script scope. Each says what Froala does and the version it was seen in. tools/qa/overview.js
     checks that each one works, and, with the page opened as ?compat-off=<name>, that Froala's behaviour is still there
     without it: when that second check fails, Froala has fixed the bug and the workaround can go (MAINTAINING.md, Compat).
     popup-back-esc shows only in the Features live editor, so tools/qa/a11y.js checks that one.
     The Demo and the Features live editor build this file in; the home page carries a copy for its live editors, which
     tools/release_check.py keeps identical. The once-per-page functions may be called again and do nothing.

     Three more live in the home page's demo engine (site/index.html), which the home page's live demo shares, so they
     stay there: pdf-capture (html2canvas shifts the PDF capture by the page scroll; getPDF in LIBS), image-popup (Files
     Manager drops Advanced Edit from the image popup; loadExtras) and tui-icons (TOAST UI's icon sprites cannot be drawn
     across domains; inlineIcons). ===== */
  const OFF = new Set((new URLSearchParams(location.search).get('compat-off') || '').split(',').filter(Boolean));
  const on = name => !OFF.has(name);
  /* Runs fix on every element that matches sel, now and whenever Froala adds one: popups, windows and panels are built when
     they first open. One observer serves every shim, for nodes in or holding Froala's markup only (S14). */
  const WATCH = []; let watching = null;
  const froalas = n => n.nodeType === 1 && (!!n.closest('[class*="fr-"]') || !!n.querySelector('[class*="fr-"]'));
  const watch = (sel, fix) => {
    const run = (el, w) => { if (el.nodeType !== 1) return; if (el.matches(w[0])) w[1](el); el.querySelectorAll(w[0]).forEach(w[1]); };
    const w = [sel, fix]; WATCH.push(w); run(document.body, w);
    if (!watching) (watching = new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (froalas(n)) WATCH.forEach(x => run(n, x)); })))).observe(document.body, { childList: true, subtree: true });
  };
  /* The once-per-page fixes below end with signal, a preset window's, and may start again for the next (S14). */
  const until = (signal, off) => { if (signal) signal.addEventListener('abort', off, { once: true }); };

  /* paste-inert. RELEASE CHECK, Froala 5.6. Froala builds pasted HTML in the page's own document while it cleans it, so event
     handlers in the clipboard run during the paste (an image's onerror, a details element's ontoggle, a video source's
     onerror), though none stays in the text. A page can put such HTML on the clipboard of anyone who copies from it. Pasted and
     dropped HTML is first read in an inert document (DOMParser), which loads and runs nothing, and loses its scripts, every
     on* attribute and every javascript: address before Froala sees it. */
  const HOSTILE = /<script|\son[a-z]+\s*=|javascript:/i;
  const inert = html => {
    if (typeof html !== 'string' || !HOSTILE.test(html)) return undefined;
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script, iframe[src^="javascript:" i]').forEach(e => e.remove());
    doc.querySelectorAll('*').forEach(e => [...e.attributes].forEach(a => { if (/^on/i.test(a.name) || /^\s*javascript:/i.test(a.value)) e.removeAttribute(a.name); }));
    return doc.body.innerHTML;
  };
  const pasteInert = ed => {
    if (!on('paste-inert')) return;
    ed.events.on('paste.beforeCleanup', inert, true);
    ed.events.on('drop.beforeCleanup', inert, true);
  };

  /* undo-floor. RELEASE CHECK, Froala 5.6 and the collaboration plugin's internals. Its Yjs undo takes the build, and the
     markers a popup saves the selection with, for edits, and merges edits under 500 ms apart, so undo after a build, or an
     edit that soon, takes back part of the loaded text (all of it until 5.6). Undo is off until the reader's first press, touch(), which flushes the plugin's
     pending edits and clears its history (in a WeakMap, caught as getMode reads it), and while the text is as it was then.
     Each popup's markers are a step that changes nothing, so Undo and Redo run the plugin's steps here, past those to the
     next that changes the text (RELEASE CHECK: the plugin's commands.before runs um.undo() or redo() and stops the command). */
  const undoFloor = ed => {
    if (!on('undo-floor')) return () => {};
    let start = null, yjs = null; const c = ed.collaborative, get = WeakMap.prototype.get;
    WeakMap.prototype.get = function (k) { const v = get.call(this, k); if (k === ed && v && v.undoManager) yjs = v; return v; };
    try { if (c && c.getMode) c.getMode(); } finally { WeakMap.prototype.get = get; }
    const um = yjs && yjs.undoManager, can = ed.undo.canDo.bind(ed.undo), yOn = () => um && !yjs.disabled;
    const text = () => { if (!ed.el.querySelector('.fr-marker')) return ed.el.innerHTML; const x = ed.el.cloneNode(true); x.querySelectorAll('.fr-marker').forEach(m => m.remove()); return x.innerHTML; };
    const step = cmd => { const was = text(); while ((cmd === 'undo' ? um.undoStack : um.redoStack).length) { um[cmd](); if (text() !== was) break; } };
    ed.undo.canDo = () => start !== null && (yOn() ? um.canUndo() && text() !== start : can());
    ed.events.on('commands.before', cmd => {
      if (cmd === 'undo' && !ed.undo.canDo()) return false;
      if ((cmd === 'undo' || cmd === 'redo') && start !== null && yOn()) { step(cmd); return false; }
      return undefined;
    }, true);
    return () => { if (start !== null) return; if (um) { yjs.core.flushPendingMutations(); um.clear(); } start = text(); };
  };

  /* shortcuts. RELEASE CHECK, Froala 5.6. When no plugin claims a shortcut, the core runs its command without the editor
     or its value, so Cmd+/ (help) and Cmd+' (quote) throw "Cannot read properties of undefined". They run through the
     command API instead. */
  const shortcuts = ed => {
    if (!on('shortcuts')) return;
    ed.events.on('shortcut', (e, cmd, val) => { if (cmd === 'help' || cmd === 'quote') { ed.commands.exec(cmd, val ? [val] : []); return false; } });
  };

  /* labels. RELEASE CHECK, Froala 5.6. The font and size dropdowns read "Font Family" and "Font Size" until Froala reads
     a selection, so the toolbar flashes the placeholders while it loads. They are primed from the start of the text with
     a plain range, which moves neither focus nor the page; the host hides the two labels until then. */
  const primeLabels = ed => {
    if (!on('labels')) return;
    const p = ed.el.querySelector('p') || ed.el.firstElementChild, s = getSelection(); if (!p) return;
    /* A range in the text can pull focus into it, which would start a keyboard reader halfway down the page. Focus goes
       back without Froala's blur, which would save an undo step. */
    const was = document.activeElement;
    const r = document.createRange(); r.setStart(p, 0); s.removeAllRanges(); s.addRange(r);
    ['paragraphFormat', 'fontFamily', 'fontSize'].forEach(c => ed.button.refresh(ed.$tb.find(`[data-cmd="${c}"]`))); s.removeAllRanges();
    if (document.activeElement !== was && ed.el.contains(document.activeElement)) {
      ed.events.disableBlur();
      if (was && was !== document.body && was.focus) was.focus({ preventScroll: true }); else ed.el.blur();
      ed.events.enableBlur();
    }
  };

  /* escape. RELEASE CHECK, Froala 5.6. Some Froala windows, such as Insert Code Snippet, keep Esc for their own fields,
     so Esc does not close them. Esc closes any open Froala window, as it closes every other window, and goes no further.
     Once per page. */
  let escaping = false;
  const escapeClosesWindows = signal => {
    if (!on('escape') || escaping) return; escaping = true; until(signal, () => { escaping = false; });
    addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      const m = [...document.querySelectorAll('.fr-modal')].find(x => x.offsetWidth && getComputedStyle(x).display !== 'none'), x = m && m.querySelector('.fr-modal-close');
      if (x && x.offsetWidth) { e.preventDefault(); e.stopImmediatePropagation(); x.click(); }
    }, { capture: true, signal });
  };

  /* print-key. RELEASE CHECK, Froala 5.6. Files Manager binds Cmd or Ctrl+P to its upload window, where every word
     processor prints. The host's print goes first, in the capture phase, whenever mine(event) says the key is its own.
     Once per page, by the page that prints, until signal (an AbortSignal) ends it, as a preset window's destroy does. */
  const printKey = (mine, print, signal) => {
    if (!on('print-key')) return;
    addEventListener('keydown', e => {
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === 'p' && mine(e)) { e.preventDefault(); e.stopPropagation(); print(); }
    }, { capture: true, signal });
  };

  /* dropdown-names. RELEASE CHECK, Froala 5.6. Dropdowns that show a value (zoom, style, font, size, mode, the language of a
     code snippet) are named only by their tooltip, so a screen reader never hears the value on screen (WCAG 2.5.3, label in
     name). Each name follows its value: "Font Family, Arial". */
  let windowNames = false;
  const dropdownNames = ed => {
    if (!on('dropdown-names') || !ed.$tb) return;
    const named = b => {
      const value = b.querySelector(':scope > span'), base = b.getAttribute('title') || b.getAttribute('aria-label') || '';
      if (!value || !base || b.dataset.named) return; b.dataset.named = '1';
      const name = () => { const v = value.textContent.trim(); b.setAttribute('aria-label', v && v !== base ? `${base}, ${v}` : base); };
      new MutationObserver(name).observe(value, { childList: true, characterData: true, subtree: true }); name();
    };
    ed.$tb[0].querySelectorAll('.fr-btn.fr-dropdown').forEach(named);
    /* Froala 5.6 writes the align list's values with the whitespace of its template around them ("\n  left"), so its own
       refreshOnShow, which looks for data-param1="left", never marked the alignment in use. The values are trimmed; the
       command reads the same words. RELEASE CHECK: the align dropdown's markup. */
    ed.$tb[0].querySelectorAll('.fr-dropdown-menu .fr-command[data-param1]').forEach(a => { const v = a.getAttribute('data-param1'), t = v.trim(); if (t !== v) a.setAttribute('data-param1', t); });
    /* The same dropdowns sit in Froala's windows, such as the language of a code snippet. */
    if (!windowNames) { windowNames = true; watch('.fr-modal .fr-btn.fr-dropdown', named); }
  };

  /* toolbar-tab. RELEASE CHECK, Froala 5.6. The toolbar has no role or name, none of its buttons is in the Tab order (only
     Alt+F10 reaches it), and once inside, Tab cycles through the buttons with no way out but Esc. As the ARIA toolbar
     pattern asks, it becomes a named toolbar with one Tab stop that remembers the last button, Tab and Shift+Tab leave it,
     the arrow keys move along it as Froala already does, and Home and End go to the first and last button. */
  const toolbarTab = (ed, label) => {
    if (!on('toolbar-tab') || !ed.$tb) return;
    const tb = ed.$tb[0], btns = () => [...tb.querySelectorAll('.fr-command.fr-btn')].filter(b => b.offsetWidth && !b.closest('.fr-dropdown-menu'));
    tb.setAttribute('role', 'toolbar'); tb.setAttribute('aria-label', label || 'Editor toolbar');
    let stop = null;
    const rove = b => { if (!b || b === stop) return; if (stop) stop.tabIndex = -1; stop = b; b.tabIndex = 0; };
    const pick = () => { if (!stop || !stop.offsetWidth || (stop.classList.contains('fr-disabled') && document.activeElement !== stop)) rove(btns().find(b => !b.classList.contains('fr-disabled')) || btns()[0]); };
    /* Froala's arrows and Enter act on the button Froala itself last focused, so a button reached by Tab is handed to it;
       otherwise Enter would press the button Alt+F10 found. A click is not, or focus would stay on the button after it. */
    tb.addEventListener('focusin', e => {
      const b = e.target.closest('.fr-command.fr-btn'); if (!b || b.closest('.fr-dropdown-menu')) return;
      rove(b); const f = ed.shared && ed.shared.$f_el;
      if (b.matches(':focus-visible') && (!f || f[0] !== b)) ed.accessibility.focusToolbarElement(ed.$(b));
    });
    tb.addEventListener('keydown', e => {
      const b = e.target.closest('.fr-command.fr-btn'); if (!b || b.closest('.fr-dropdown-menu')) return;
      /* Ahead of Froala, which would move to the next button: Tab goes on to the next thing on the page. */
      if (e.key === 'Tab') { e.stopPropagation(); return; }
      if ((e.key === 'Home' || e.key === 'End') && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const all = btns().filter(x => !x.classList.contains('fr-disabled')), next = e.key === 'Home' ? all[0] : all[all.length - 1];
        if (next) { e.preventDefault(); e.stopPropagation(); next.focus(); }
      }
    }, true);
    /* Buttons are enabled and disabled as the document changes and hide as the window narrows, so the stop is kept on one
       that works. */
    new MutationObserver(pick).observe(tb, { subtree: true, attributes: true, attributeFilter: ['class'] }); new ResizeObserver(pick).observe(tb); pick();
  };

  /* popup-back-esc. RELEASE CHECK, Froala 5.6. In a popup with a Back button, such as Insert Table, Esc on one of the popup's
     own buttons throws "Cannot read properties of undefined (reading 'first')" in Froala's accessibility module, so focus
     drops into the text. Esc there does what Froala means to: it presses Back and returns focus to the toolbar button that
     opened the popup. The listener goes with the editor (Froala's destroy event, RELEASE CHECK). */
  const popupBackEsc = ed => {
    if (!on('popup-back-esc')) return;
    const gone = new AbortController(); ed.events.on('destroy', () => gone.abort());
    addEventListener('keydown', e => {
      if (e.key !== 'Escape' || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const bar = e.target.closest && e.target.closest('.fr-popup .fr-buttons'), pop = bar && bar.closest('.fr-popup');
      if (!pop || !pop.hasAttribute(`data-inst${ed.id}`)) return;
      const back = [...pop.querySelectorAll('.fr-back')].find(b => b.offsetWidth); if (!back) return;
      e.preventDefault(); e.stopImmediatePropagation();
      ed.button.exec(ed.$(back)); ed.accessibility.focusPopupButton(ed.$(pop));
    }, { capture: true, signal: gone.signal });
  };

  /* editing-area. RELEASE CHECK, Froala 5.6. The editing area is a bare contenteditable with no role or name, so a screen
     reader announces an unnamed group, and it may not carry aria-activedescendant, which a list of suggestions needs; the
     box around it is an application with no name. The area becomes a named multi-line text box, as CKEditor and Lexical
     make theirs, and the box is named as CKEditor and TinyMCE name theirs. */
  const editingArea = (ed, label) => {
    if (!on('editing-area')) return;
    ed.el.setAttribute('role', 'textbox'); ed.el.setAttribute('aria-multiline', 'true'); ed.el.setAttribute('aria-label', label || 'Editor');
    if (ed.$box && ed.$box[0].getAttribute('role') === 'application') ed.$box[0].setAttribute('aria-label', 'Rich text editor');
  };

  /* aria-markup. RELEASE CHECK, Froala 5.6. Froala's popups, windows and dropdowns break ARIA in ways a screen reader hears:
     positive tabindex in every popup form, made-up roles in the AI tone and language lists (toneOptions, translateTo), color
     swatches that are buttons marked selected, the "Open in new tab" checkbox and the file pickers with no label, the AI
     Assist send button with no name, windows that are not dialogs and whose scrolling body Tab cannot reach, a tooltip
     outside every landmark that repeats the name of the button under it, and split buttons whose arrow repeats that name. Each is set right as Froala adds it. Once per page. */
  const ROLES = /^(presentation|none|group|separator|listbox|option|menu|menuitem)$/;
  let windowCount = 0;
  let marking = false;
  const ariaMarkup = () => {
    if (!on('aria-markup') || marking) return; marking = true;
    watch(':is(.fr-popup, .fr-modal) [tabindex]', e => { if (e.tabIndex > 0) e.tabIndex = 0; });
    watch('.fr-dropdown-menu :is(ul, li)[role]', e => { if (!ROLES.test(e.getAttribute('role'))) e.setAttribute('role', 'presentation'); });
    watch('.fr-color-set', set => {
      set.setAttribute('role', 'listbox'); set.setAttribute('aria-label', set.classList.contains('fr-background-color') ? 'Background color' : 'Text color');
      set.querySelectorAll(':scope > .fr-select-color').forEach(c => c.setAttribute('role', 'option'));
    });
    watch('.fr-checkbox-line', l => { const i = l.querySelector('input'), lab = l.querySelector('label[id]'); if (i && lab && !i.labels.length && !i.hasAttribute('aria-labelledby')) i.setAttribute('aria-labelledby', lab.id); });
    watch(':is(.fr-popup, .fr-modal) input[type="file"]', i => {
      if (i.getAttribute('role') === 'button') i.removeAttribute('role');
      if (!i.labels.length && !i.hasAttribute('aria-labelledby') && !i.hasAttribute('aria-label')) i.setAttribute('aria-label', 'Choose a file to upload');
    });
    watch('.fr-ai-assist-submit-btn', b => { if (!b.textContent.trim() && !b.getAttribute('aria-label')) b.setAttribute('aria-label', 'Send'); });
    /* A split button's arrow carries its button's name, so a screen reader heard "Bulleted list" twice. It names the menu. */
    watch('.fr-toolbar .fr-btn.fr-options', o => { const n = (o.getAttribute('aria-label') || o.title || '').trim(); if (n && !/ menu$/.test(n)) { o.setAttribute('aria-label', `${n} menu`); o.title = `${n} menu`; } });
    watch('.fr-tooltip', t => t.setAttribute('aria-hidden', 'true'));
    watch('.fr-modal', m => {
      m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
      /* The title is an h4, or plain text in the head (Insert Code Snippet). */
      const h = m.querySelector('.fr-modal-head h4') || m.querySelector('.fr-modal-head-line span, .fr-modal-head-line');
      if (h) { if (!h.id) h.id = `fr-modal-title-${++windowCount}`; m.setAttribute('aria-labelledby', h.id); if (h.matches('h4')) h.setAttribute('aria-level', '2'); }
      const body = m.querySelector('.fr-modal-body');
      if (body) new ResizeObserver(() => { if (body.scrollHeight > body.clientHeight + 1) body.tabIndex = 0; }).observe(body);
    });
  };

  /* history-view. RELEASE CHECK, Froala 5.6. Version history and Compare cover the text and the AI chat, yet focus stays on
     the button that opened them, Tab reaches the hidden text first, and Back drops focus on the page. Their filter and More
     menus open without saying so, have no menu items and take no keys. While the history is open the text it covers leaves
     the Tab order, focus starts on its first control and goes back where it came from when the history closes; the menus
     behave as menus: a named popup, arrows, Home, End, Esc and Tab. */
  const historyView = ed => {
    if (!on('history-view') || !ed.$box) return;
    const box = ed.$box[0], SURFACE = ':scope > :is(.fr-vh-view-root, .fr-vh-compare-root)';
    let open = null, from = null;
    const covered = () => [...box.querySelectorAll(':scope > :is(.fr-wrapper, .fr-ai-chat-panel, .fr-collab-panel)')];
    const first = root => [...root.querySelectorAll('button, a[href], input, select, [tabindex="0"]')].find(e => e.offsetWidth && !e.disabled);
    new MutationObserver(() => {
      const now = box.querySelector(SURFACE);
      if (now === open) return;
      if (now && !open) { const a = document.activeElement; from = a && a !== document.body ? a : null; covered().forEach(c => { c.inert = true; }); }
      if (now) {
        now.setAttribute('role', 'region'); now.setAttribute('aria-label', now.matches('.fr-vh-compare-root') ? 'Compare versions' : 'Version history');
        requestAnimationFrame(() => { const f = now.isConnected && first(now); if (f) f.focus(); });
      } else {
        covered().forEach(c => { c.inert = false; });
        if (from && from.isConnected && from.offsetWidth) from.focus(); else ed.events.focus();
        from = null;
      }
      open = now;
    }).observe(box, { childList: true });
    /* The menus inside. Each opens and closes with a click on its button, so the keys go through that click. */
    const menu = m => {
      const btn = m.parentElement && m.parentElement.querySelector(':scope > button'); if (!btn || m.dataset.keys) return; m.dataset.keys = '1';
      m.querySelectorAll(':scope > li').forEach(li => { if (!li.getAttribute('role')) li.setAttribute('role', 'none'); });
      const items = () => [...m.querySelectorAll(':scope > li > button')];
      items().forEach(b => { if (!b.getAttribute('role')) b.setAttribute('role', 'menuitem'); b.tabIndex = -1; });
      btn.setAttribute('aria-haspopup', 'menu');
      const sync = () => {
        const shown = !m.hidden; btn.setAttribute('aria-expanded', String(shown));
        if (shown && document.activeElement === btn) { const all = items(), cur = all.find(b => /--active/.test(b.className)) || all[0]; if (cur) cur.focus(); }
      };
      new MutationObserver(sync).observe(m, { attributes: true, attributeFilter: ['hidden'] }); sync();
      m.addEventListener('keydown', e => {
        const all = items(), i = all.indexOf(document.activeElement);
        const to = { ArrowDown: i + 1, ArrowUp: i - 1, Home: 0, End: all.length - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); e.stopPropagation(); all[(to + all.length) % all.length].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); btn.click(); btn.focus(); }
        else if (e.key === 'Tab' && !m.hidden) btn.click();
      });
    };
    watch('.fr-box :is(.fr-vh-view-root, .fr-vh-compare-root) ul[role="menu"]', m => { if (box.contains(m)) menu(m); });
  };

  /* pointer-focus. RELEASE CHECK, Froala 5.6. Froala moves the focus into the emoji, symbol and icon popups as they open, to
     their first cell, and Chrome draws that focus as if it came from the keys, so a mouse user saw one cell ringed and filled
     for no reason. The page notes whether the last input was the pointer or a key; after the pointer, a focused cell is drawn
     plain until a key is pressed (the rule is in the home page's styles, .fr-by-pointer). Once per page. */
  let pointerOn = false;
  const pointerFocus = signal => {
    if (pointerOn || !on('pointer-focus')) return; pointerOn = true; until(signal, () => { pointerOn = false; });
    const root = document.documentElement;
    addEventListener('pointerdown', () => root.classList.add('fr-by-pointer'), { capture: true, signal });
    addEventListener('keydown', () => root.classList.remove('fr-by-pointer'), { capture: true, signal });
  };

  /* scroll-hints. RELEASE CHECK, Froala 5.6. The line breaker (the line with a return arrow between blocks) and the tooltips
     are fixed to the window, and Froala moves or hides them only when the pointer moves, so scrolling with a touchpad or a wheel
     under a still pointer left them over other text. Any scroll now hides them; the next pointer move brings them back where
     they belong. Once per page. */
  let hintsOn = false;
  const scrollHints = signal => {
    if (hintsOn || !on('scroll-hints')) return; hintsOn = true; until(signal, () => { hintsOn = false; });
    addEventListener('scroll', () => document.querySelectorAll('.fr-line-breaker.fr-visible, .fr-tooltip.fr-visible').forEach(h => h.classList.remove('fr-visible')), { capture: true, passive: true, signal });
  };

  /* popup-taps. RELEASE CHECK, Froala 5.6. On a touch screen Froala's own handling of a popup's buttons stops the tap and the
     click it would make, then runs the button's command, so a button that is no registered command did nothing when tapped:
     the AI review's Insert, Cancel, Accept, Reject, Accept All and Reject All (data-action, in a popup or the review's own bar),
     and Ask AI's Send. A tap on one, without a scroll,
     that brings no click within 350 ms clicks it here; one that brings its own click is left to it. Once per page. Found by
     the AI Writing Studio page; with ?compat-off=popup-taps on a phone, tap Insert in Improve writing's review. */
  let tapsOn = false;
  const popupTaps = signal => {
    if (tapsOn || !on('popup-taps')) return; tapsOn = true; until(signal, () => { tapsOn = false; });
    let at = null, tapped = null;
    const loose = t => {
      const b = t && t.closest && t.closest('button'); if (!b || (b.dataset.cmd && window.FroalaEditor && window.FroalaEditor.COMMANDS[b.dataset.cmd])) return null;
      return (b.classList.contains('fr-command') && b.closest('.fr-popup')) || (b.dataset.action && b.closest('.fr-ai-review-nav, .fr-ai-collab-review')) ? b : null;
    };
    addEventListener('touchstart', e => { const t = e.touches[0]; at = t ? [t.clientX, t.clientY] : null; }, { capture: true, passive: true, signal });
    addEventListener('touchend', e => {
      const b = loose(e.target), t = e.changedTouches[0];
      if (!b || !at || !t || Math.hypot(t.clientX - at[0], t.clientY - at[1]) > 10) return;
      tapped = b; setTimeout(() => { if (tapped === b) { tapped = null; if (b.isConnected && !b.disabled) b.click(); } }, 350);
    }, { capture: true, passive: true, signal });
    addEventListener('click', e => { if (tapped && tapped.contains(e.target)) tapped = null; }, { capture: true, signal });
  };

  /* popups-follow. RELEASE CHECK, Froala 5.6. Froala moves its popups with the text when the editing area scrolls, except
     Table properties and Cell properties, which stayed
     where they opened while the table scrolled away (where the page scrolls in Froala's wrapper, as on the Demo page).
     Those two now move by as much as the text scrolled since they were placed; one that something else moved (a later Froala)
     is left where it was put. Popups that belong to the toolbar, such as Find and replace, stay where they are.
     RELEASE CHECK: with ?compat-off=popups-follow, open Table properties and scroll the text. */
  const FOLLOW = ['table.tableProperties', 'table.cellProperties'];
  const popupsFollow = ed => {
    if (!on('popups-follow')) return;
    const w = ed.$wp && ed.$wp[0]; if (!w) return;
    const placed = new Map();
    FOLLOW.forEach(id => ed.events.on(`popups.show.${id}`, () => { placed.set(id, { scroll: w.scrollTop, top: null }); }));
    w.addEventListener('scroll', () => FOLLOW.forEach(id => {
      const at = placed.get(id); if (!at || !ed.popups.isVisible(id)) return;
      const pp = ed.popups.get(id)[0], top = parseFloat(pp.style.top || getComputedStyle(pp).top), d = w.scrollTop - at.scroll;
      at.scroll = w.scrollTop;
      if (at.top !== null && Math.abs(top - at.top) > 0.5) { at.top = top; return; }
      at.top = top - d; if (d) pp.style.top = `${at.top}px`;
    }), { passive: true });
  };

  window.FroalaCompat = Object.freeze({ pasteInert, undoFloor, shortcuts, primeLabels, escapeClosesWindows, printKey, dropdownNames, toolbarTab, popupBackEsc, editingArea, ariaMarkup, historyView, pointerFocus, scrollHints, popupsFollow, popupTaps, off: name => !on(name) });
