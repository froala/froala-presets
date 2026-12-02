/* ===== pages.js. Page setup, pages laid out as Google Docs does, the page parts (header, footer, numbers, watermark), print. ===== */
FroalaShell.module('pages', ['runtime', 'core', 'title?', 'layers', 'preset'], ({ runtime, core, title, layers, preset }) => {
  const { $$, esc } = runtime;
  /* Page setup, as Google Docs sets it (plans/page-setup-plan.md). Pageless is one sheet that follows the window. Pages sets the
     sheet to the paper size, turned for landscape, with its four margins, and marks where each page ends. Print uses the same
     paper, orientation and margins either way. Sizes in inches, as Google Docs lists them; css is the size print asks for. */
  const PAPER = { letter: [8.5, 11, 'Letter'], tabloid: [11, 17, 'Tabloid'], legal: [8.5, 14, 'Legal'], statement: [5.5, 8.5, 'Statement'],
    executive: [7.25, 10.5, 'Executive'], folio: [8.5, 13, 'Folio'], a3: [11.69, 16.54, 'A3', '297mm 420mm'], a4: [8.27, 11.69, 'A4', '210mm 297mm'],
    a5: [5.83, 8.27, 'A5', '148mm 210mm'], b4: [9.84, 13.9, 'B4', '250mm 353mm'], b5: [6.93, 9.84, 'B5', '176mm 250mm'] };
  const DPI = 96, inches = n => `${+n.toFixed(2)}`;
  const paperName = k => { const [w, h, name] = PAPER[k]; return `${name}, ${inches(w)} by ${inches(h)} in`; };
  /* The sheet in screen pixels and the print size, turned for landscape. */
  const sheet = (p = PAGE) => { const [w, h, , mm] = PAPER[p.paper], [a, b] = p.land ? [h, w] : [w, h], css = mm ? mm.split(' ') : [`${w}in`, `${h}in`];
    return { w: Math.round(a * DPI), h: Math.round(b * DPI), css: (p.land ? css.reverse() : css).join(' ') }; };
  const pageDefault = () => { try { const d = JSON.parse(localStorage.getItem(preset.page.storage) || 'null'); if (d && PAPER[d.paper] && d.m) return { ...preset.page.start, ...d, m: { ...preset.page.start.m, ...d.m } }; } catch (e) { /* no storage */ } return structuredClone(preset.page.start); };
  /* Page setup and the page's own parts, as Google Docs keeps them apart from the text: a header and a footer, page numbers and a
     watermark. They live here, not in the document's HTML, show on every page in Pages and print on every page. */
  const PAGE = { ...pageDefault(), head: '', foot: '', numbers: false, mark: '' };
  const px = n => Math.round(n * DPI);
  /* Pages as Google Docs lays them out: each page keeps its top and bottom margins, and a strip of canvas marks where a sheet
     ends. The layout is made again on every change, before the browser paints, so no frame shows text in a margin however fast
     the keys come (it used to wait for typing to stop, and Enter left the pushes on the wrong blocks until then). Text that
     would run past the foot of a page starts on the next, under its top margin. A block that reads as one (a heading, a table,
     a quote, code, a picture, a paragraph with its footnotes) moves whole when it fits on a page, a heading taking the block
     under it along. A list breaks between items, a table between rows, a paragraph between lines with two on either page
     (KEEP, Word's widow and orphan control, which print uses too). A block moves by a top margin; lines move by a float in
     their block's ::before shaped as a band across the page end (shape-outside), so they wrap below it. Both live in a style
     sheet of the page's own, by position, so the document's HTML never carries them. The margins and the strip are drawn above
     the sheet, so a quote's rule or a cell's border running on across a page end shows in neither margin. In the sheet's own
     pixels, divided by the zoom. RELEASE CHECK: .fr-element, the class of Froala's editing area, which the rules select by,
     and .fr-page-break, the page break plugin's mark, after which the next page starts. */
  const pageRules = document.head.appendChild(document.createElement('style'));
  core.track(() => { cancelAnimationFrame(pagesSoon); pageRules.remove(); });
  const KEEP = 2;
  /* What stays whole when it fits on a page, as print keeps it (printCss): headings, tables, quotes, code, figures, pictures,
     and blocks of our own (a callout, the table of contents). Paragraphs, lists and plain blocks break. */
  const WHOLE = /^(H[1-6]|TABLE|BLOCKQUOTE|PRE|FIGURE|HR|IMG|VIDEO|IFRAME)$/, FLOW = /^(block|list-item|table|flex|grid|flow-root)$/;
  const whole = k => WHOLE.test(k.tagName) || (k.tagName === 'DIV' && !!k.className) || !/^(block|list-item)$/.test(getComputedStyle(k).display);
  const kidsOf = k => [...k.children].filter(c => { const s = getComputedStyle(c); return FLOW.test(s.display) && s.float === 'none' && !/absolute|fixed/.test(s.position) && c.getBoundingClientRect().height > 0; });
  /* Text of a block's own beside its blocks, a list item's words above the list inside it: its lines break as one. */
  const ownText = k => [...k.childNodes].some(n => n.nodeType === 3 ? !!n.data.trim() : n.nodeType === 1 && !FLOW.test(getComputedStyle(n).display));
  /* A block whose own boxes keep out of a float's way: a picture, a table, a scrolling code block. Lines that wrap below a band
     float would push one sitting above the band below it too, so such a block above the break keeps its block from splitting. */
  const plain = c => { const s = getComputedStyle(c); return /^(block|list-item)$/.test(s.display) && s.overflow === 'visible' && !/^(IMG|VIDEO|IFRAME|TABLE|CANVAS|SVG|OBJECT|EMBED)$/i.test(c.tagName); };
  const range = document.createRange();
  /* typed: a change to the text, so the frame follows the caret; quiet: the pages stand when nothing moved (still). */
  const paintPages = (typed, quiet) => {
    const wp = core.heroEditor && core.heroEditor.$wp && core.heroEditor.$wp[0]; if (!wp) return;
    if ((typed || quiet) && still()) return;
    /* Measuring takes the pushes out, which shortens the document for a moment, and near its end the browser pulled the frame's
       scroll up to the shorter height and kept it there: a checkbox or a toolbar button moved the text under the pointer. The old
       height holds while the blocks are measured, and the frame and the page keep their places. */
    const top = wp.scrollTop, y = scrollY, seen = typed && caretIn(wp);
    layPages(wp);
    if (Math.abs(wp.scrollTop - top) > 1) wp.scrollTop = top;
    if (!core.studio.classList.contains('is-full') && Math.abs(scrollY - y) > 1) scrollTo({ top: y, behavior: 'instant' });
    /* Enter at the foot of a page takes the caret to the next one, as typing does in Google Docs: the frame follows it there. */
    if (seen && caretIn(wp) === false) { const c = caretAt(), f = wp.getBoundingClientRect(); wp.scrollTop += c.bottom > f.bottom ? c.bottom - f.bottom + 48 : c.top - f.top - 48; }
    /* A new footnote's note lands at the foot of its page once the pages are laid out, so the frame brings it into view then,
       with the caret in it to type. */
    const li = noteToShow; noteToShow = null;
    if (li && li.isConnected) { const r = li.getBoundingClientRect(), f = wp.getBoundingClientRect(); if (r.top < f.top || r.bottom > f.bottom) wp.scrollTop += r.top - f.top - (f.height - r.height) / 2; }
  };
  /* Most keys change no block's height: when the text has the same blocks and each of them, and each block a rule moves, sits
     where the last layout left it, the pages stand as they are. */
  let laid = null;
  const still = () => {
    const el = core.heroEditor.el, kids = [...el.children];
    if (!laid || laid.el !== el || kids.length !== laid.kids.length || kids.some((k, i) => k !== laid.kids[i])) return false;
    const top = el.getBoundingClientRect().top;
    return laid.marks.every(([k, t, b]) => { if (!k.isConnected) return false; const r = k.getBoundingClientRect(); return Math.abs(r.top - top - t) < 0.5 && Math.abs(r.bottom - top - b) < 0.5; });
  };
  /* The caret's box while it blinks in the text, and whether the frame shows it (null when it is elsewhere). */
  const caretAt = () => {
    const ed = core.heroEditor, s = getSelection(), a = s.rangeCount && s.isCollapsed && s.anchorNode;
    if (!a || !ed.el.contains(a) || !ed.el.contains(document.activeElement)) return null;
    return s.getRangeAt(0).getClientRects()[0] || (a.nodeType === 1 ? a : a.parentElement).getBoundingClientRect();
  };
  const caretIn = wp => { const c = caretAt(), f = wp.getBoundingClientRect(); return c ? c.top >= f.top && c.bottom <= f.bottom : null; };
  /* Any change to the text's markup lays the pages out at once, before the browser paints it; the minimum height the layout sets
     on the text itself is left out, so the layout does not set itself off. Sizes change without the markup changing too, and the
     code block under Front matter ended up across the strip: an image that decodes after the layout, text that wraps anew at
     another browser zoom or once a font arrives, a frame that grows with the window. Every block and the frame are watched for
     their size as well, and the pages follow in the next frame. */
  let pagesSoon = 0, noteToShow = null;
  const watchPages = ed => {
    const soon = () => { cancelAnimationFrame(pagesSoon); pagesSoon = requestAnimationFrame(() => paintPages()); };
    const ro = new ResizeObserver(soon);
    const sized = () => { ro.disconnect(); ro.observe(ed.$wp[0]); [...ed.el.children].forEach(k => ro.observe(k, { box: 'border-box' })); };
    const mo = new MutationObserver(ms => {
      if (!ms.some(m => !(m.type === 'attributes' && m.target === ed.el))) return;
      if (ms.some(m => m.type === 'childList' && m.target === ed.el)) sized();
      cancelAnimationFrame(pagesSoon); paintPages(true);
    });
    mo.observe(ed.el, { subtree: true, childList: true, characterData: true, attributes: true });
    sized();
    ed.events.on('footnotes.inserted', li => { noteToShow = li; });
    ed.events.on('destroy', () => { mo.disconnect(); ro.disconnect(); });
  };
  /* Every forced layout of a long document costs milliseconds, so the layout measures the text once and works out where each
     move puts what follows: a top margin moves it by exactly its size, and lines by the band's end less the top of the first line
     moved, a line's box running halfway to the next line's letters. It then writes the rules and checks that every block starts
     where it worked out. If one does not (a line of mixed sizes, a row of cells side by side), it lays the pages out again with
     care, measuring after each move. */
  const layPages = (wp, careful) => {
    const ed = core.heroEditor;
    $$('.pg-gap, .pg-part', wp).forEach(m => m.remove()); pageRules.textContent = '';
    const el = ed.el;
    laid = null;
    if (!PAGE.on || !core.studio.classList.contains('pages')) { el.style.minHeight = ''; return; }
    const { w, h } = sheet(), MT = px(PAGE.m.t), MB = px(PAGE.m.b), ML = px(PAGE.m.l), MR = px(PAGE.m.r), ROOM = h - MT - MB;
    const z = core.O.zoom || 1;
    let er = el.getBoundingClientRect();
    const Y = v => (v - er.top) / z, at = k => { const r = k.getBoundingClientRect(); return [Y(r.top), Y(r.bottom)]; };
    /* shift: what the moves since the last measure add to the place of everything after the last of them; pend, per block with
       bands, what its own bands add. */
    let shift = 0; const pend = new Map();
    const inner = k => { const [t, b] = at(k), s = getComputedStyle(k); return [t + parseFloat(s.borderTopWidth) + parseFloat(s.paddingTop), b - parseFloat(s.borderBottomWidth) - parseFloat(s.paddingBottom)]; };
    const pageTop = p => p * h + MT;
    /* The rules: a block's top margin (pushes) and a block's band floats (bands), each by the block's position in the text. */
    const pushes = new Map(), bands = new Map(), rows = new Set(), breaks = new Map();
    /* A ::before already in use (a checklist's box, Show blocks' labels) keeps its job, and that block moves whole instead. */
    const freeBefore = k => bands.has(k) || /^(none|normal)$/.test(getComputedStyle(k, '::before').content);
    const sel = k => { const path = []; for (let n = k; n !== el; n = n.parentElement) path.unshift(`:nth-child(${Array.prototype.indexOf.call(n.parentElement.children, n) + 1})`); return `#studio .fr-element > ${path.join(' > ')}`; };
    const css = () => [...[...pushes].map(([k, m]) => `${sel(k)}{margin-top:${m.toFixed(1)}px!important}`), ...[...rows].map(r => `${sel(r)} > *{vertical-align:top!important}`), ...[...breaks.values()].map(b => `${sel(b)}{clear:left!important}`),
      ...[...bands].map(([k, list]) => `${sel(k)}::before{content:'';float:left;width:100%;height:${list[list.length - 1][1].toFixed(1)}px;margin:0;shape-outside:polygon(0 0,${list.map(([d, e]) => `0 ${d.toFixed(1)}px,100% ${d.toFixed(1)}px,100% ${e.toFixed(1)}px,0 ${e.toFixed(1)}px`).join(',')});pointer-events:none}`)];
    /* Writes the rules so far and measures again. */
    const flush = () => { pageRules.textContent = css().join('\n'); er = el.getBoundingClientRect(); shift = 0; pend.clear(); };
    /* Footnotes sit at the foot of the page that cites them, as in Google Docs, under a short rule above the bottom margin; the
       text on that page stops above them. The notes stay at the end of the document's HTML (the footnotes extension), where
       Pageless and print show them, and only this page's style sheet moves them. Each note keeps the height it has in the list. */
    const box = el.querySelector(':scope > .frx-footnotes'), notes = new Map(), foot = new Map(), onPage = new Map(), FN_RULE = 18, FN_GAP = 4;
    if (box) box.querySelectorAll(':scope > ol > li[data-fn]').forEach(li => notes.set(li.dataset.fn, { li, h: li.getBoundingClientRect().height / z }));
    const cites = k => notes.size ? [...k.querySelectorAll('sup.frx-fn-ref[data-fn]')].map(r => notes.get(r.dataset.fn)).filter(Boolean) : [];
    const need = (list, page) => list.length ? list.reduce((s, n) => s + n.h + FN_GAP, foot.has(page) ? 0 : FN_RULE) : 0;
    /* Where page p's text ends, above its notes. */
    const foots = p => (p + 1) * h - MB - (foot.get(p) || 0);
    /* The lines of a block, from its words, pictures and line breaks: the top and bottom of each line's letters, how wide it is
       (0 for an empty line) and the line break that ends it. */
    const linesOf = k => {
      const rs = [], tw = document.createTreeWalker(k, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
      for (let n = tw.nextNode(); n; n = tw.nextNode()) {
        let list = null;
        if (n.nodeType === 3) { if (n.data.trim()) { range.selectNodeContents(n); list = range.getClientRects(); } }
        else if (/^(BR|IMG|VIDEO|IFRAME|SVG|INPUT)$/i.test(n.tagName)) list = n.getClientRects();
        const br = n.nodeType === 1 && n.tagName === 'BR' ? n : null;
        if (list) for (const r of list) if (r.height) rs.push([Y(r.top), Y(r.bottom), br ? 0 : r.width, br]);
      }
      rs.sort((a, b) => a[0] - b[0]);
      const lines = [];
      rs.forEach(([t, b, w, br]) => { const l = lines[lines.length - 1]; if (l && t < l[1] - 2) { l[1] = Math.max(l[1], b); l[2] = Math.max(l[2], w); l[3] = br || l[3]; } else lines.push([t, b, w, br]); });
      return lines;
    };
    /* Lines of k from the first that would run past B start at T: the band from inside that line down to T. A line's box runs
       halfway to the next line's letters. Keeps keep lines on either side, or moves them all with all. 'done', 'fits' when no
       line runs past B, or '' when the lines cannot break there. */
    const split = (k, B, T, keep, all) => {
      if (!freeBefore(k)) return '';
      const g = linesOf(k), [ct, cb] = inner(k), n = g.length, off = shift - (pend.get(k) || 0);
      if (!n) return 'fits';
      const box = i => [i ? (g[i - 1][1] + g[i][0]) / 2 : ct, i < n - 1 ? (g[i][1] + g[i + 1][0]) / 2 : cb];
      let i = 0;
      if (!all) {
        while (i < n && box(i)[1] + shift <= B + 0.5) i++;
        if (i >= n) return 'fits';
        if (n - i < keep) i = n - keep;
        if (i < keep) return '';
      }
      /* An empty line (Shift+Enter, a blank line of code) holds nothing that needs room, so it stays beside a band instead of
         wrapping below it. The line break that ends the line above clears the band's float instead, which works for a block's
         last band; a blank line with no break before it stays in the margin, and the next line with words moves. */
      let br = null;
      if (!g[i][2]) {
        if (i > 0 && g[i - 1][3]) br = g[i - 1][3];
        else { while (i < n && !g[i][2]) i++; if (i >= n) return 'fits'; }
      }
      /* The band, in the block's own place: off is what moves above it add to its top. */
      const d = (g[i][0] + g[i][1]) / 2 + shift - ct - off, e = T - ct - off, moved = T - box(i)[0] - shift;
      if (e <= d || kidsOf(k).some(c => !plain(c) && at(c)[0] < ct + d)) return '';
      bands.set(k, [...(bands.get(k) || []), [d, e]]);
      if (br) breaks.set(k, br); else breaks.delete(k);
      shift += moved; pend.set(k, (pend.get(k) || 0) + moved);
      return 'done';
    };
    /* Moves c's top to T by a top margin: the gap above it plus the move. */
    const move = (c, T) => {
      const sib = kidsOf(c.parentElement), i = sib.indexOf(c), [t] = at(c), push = T - t - shift;
      pushes.set(c, (pushes.has(c) ? pushes.get(c) : t - (i > 0 ? at(sib[i - 1])[1] : inner(c.parentElement)[0])) + push);
      shift += push;
    };
    /* Breaks k at a page end, B, so that the rest starts at T. 'done', 'move' when k's first line, item or row cannot stay
       (k then moves whole), or '' when only k's padding runs past B. */
    const breakIn = (k, B, T, keep) => {
      if (k.tagName === 'TABLE') {
        const list = [...k.rows].filter(r => r.getBoundingClientRect().height);
        for (const row of list) {
          if (at(row)[1] + shift <= B + 0.5) continue;
          if (row === list[0]) return 'move';
          /* Cells sit side by side: each breaks from the row's place, a cell whose first line runs past B moves all of its lines,
             and the row grows as its tallest cell does, a last line's box reaching as far below its letters as the first line's
             reaches above them. A row that breaks lays its cells from the top, as Word does, or a short cell centred in it would
             land across the page end (Pages sets cells to the top, as print does, unless one is set otherwise). A row whose
             words all fit, only its padding running past B, leaves the next row to start the page. */
          const all = at(row)[0] + shift >= B - 0.5, from = shift;
          let was = -Infinity, now = -Infinity, moved = false;
          [...row.cells].forEach(c => {
            shift = from;
            const g = linesOf(c); if (!g.length) return;
            const last = g[g.length - 1][1] + g[0][0] - inner(c)[0];
            let r = split(c, B, T, 1, all);
            if (r === '') r = split(c, B, T, 1, true);
            if (r === 'done') moved = true;
            was = Math.max(was, last); now = Math.max(now, last + shift - from);
          });
          shift = from + Math.max(0, now - was);
          if (!moved) continue;
          rows.add(row);
          if (careful) flush();
          return 'done';
        }
        return '';
      }
      const kids = kidsOf(k);
      if (!kids.length || ownText(k)) { const r = split(k, B, T, keep); return r === 'fits' ? '' : r || 'move'; }
      /* The first block inside k that runs past B: one that starts in the margin, or reads as one and fits on a page, moves; any
         other breaks inside. One whose words all fit, only its padding running past B, leaves the next to start the page. */
      for (const c of kids) {
        const [ct, cb] = at(c); if (cb + shift <= B + 0.5) continue;
        let r = ct + shift >= B - 0.5 || (cb - ct <= ROOM && whole(c)) ? 'move' : breakIn(c, B, T, keep);
        if (r === 'move' && c !== kids[0]) { move(c, T); r = 'done'; }
        if (r) return r;
      }
      return '';
    };
    const kids = [...el.children].filter(k => k !== box), placed = new Map();
    let end = MT, brk = -1, heads = [];
    for (const k of kids) {
      let [t, b] = at(k); if (b <= t) continue;
      t += shift; b += shift;
      const own = cites(k);
      /* Moves k to T, with the headings just above it on its page, as long as they and k fit on one page. */
      const lift = (T, keepHeads) => {
        const p = Math.floor(t / h), lead = keepHeads && heads.length && Math.floor(heads[0].t / h) === p && heads[0].t > pageTop(p) + 1 && b - heads[0].t <= ROOM ? heads[0] : null;
        const from = lead ? lead.k : k, push = T - (lead ? lead.t : t), prev = kids.slice(0, kids.indexOf(from)).reverse().find(x => x.getBoundingClientRect().height);
        pushes.set(from, (pushes.has(from) ? pushes.get(from) : at(from)[0] - (prev ? at(prev)[1] : inner(el)[0])) + push);
        if (lead) heads.forEach(x => { const [ht, hb] = placed.get(x.k); placed.set(x.k, [ht + push, hb + push]); });
        shift += push; t += push; b += push; heads = [];
      };
      /* A page break's next block starts a page, and a block that starts in a page's top margin moves under it. */
      let p = Math.floor(t / h);
      if (brk === p && t > pageTop(p) + 1) lift(pageTop(p + 1), false);
      else if (t < pageTop(p) - 0.5) lift(pageTop(p), false);
      brk = -1; p = Math.floor(t / h);
      /* A block broken at one page end never moves whole at the next: that would undo the first break. */
      let broke = false;
      for (let guard = 0; guard < 200; guard++) {
        const B = foots(p) - need(own, p), T = pageTop(p + 1);
        if (b <= B + 0.5) break;
        if (!broke && (t >= B - 0.5 || (b - t <= ROOM - need(own, p + 1) && (whole(k) || own.length)))) { lift(T, true); p = Math.floor(t / h); continue; }
        if (careful && shift) { flush(); [t, b] = at(k); }
        const r = breakIn(k, B, T, KEEP);
        if (r === 'done') { if (careful) flush(); b = at(k)[1] + shift; heads = []; broke = true; p++; continue; }
        if (r === 'move' && !broke && t > pageTop(p) + 1) { lift(T, true); p = Math.floor(t / h); continue; }
        break;
      }
      /* Its notes go to the foot of the page the block starts on. */
      if (own.length) { const on = Math.floor(t / h); foot.set(on, (foot.get(on) || 0) + need(own, on)); onPage.set(on, [...(onPage.get(on) || []), ...own]); }
      if (/^H[1-6]$/.test(k.tagName) && k.textContent.trim()) heads = [...heads, { k, t }].slice(-3); else heads = [];
      if (k.classList.contains('fr-page-break')) brk = Math.floor(b / h);
      end = b; placed.set(k, [t, b]);
    }
    const fcss = [], rulesAt = [];
    if (box) fcss.push('#studio .fr-element > .frx-footnotes{margin:0!important}#studio .fr-element > .frx-footnotes > hr{display:none}#studio .fr-element > .frx-footnotes > ol{margin:0;padding:0}');
    onPage.forEach((list, p) => {
      let at = (p + 1) * h - MB - foot.get(p); rulesAt.push(at); at += FN_RULE;
      list.forEach(n => { fcss.push(`#studio .fr-element > .frx-footnotes li[data-fn="${window.CSS.escape(n.li.dataset.fn)}"]{position:absolute;top:${at.toFixed(1)}px;left:calc(${ML}px + 1.6em);width:calc(${w - ML - MR}px - 1.6em);margin:0}`); at += n.h + FN_GAP; });
    });
    pageRules.textContent = [...css(), ...fcss].join('\n');
    er = el.getBoundingClientRect();
    if (!careful && [...placed].some(([k, [t, b]]) => { const [t2, b2] = at(k); return Math.abs(t2 - t) > 1 || Math.abs(b2 - b) > 1; })) { layPages(wp, true); return; }
    const n = Math.max(1, Math.ceil((end + MB) / h), ...[...onPage.keys()].map(p => p + 1));
    el.style.minHeight = `${n * h}px`;
    er = el.getBoundingClientRect();
    /* Each page end draws the bottom margin of one page and the top margin of the next in the page's colour, above the text, with
       the canvas strip between them, inside the sheet's side borders. */
    const wr = wp.getBoundingClientRect(), left = er.left - wr.left + wp.scrollLeft, top0 = er.top - wr.top + wp.scrollTop, bw = el.clientLeft * z;
    for (let k = 1; k < n; k++) {
      const m = document.createElement('div'); m.className = 'pg-gap'; m.setAttribute('aria-hidden', 'true');
      m.style.cssText = `top:${(top0 + (k * h - MB) * z).toFixed(1)}px;left:${(left + bw).toFixed(1)}px;width:${(er.width - 2 * bw).toFixed(1)}px;height:${((MB + MT) * z).toFixed(1)}px;--strip:${(MB * z).toFixed(1)}px;--bw:${bw.toFixed(2)}px`;
      wp.appendChild(m);
    }
    /* The header and the footer sit in each page's margins, the number at the header's end, the top right of the page where the
       reader sees it first, the watermark across the page. A click on the header or the footer edits it, as a double click does
       in Google Docs. */
    const part = (cls, y, html, edit) => {
      const d = document.createElement(edit ? 'button' : 'div'); d.className = `pg-part ${cls}`;
      if (edit) { d.type = 'button'; d.title = `Edit the ${edit === 'head' ? 'header' : 'footer'}`; d.addEventListener('click', () => editPagePart(edit)); } else d.setAttribute('aria-hidden', 'true');
      d.style.cssText = `top:${y.toFixed(1)}px;left:${(left + ML * z).toFixed(1)}px;width:${(er.width - (ML + MR) * z).toFixed(1)}px;--z:${z}`;
      d.innerHTML = html; wp.appendChild(d);
    };
    /* Header and footer sit half an inch from the paper's edge, as in Google Docs, or nearer when the margin is narrower. */
    const headAt = Math.min(40, Math.max(6, MT - 30)), footAt = h - Math.min(64, Math.max(22, MB - 8));
    for (let k = 0; k < n; k++) {
      const y = top0 + k * h * z;
      if (PAGE.head || PAGE.numbers) part('pg-head', y + headAt * z, `<span>${esc(PAGE.head)}</span>${PAGE.numbers ? `<b class="pg-num">${k + 1}</b>` : ''}`, PAGE.head ? 'head' : '');
      if (PAGE.foot) part('pg-foot', y + footAt * z, `<span>${esc(PAGE.foot)}</span>`, 'foot');
      if (PAGE.mark) part('pg-mark', y + h * z / 2, `<span>${esc(PAGE.mark)}</span>`);
    }
    rulesAt.forEach(at => part('pg-fn', top0 + at * z, '<i></i>'));
    /* The status line follows on the same frame as the sheet: waiting for the word count (120 ms after Froala reports a change)
       left it at three pages after Backspace had taken the third away. */
    if (n !== pageCount) { pageCount = n; showCount(); }
    const mark = k => { const r = k.getBoundingClientRect(); return [k, r.top - er.top, r.bottom - er.top]; };
    laid = { el, kids: [...el.children], marks: [...el.children, ...pushes.keys(), ...bands.keys(), ...rows, ...breaks.values()].map(mark) };
  };
  /* Insert, Page elements. Header, footer and watermark ask for their text, and an empty one takes the part away; page numbers
     switch on and off. They need pages, so Pageless switches to Pages first, as Google Docs keeps them for Pages. */
  const PARTS = { head: ['Header', 'Shows in the top margin of every page and prints with it.', () => (title ? title.name() : '')],
    foot: ['Footer', 'Shows in the bottom margin of every page and prints with it.', () => ''],
    mark: ['Watermark', 'Shows faintly across every page and prints with it.', () => 'Draft'] };
  const toPages = () => { if (!PAGE.on) { PAGE.on = true; applyPages(); } };
  function editPagePart(key) {
    const [name, text, first] = PARTS[key];
    layers.ask({ title: name, text: `${text} Leave it empty to take it away.`, input: { label: `${name} text`, value: PAGE[key] || first() }, ok: 'Apply', cancel: 'Cancel' }, value => {
      PAGE[key] = (value || '').replace(/\s+/g, ' ').trim(); toPages(); applyPages();
      core.say(PAGE[key] ? `${name} set on every page.` : `${name} taken away.`);
    }, true);
  }
  const togglePageNumbers = () => { PAGE.numbers = !PAGE.numbers; toPages(); applyPages(); core.say(PAGE.numbers ? 'Page numbers on, at the top right of every page.' : 'Page numbers off.'); };
  let pageCount = 1;
  /* Zoom, Fit: the sheet and the 24px strip of canvas on either side of it fill the frame's width; the zoom scales the strips
     too. Pageless text follows the window already, so there Fit is 100%. */
  function fitZoom(ed) {
    const wp = ed.$wp && ed.$wp[0]; if (!wp || !PAGE.on) return 1;
    return wp.clientWidth / (sheet().w + 48);
  }
  /* The sheet's size, margins and colours go to the window as CSS variables (styles/window.css). */
  const applyPages = () => {
    const { w, h } = sheet(), v = { '--paper-w': `${w}px`, '--paper-h': `${h}px`, '--m-t': `${px(PAGE.m.t)}px`, '--m-r': `${px(PAGE.m.r)}px`, '--m-b': `${px(PAGE.m.b)}px`, '--m-l': `${px(PAGE.m.l)}px`, '--page-color': PAGE.color, '--page-bg': PAGE.bg };
    core.studio.classList.toggle('pages', PAGE.on); Object.entries(v).forEach(([k, x]) => core.studio.style.setProperty(k, x));
    requestAnimationFrame(() => { paintPages(); core.count(); });
  };
  const setPages = on => {
    PAGE.on = on; applyPages();
    core.say(on ? `Pages, ${paperName(PAGE.paper)}${PAGE.land ? ', landscape' : ''}, each page on its own sheet.` : 'Pageless. The page follows the window, and print still uses your paper size and margins.');
  };
  applyPages();

  /* Print. The document alone, in a frame of its own: the paper size and margins from Page setup, print type sizes, headings
     kept with their text, and no comment highlights. Froala's own print copies every style on the page, the site's included. */
  /* The page's parts print in the page margins (CSS page margin boxes), the watermark fixed across every page. RELEASE CHECK:
     .fr-page-break, the page break plugin's mark, which starts a new sheet. */
  /* A CSS string: backslashes and quotes escaped, and < as \3C, so a header can never close the print frame's style element. */
  const cssText = t => `"${t.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/</g, '\\3C ')}"`;
  const printParts = () => `@page{${PAGE.head ? `@top-center{content:${cssText(PAGE.head)};font:10pt Arial,sans-serif;color:#5B6270}` : ''}${PAGE.foot ? `@bottom-center{content:${cssText(PAGE.foot)};font:10pt Arial,sans-serif;color:#5B6270}` : ''}${PAGE.numbers ? '@top-right{content:counter(page);font:10pt Arial,sans-serif;color:#5B6270}' : ''}}
${PAGE.mark ? '.pg-print-mark{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none}.pg-print-mark span{transform:rotate(-35deg);font:700 72pt Arial,sans-serif;color:rgb(17 22 29/.07);white-space:nowrap}' : ''}`;
  /* The paper, turned for landscape, with Page setup's margins and page colour, which prints across the whole sheet. */
  const printCss = () => `@page{size:${sheet().css};margin:${['t', 'r', 'b', 'l'].map(k => `${inches(PAGE.m[k])}in`).join(' ')};background:${PAGE.on ? PAGE.color : PAGE.bg}}
${printParts()}
html,body{margin:0;padding:0;background:${PAGE.on ? PAGE.color : PAGE.bg}}
body{font:12pt/1.55 Arial,Helvetica,sans-serif;color:#1F2430;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{margin:0 0 12pt;font-size:22pt;line-height:1.2}h2{margin:18pt 0 8pt;font-size:17pt;line-height:1.25}h3{margin:14pt 0 6pt;font-size:14pt}h4{margin:12pt 0 6pt;font-size:12pt}
h1,h2,h3,h4{break-after:avoid;page-break-after:avoid}p,li{orphans:${KEEP};widows:${KEEP}}p{margin:0 0 8pt}
img{max-width:100%;height:auto}table{width:100%;border-collapse:collapse;margin:8pt 0}th,td{padding:5pt 7pt;border:1px solid #BAC4D2;vertical-align:top;text-align:left}th{background:#F3F6FA}
table,img,blockquote,pre,figure{break-inside:avoid}blockquote{margin:12pt 0;padding-left:12pt;border-left:3pt solid #0098F7;color:#3C4250}
pre,code{font-family:'JetBrains Mono',Consolas,monospace;font-size:10pt}pre{padding:8pt;border-radius:4pt;background:#F6F8FA;white-space:pre-wrap}
a{color:#00669F}ins{color:#05603A}del{color:#B42318}
.fr-page-break,.fr-pagebreak,[class*="page-break"]{height:0;margin:0;border:0;break-after:page;page-break-after:always}
.fr-page-break *{display:none}
.frx-mention,.frx-merge{padding:0;border:0;background:none;color:inherit;font:inherit}`;
  const printDoc = ed => {
    const html = core.unmarkComments(ed.html.get());
    const frame = document.createElement('iframe'); frame.setAttribute('aria-hidden', 'true'); frame.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
    document.body.appendChild(frame);
    const d = frame.contentDocument;
    d.open(); d.write(`<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>${esc((title && title.name()) || 'Document')}</title>${core.googleFonts ? `<link rel="stylesheet" href="${core.googleFonts}">` : ''}<style>${printCss()}</style></head><body>${PAGE.mark ? `<div class="pg-print-mark"><span>${esc(PAGE.mark)}</span></div>` : ''}${html}</body></html>`); d.close();
    const go = () => { frame.contentWindow.focus(); frame.contentWindow.print(); setTimeout(() => frame.remove(), 2000); };
    const imgs = [...d.images].filter(i => !i.complete).map(i => new Promise(r => { i.onload = i.onerror = r; }));
    Promise.race([Promise.all([d.fonts ? d.fonts.ready : null, ...imgs]), new Promise(r => setTimeout(r, 2500))]).then(go);
  };
  /* Pages count with the words; the status line says how many pages there are while they show. */
  const showCount = () => { const pg = core.studio.querySelector('#ov-pages'); if (pg) { pg.hidden = !PAGE.on; pg.textContent = `${pageCount} page${pageCount === 1 ? '' : 's'}`; } };
  core.hook('counted', () => { paintPages(false, true); showCount(); });
  core.hook('initialized', watchPages);
  /* A new document starts from the default page setup (Set as default in Page setup) and has no page parts yet. */
  core.hook('reset', () => { Object.assign(PAGE, pageDefault(), { head: '', foot: '', numbers: false, mark: '' }); applyPages(); });
  core.froalaOptions(() => ({ zoomFit: fitZoom }));
  core.froalaEvents({ 'commands.before'(cmd) { if (cmd === 'print') { printDoc(this); return false; } return undefined; } });
  /* Cmd or Ctrl+P in the window prints the document, ahead of Froala's own Cmd+P, which opens the file upload (compat.js). */
  FroalaCompat.printKey(() => core.studio.contains(document.activeElement) && !!core.heroEditor, () => printDoc(core.heroEditor), core.signal);
  return { PAGE, printDoc, applyPages, PAPER, paperName, inches, setPages, editPagePart, togglePageNumbers };
});
