/* ===== popups.js. Froala's popups and dropdowns placed as Google Docs places them, at the caret and inside the window. ===== */
FroalaShell.module('popups', ['runtime', 'core', 'layers'], ({ runtime, core, layers }) => {
  const { $, esc, fmt } = runtime;
  /* Find and replace opens in one place however it is opened, from the toolbar, Edit or Cmd or Ctrl+F: centered over the page
     just under the toolbar, as in Google Docs. It sits in the toolbar, so it stays in view while the toolbar is pinned. */
  /* It stays inside the editor's box, which clips it: on a phone it takes the box's width less a margin, and the box, which
     the browser scrolled sideways to show the field, goes back. RELEASE CHECK: the 'findReplace.popup' name and the fr-below and
     fr-above classes Froala places a popup with. */
  const placeFind = ed => requestAnimationFrame(() => {
    const pop = ed.popups.get('findReplace.popup'), el = pop && pop[0]; if (!el || !el.offsetWidth) return;
    const box = ed.$box[0].getBoundingClientRect();
    el.style.width = box.width < 360 ? `${Math.round(box.width - 16)}px` : ''; ed.$box[0].scrollLeft = 0;
    const page = ed.el.getBoundingClientRect(), bar = $('#studio-toolbar').getBoundingClientRect(), parent = el.offsetParent || document.body;
    const origin = parent === document.body && getComputedStyle(parent).position === 'static' ? { left: -scrollX, top: -scrollY } : parent.getBoundingClientRect();
    const left = Math.max(box.left + 8, Math.min(page.left + (page.width - el.offsetWidth) / 2, box.right - el.offsetWidth - 8));
    el.classList.remove('fr-below', 'fr-above'); el.classList.add('ov-centered');
    el.style.left = `${Math.round(left - origin.left + (parent.scrollLeft || 0))}px`;
    el.style.top = `${Math.round(bar.bottom + 12 - origin.top + (parent.scrollTop || 0))}px`;
  });
  ['scroll', 'resize'].forEach(t => addEventListener(t, () => { if (core.heroEditor && core.heroEditor.popups && core.heroEditor.popups.isVisible('findReplace.popup')) placeFind(core.heroEditor); }, { passive: true, signal: core.signal }));
  /* Highlight offers None, and a table cell Transparent, above the colors, as Google Docs names and places them; Froala calls both
     Clear formatting. Text color has neither, as in Google Docs. The label is Froala's own screen reader text, shown.
     RELEASE CHECK: the swatch's data-param1="REMOVE" and its .fr-sr-only text. */
  const noneLabel = (ed, popup, label) => {
    const pop = ed.popups.get(popup); if (!pop) return;
    pop[0].querySelectorAll('[data-param1="REMOVE"]').forEach(s => { s.title = label; const t = s.querySelector('.fr-sr-only'); if (t) t.textContent = label; });
  };
  /* Numbered and bulleted list styles as tiles, as Google Docs shows them: each style's first markers beside grey lines, named for a
     screen reader. Froala lists them by name only (Default, Lower alpha). Default bullets change with the level, so its tile steps in.
     RELEASE CHECK: the list menus' items, a.fr-command in .fr-dropdown-menu with data-cmd and data-param1, whose contents listLooks
     replaces, and the style names Froala gives as data-param1. */
  const LIST_LOOKS = {
    formatOL: { default: ['Numbers', '1.', '2.', '3.'], 'lower-alpha': ['Lowercase letters', 'a.', 'b.', 'c.'], 'lower-greek': ['Greek letters', 'α.', 'β.', 'γ.'], 'lower-roman': ['Lowercase Roman numerals', 'i.', 'ii.', 'iii.'], 'upper-alpha': ['Capital letters', 'A.', 'B.', 'C.'], 'upper-roman': ['Capital Roman numerals', 'I.', 'II.', 'III.'] },
    formatUL: { default: ['Bullets by level', '●', '○', '■'], circle: ['Circles', '○', '○', '○'], disc: ['Discs', '●', '●', '●'], square: ['Squares', '■', '■', '■'] }
  };
  /* The tile of the list at the caret shows as chosen when the menu opens. Froala clears the menu's marks on opening and then calls refreshOnShow of the arrow's
     own command name, which it never registers. RELEASE CHECK: the <command>Options name. */
  const listLooksOn = FE => ['formatOL', 'formatUL'].forEach(cmd => {
    FE.COMMANDS[`${cmd}Options`] = FE.COMMANDS[`${cmd}Options`] || { refreshOnShow($btn, $dd) {
      const b = this.selection.blocks()[0], list = b && b.closest && b.closest('ol, ul');
      if (!list || list.tagName !== (cmd === 'formatOL' ? 'OL' : 'UL') || list.classList.contains('frx-todo')) return;
      const type = list.style.listStyleType || 'default', a = $dd[0].querySelector(`[data-param1="${type === 'decimal' ? 'default' : type}"]`);
      if (a) { a.classList.add('fr-active'); a.setAttribute('aria-selected', 'true'); }
    } };
  });
  /* A toolbar dropdown that would cross the editor's right edge opens the other way, its right edge under its button's, and never
     past the left edge. Froala always opens one to the right of its button. RELEASE CHECK: fr-active on the .fr-dropdown button,
     its .fr-dropdown-menu as the next sibling, and the inline style.left Froala places the menu with. */
  core.track(new MutationObserver(ms => ms.forEach(({ target: b }) => {
    if (!b.classList.contains('fr-dropdown') || !b.classList.contains('fr-active')) return;
    const d = b.nextElementSibling; if (!d || !d.classList.contains('fr-dropdown-menu')) return;
    const box = core.studio.getBoundingClientRect(), r = d.getBoundingClientRect(), shift = r.right > box.right - 8 ? Math.min(r.right - b.getBoundingClientRect().right, r.left - box.left - 8) : 0;
    if (shift > 0) d.style.left = `${(parseFloat(d.style.left) || 0) - shift}px`;
  }))).observe($('#studio-toolbar'), { attributes: true, attributeFilter: ['class'], subtree: true });
  const listLooks = ed => ed.$tb[0].querySelectorAll('.fr-dropdown-menu a.fr-command[data-param1]').forEach(a => {
    const look = (LIST_LOOKS[a.dataset.cmd] || {})[a.dataset.param1]; if (!look) return;
    const [name, ...marks] = look, levels = a.dataset.cmd === 'formatUL' && a.dataset.param1 === 'default';
    a.classList.add('ov-look'); a.title = name; a.setAttribute('aria-label', name);
    a.innerHTML = marks.map((m, i) => `<span class="ov-look-row" style="--lv:${levels ? i : 0}"><b>${m}</b><i></i></span>`).join('');
  });
  /* Froala reports "No improvements were suggested" in a red error toast. Nothing went wrong, so it shows as a plain notice, in
     the dark bar Google Docs uses for one. RELEASE CHECK: toast.show and its types are Froala internals. */
  const calmToast = ed => {
    if (!ed.toast || !ed.toast.show) return;
    const show = ed.toast.show;
    ed.toast.show = function (o) { return show.call(this, o && o.type === 'error' && /^No improvements/.test(o.description || '') ? { ...o, type: 'dark' } : o); };
  };
  /* A very long paste. Froala takes in one paragraph of a million characters in about half a minute, and undoing a paste of
     thousands of paragraphs takes longer still (its whitespace pass and the collaboration plugin's undo grow with the square
     of the size), with the page frozen meanwhile. Past a size the reader is asked first; Paste anyway pastes it all, through
     Froala's own paste, and the status bar says it is working. RELEASE CHECK: retime after a Froala update (tools/qa/overview.js). */
  const BIG_PASTE = { chars: 250000, blocks: 2000 };
  let pasteAnyway = false;
  const bigPaste = (ed, e) => {
    const d = e && e.clipboardData; if (pasteAnyway || !d) return undefined;
    const html = d.getData('text/html'), text = d.getData('text/plain');
    const chars = Math.max(html.length, text.length), blocks = html ? (html.match(/<(p|li|tr|div|h[1-6]|blockquote|pre)\b/gi) || []).length : text.split('\n').length;
    if (chars < BIG_PASTE.chars && blocks < BIG_PASTE.blocks) return undefined;
    e.preventDefault();
    const items = [['text/html', html || text.split(/\r?\n/).map(l => `<p>${esc(l) || '<br>'}</p>`).join('')], ['text/plain', text]];
    layers.ask({ title: 'Paste a very long text?', text: `It has ${fmt(blocks)} ${blocks === 1 ? 'paragraph' : 'paragraphs'} and ${fmt(chars)} characters. The editor can stop responding for a while as it takes it in, and again if you undo it.`, cancel: 'Cancel', ok: 'Paste anyway' }, () => {
      core.say('Pasting. The page responds again when it is done.', 120000);
      setTimeout(() => {
        const dt = new DataTransfer(); items.forEach(([t, v]) => dt.setData(t, v));
        pasteAnyway = true;
        try { ed.el.dispatchEvent(new ClipboardEvent('paste', { clipboardData: dt, bubbles: true, cancelable: true })); } finally { pasteAnyway = false; }
        core.say('Pasted.', 4000);
      }, 80);
    }, true);
    return false;
  };
  /* Froala inserts a picked image without a server and reports any file it cannot draw (a text file, an empty or damaged
     image, one too large) as an image that "cannot be loaded from the passed link". Files are checked first, against Froala's
     own limits, and the notice says what is wrong with this one. Word import takes .docx files under its size limit. */
  const checkUpload = (ed, f, kind) => {
    if (!f) return undefined;
    const name = f.name || 'This file', mb = f.size / 1048576, o = ed.opts;
    const types = kind === 'image' ? o.imageAllowedTypes : o.importFromWordFileTypesAllowed || ['docx'];
    /* A file the system gives no type, as some do for a .png, goes by its name's extension. */
    const ext = (name.split('.').pop() || '').toLowerCase(), type = f.type ? f.type.replace('image/', '') : ext;
    const max = (kind === 'image' ? o.imageMaxSize : o.importFromWordMaxFileSize) / 1048576;
    const msg = !f.size ? `${name} is empty. Choose another file.`
      : kind === 'image' && !types.includes(type) ? `${name} is not an image this editor takes. Choose a ${types.filter(t => t !== 'jpeg').map(t => ({ webp: 'WebP', 'svg+xml': 'SVG' })[t] || t.toUpperCase()).join(', ').replace(/, ([^,]*)$/, ' or $1')} file.`
      : kind === 'word' && !types.includes(ext) ? `${name} is not a Word document. Choose a .docx file.`
      : max && mb > max ? `${name} is ${mb.toFixed(1)} MB. Choose a file under ${Math.round(max)} MB.` : '';
    if (!msg) return undefined;
    if (ed.toast) ed.toast.show({ description: msg, type: 'error', position: 'ct-tp' }); else core.say(msg);
    return false;
  };
  /* Popups that put something into the text (a link, an image, a video, a file, an emoji) open under the caret, as Google Docs opens its
     link box, from the menus and the toolbar alike; with no caret yet, the caret goes to the start of the document first. Pickers that
     belong to their button (colors, list styles) stay under it, and windows stay centered. A popup Froala adds later follows the same
     rule by its name. The caret is measured before the popup opens, as its field takes the focus. RELEASE CHECK: popups.show, the
     popup names and the .fr-marker a saved selection leaves are Froala internals. */
  const AT_CARET = /\.insert$|^emoticons$/;
  const caretPopups = ed => {
    const show = ed.popups.show;
    ed.popups.show = function (id, ...rest) {
      const here = AT_CARET.test(id);
      if (here && !ed.el.querySelector('.fr-marker') && !ed.selection.inEditor()) { ed.selection.setAtStart(ed.el); ed.selection.restore(); }
      const at = here && showCaret(ed, caretRect(ed)), out = show.call(this, id, ...rest);
      /* Froala puts the page's scroll back as its command ends, so the caret is brought into view again once it has. */
      if (here) { const p = ed.popups.get(id); if (p) { p[0].style.visibility = ''; requestAnimationFrame(() => { toCaret(ed, p[0], roomBelow(ed, showCaret(ed, caretRect(ed) || at), p[0].offsetHeight)); follow(ed, p[0]); }); } }
      return out;
    };
  };
  /* The pickers (text and highlight colour, emoji, special characters) close on a press anywhere but in them or the toolbar.
     Froala keeps one open while the press lands in another of its popups, the AI prompt for one.
     RELEASE CHECK: the popup names are Froala internals. */
  const PICKERS = ['textColor.picker', 'backgroundColor.picker', 'emoticons', 'specialCharacters'];
  document.addEventListener('pointerdown', e => {
    /* heroEditor is set before Froala's popups module starts, so a press during the first load finds none yet. */
    const ed = core.heroEditor; if (!ed || !ed.popups || e.target.closest('.fr-toolbar')) return;
    PICKERS.forEach(id => { const p = ed.popups.isVisible(id) && ed.popups.get(id); if (p && !p[0].contains(e.target)) ed.popups.hide(id); });
  }, { capture: true, signal: core.signal });
  /* The caret's line: the selection's first box, or at the start of a block, where a collapsed range has none, the block's top left.
     Froala's saved selection is a hidden marker, measured for a moment inline. RELEASE CHECK: .fr-marker, the element
     selection.save writes, hidden by Froala's own style. */
  const markerBox = m => { m.style.setProperty('display', 'inline', 'important'); const r = m.getBoundingClientRect(); m.style.removeProperty('display'); if (!m.getAttribute('style')) m.removeAttribute('style'); return r; };
  const caretRect = ed => {
    const m = ed.el.querySelector('.fr-marker'), s = getSelection(), node = m || (s.rangeCount && ed.el.contains(s.anchorNode) && s.anchorNode);
    if (!node) return null;
    const box = m ? markerBox(m) : s.getRangeAt(0).getClientRects()[0];
    if (box && (box.height || box.top)) return { left: box.left, top: box.top, bottom: box.top + Math.max(box.height, 16) };
    const b = (node.nodeType === 1 ? node : node.parentElement).getBoundingClientRect();
    return { left: b.left, top: b.top, bottom: b.top + Math.min(b.height, 24) };
  };
  const scroller = ed => { for (let e = ed.el.parentElement; e && e !== document.body; e = e.parentElement) { if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight) return e; } return null; };
  /* What shows of the text: the scroller inside the window, under the toolbar, which stays on screen as the page scrolls. */
  const textView = ed => {
    const sc = scroller(ed), v = sc ? sc.getBoundingClientRect() : { top: 0, bottom: innerHeight }, bar = $('#studio-toolbar').getBoundingClientRect();
    return { sc, top: Math.max(v.top, bar.bottom, 0) + 8, bottom: Math.min(v.bottom, innerHeight) - 8 };
  };
  /* A caret scrolled out of sight comes back first, a third of the way down the page, as Google Docs scrolls to it when Insert link
     is pressed far from it. Returns where the caret is then. */
  const showCaret = (ed, at) => {
    if (!at) return at;
    let v = textView(ed); if (at.top >= v.top && at.bottom <= v.bottom) return at;
    if (v.sc) { v.sc.scrollBy({ top: at.top - (v.top + (v.bottom - v.top) / 3), behavior: 'instant' }); at = caretRect(ed) || at; v = textView(ed); }
    /* The text scrolls with the page when the window is the scroller, or when the scroller itself is out of sight. */
    if (at.top < v.top || at.bottom > v.bottom) { core.pageAt = null; core.pageMoved++; scrollBy({ top: at.top - (v.top + (v.bottom - v.top) / 3), behavior: 'instant' }); at = caretRect(ed) || at; }
    return at;
  };
  /* Google Docs opens the link box under the line. When the window has no room for it there, the text scrolls up to make room,
     as far as the caret can go and stay under the toolbar. */
  const roomBelow = (ed, at, h) => {
    if (!at || !h) return at;
    const v = textView(ed), lift = Math.min(at.bottom + 8 + h - (innerHeight - 8), at.top - v.top);
    if (lift <= 0) return at;
    const sc = v.sc, was = sc ? sc.scrollTop : 0;
    if (sc) sc.scrollBy({ top: lift, behavior: 'instant' });
    const rest = lift - (sc ? sc.scrollTop - was : 0);
    if (rest > 1) { core.pageAt = null; core.pageMoved++; scrollBy({ top: rest, behavior: 'instant' }); }
    return caretRect(ed) || at;
  };
  /* Under the caret, or above it where the window ends; inside the editor's width. side keeps the popup on the side it opened on.
     RELEASE CHECK: fr-above, the class Froala gives a popup it opened above its anchor. */
  const toCaret = (ed, pop, caret, side) => {
    if (!pop || !pop.offsetWidth) return;
    const at = caret || caretRect(ed) || (e => ({ left: e.left, top: e.top, bottom: e.top + 24 }))((ed.el.firstElementChild || ed.el).getBoundingClientRect());
    const box = core.studio.getBoundingClientRect(), parent = pop.offsetParent || document.body, m2 = getComputedStyle(pop);
    const origin = parent === document.body && getComputedStyle(parent).position === 'static' ? { left: -scrollX, top: -scrollY } : parent.getBoundingClientRect();
    const left = Math.max(box.left + 12, Math.min(at.left - 16, box.right - pop.offsetWidth - 12));
    const below = side ? side === 'below' : at.bottom + 8 + pop.offsetHeight <= innerHeight - 8 || at.top - 8 - pop.offsetHeight < 8, top = below ? at.bottom + 8 : at.top - 8 - pop.offsetHeight;
    pop.style.left = `${Math.round(left - origin.left + (parent.scrollLeft || 0) - parseFloat(m2.marginLeft))}px`;
    pop.style.top = `${Math.round(top - origin.top + (parent.scrollTop || 0) - parseFloat(m2.marginTop))}px`;
    pop.classList.add('ov-caret'); pop.classList.toggle('fr-above', !below);
  };
  /* A popup at the caret stays with its line as the text or the page scrolls, as Google Docs' link box does, instead of hanging
     in the window; while the line is out of sight, under the toolbar or past the window, the popup is out of sight too.
     RELEASE CHECK: fr-active on a .fr-popup while it shows. */
  const following = new WeakSet();
  const follow = (ed, pop) => {
    if (following.has(pop)) return; following.add(pop);
    const move = () => {
      if (!pop.classList.contains('fr-active')) { removeEventListener('scroll', move, true); following.delete(pop); pop.style.visibility = ''; return; }
      const at = caretRect(ed); if (!at) return;
      const v = textView(ed), away = at.bottom < v.top || at.top > v.bottom;
      pop.style.visibility = away ? 'hidden' : '';
      if (!away) toCaret(ed, pop, at, pop.classList.contains('fr-above') ? 'above' : 'below');
    };
    addEventListener('scroll', move, { capture: true, signal: core.signal });
  };
  /* A popup opened from the menus whose button is out of sight goes to the caret too. RELEASE CHECK: .fr-command[data-cmd] in the
     toolbar and .fr-popup.fr-active. */
  const placePopup = (ed, cmd) => {
    if (cmd === 'findReplaceButton') return;
    const btn = ed.$tb[0].querySelector(`.fr-command[data-cmd="${cmd}"]`);
    if (btn && btn.offsetWidth) return;
    const at = caretRect(ed);
    requestAnimationFrame(() => { const pop = [...document.querySelectorAll('.fr-popup.fr-active')].find(x => x.offsetWidth); if (pop) toCaret(ed, pop, at); });
  };

  /* The image editor (TOAST UI, Froala's image_tui plugin) closes with Escape too. RELEASE CHECK: #tuiContainer and .tui-editor-cancel-btn. */
  const closeTui = () => { const c = $('#tuiContainer'), x = $('.tui-editor-cancel-btn'); if (c && x && getComputedStyle(c).display === 'block') x.click(); };
  addEventListener('keydown', e => { if (e.key === 'Escape') closeTui(); }, { signal: core.signal });
  core.hook('register', listLooksOn);
  core.hook('initialized', ed => { calmToast(ed); listLooks(ed); caretPopups(ed); });
  core.hook('calm', closeTui);
  core.froalaEvents({
    /* RELEASE CHECK: the popup names in these events (findReplace.popup, aiAssist.promptPopup, backgroundColor.picker,
       table.colors) are Froala internals. */
    'popups.show.findReplace.popup'() { placeFind(this); },
    'popups.show.backgroundColor.picker'() { noneLabel(this, 'backgroundColor.picker', 'None'); },
    'popups.show.table.colors'() { noneLabel(this, 'table.colors', 'Transparent'); },
    'paste.before'(e) { return bigPaste(this, e); },
    'image.beforeUpload'(files) { return checkUpload(this, files && files[0], 'image'); },
    'word.beforeImport'(file) { return checkUpload(this, file, 'word'); }
  });
  return { placePopup };
});
