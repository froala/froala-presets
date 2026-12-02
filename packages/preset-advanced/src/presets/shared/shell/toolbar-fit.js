/* ===== toolbar-fit.js. ToolbarFit: one toolbar row in a fixed order, and a More panel for what does not fit, as Google Docs does.
   It reads preset.toolbar: rows, the groups in order; extra, groups that show only when the window shows its extras (the
   show-all class); end, the command whose group keeps the right end, such as the mode menu. A toolbar without an end group
   flows from the start to More. ===== */
FroalaShell.module('toolbar', ['core', 'preset'], ({ core, preset }) => {
  /* Toolbar fit (plans/toolbar-plan.md), as Google Docs' toolbar behaves: one row in a fixed order at every width and level. What
     does not fit leaves from the end of the row for the More panel, in the same order: whole groups first, then, from the group on the
     boundary, the buttons that do not fit, so the space before More is never wider than a button. The mode menu keeps the right end,
     its word going before any button does. Buttons move, never copies, into a panel inside Froala's toolbar that carries Froala's
     fr-buttons class, so their clicks, states and dropdowns work as they do in the row. RELEASE CHECK: the fr-btn-grp groups, a
     dropdown's menu following its button, and Froala placing a dropdown against the nearest .fr-btn-wrap, .fr-toolbar or .fr-buttons,
     are Froala internals, as are the fr-command, fr-btn, fr-disabled and fr-active classes and the .fr-dropdown-menu the panel reads. */
  class ToolbarFit {
    constructor(ed, { end, extra = [] } = {}) {
      this.tb = ed.$tb[0]; this.endCmd = end; this.extra = new Set(extra.flat());
      /* When the window crosses one of its size steps, Froala takes every group apart and builds new ones from the buttons it finds
         straight in the toolbar, hiding the ones that wait under More. Every step has the same buttons here, so the size Froala reads
         stays the one it built with. RELEASE CHECK: helpers.screenSize is a Froala internal, read only by its toolbar. */
      const size = ed.helpers.screenSize(ed.opts.toolbarResponsiveToEditor); ed.helpers.screenSize = () => size;
      /* More is a Froala button with a command of its own, so Froala's arrow keys, Enter, taps and tooltips treat it as one, and the
         toolbar keeps one Tab stop (FroalaCompat.toolbarTab). RELEASE CHECK: RegisterCommand on the FroalaEditor in use (core.FE). */
      const FE = core.FE;
      if (!FE.COMMANDS.tbMore) FE.RegisterCommand('tbMore', { title: 'More', focus: false, undo: false, refreshAfterCallback: false, callback() { if (toolbarFit) toolbarFit.toggle(); } });
      this.more = document.createElement('button'); this.more.type = 'button'; this.more.className = 'fr-command fr-btn tb-more'; this.more.title = 'More';
      this.more.dataset.cmd = 'tbMore'; this.more.tabIndex = -1; this.more.setAttribute('role', 'button');
      this.more.innerHTML = '<svg class="fr-svg" focusable="false" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5.5" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="18.5" r="1.7" fill="currentColor"/></svg>';
      this.panel = document.createElement('div'); this.panel.className = 'fr-buttons tb-panel'; this.panel.id = `tb-panel-${ToolbarFit.count = (ToolbarFit.count || 0) + 1}`; this.panel.hidden = true;
      this.panel.setAttribute('role', 'group'); this.panel.setAttribute('aria-label', 'More tools');
      Object.entries({ 'aria-label': 'More', 'aria-haspopup': 'true', 'aria-expanded': 'false', 'aria-controls': this.panel.id }).forEach(([k, v]) => this.more.setAttribute(k, v));
      this.scan();
      /* Esc in the panel closes it and goes back to More, ahead of Froala, which would send the focus to the text. */
      this.panel.addEventListener('keydown', e => { if (e.key === 'Escape' && !e.target.closest('.fr-dropdown-menu') && !this.panel.querySelector('.fr-dropdown.fr-active')) { e.stopPropagation(); e.preventDefault(); this.open(false); this.more.focus(); } }, true);
      this.outside = e => { if (!this.panel.hidden && !this.panel.contains(e.target) && !this.more.contains(e.target)) this.open(false); };
      document.addEventListener('pointerdown', this.outside, true);
      this.watch = new ResizeObserver(() => this.fit()); this.watch.observe(this.tb.parentElement);
      document.fonts.ready.then(() => this.fit());
      this.fit();
    }
    /* Reads Froala's groups, in Froala's order: the mode menu, the groups that flow, each group's buttons and the group that holds a
       boundary group's rest. More, its panel and the mode menu end the row. */
    scan() {
      const groups = [...this.tb.querySelectorAll(':scope > .fr-btn-grp')];
      groups.forEach((g, n) => { g.dataset.o = n; }); /* Froala's order, which the checks read */
      this.mode = this.endCmd ? groups.find(g => g.querySelector(`[data-cmd="${this.endCmd}"]`)) || null : null;
      this.flow = groups.filter(g => g !== this.mode);
      /* The extra groups (preset.toolbar.extra) show only with the window's extras; a group is extra by its first button. */
      groups.forEach(g => { const b = g.querySelector('[data-cmd]'); g.classList.toggle('tb-all', !!b && this.extra.has(b.dataset.cmd)); });
      this.parts = new Map(this.flow.map(g => [g, ToolbarFit.units(g)]));
      this.rests = new Map(this.flow.map(g => { const r = document.createElement('div'); r.className = `${g.className} tb-rest`; r.dataset.o = g.dataset.o; return [g, r]; }));
      this.tb.append(this.more, this.panel); if (this.mode) this.tb.append(this.mode);
    }
    /* A group's children as units: a button, or a split button's wrap, with the dropdown menu that follows it. */
    static units(g) { const out = []; [...g.children].forEach(c => { if (c.classList.contains('fr-dropdown-menu') && out.length) out[out.length - 1].push(c); else out.push([c]); }); return out; }
    static width(el) { const s = getComputedStyle(el); return el.offsetWidth + parseFloat(s.marginLeft) + parseFloat(s.marginRight); }
    /* Everything back in the row, in Froala's order. Only what is out of place moves: moving a node takes the focus from anything in it,
       so a button that has the keyboard's focus keeps it. */
    restore() {
      this.flow.forEach(g => {
        const els = this.parts.get(g).flat();
        if (els.some((el, n) => el.parentElement !== g || g.children[n] !== el)) els.forEach(el => g.appendChild(el));
        g.classList.remove('tb-last', 'tb-gone'); if (this.rests.get(g).isConnected) this.rests.get(g).remove();
      });
      let ref = this.more;
      for (let n = this.flow.length - 1; n >= 0; n--) { const g = this.flow[n]; if (g.parentElement !== this.tb || g.nextElementSibling !== ref) this.tb.insertBefore(g, ref); ref = g; }
      this.tb.classList.remove('tb-word-off'); this.more.hidden = true;
    }
    fit() {
      if (!this.tb.isConnected) { this.stop(); return; }
      const had = this.tb.contains(document.activeElement) ? document.activeElement : null;
      this.restore();
      if ((this.endCmd && (!this.mode || !this.mode.isConnected)) || this.flow.some(g => !g.isConnected) || this.tb.querySelector(':scope > .fr-btn-grp:not([data-o])')) this.scan();
      const s = getComputedStyle(this.tb), right = () => this.tb.getBoundingClientRect().right - parseFloat(s.paddingRight) - (this.mode ? this.mode.offsetWidth : 0) - 4; /* its own width: its auto margin is the free space */
      const shown = this.flow.filter(g => g.offsetWidth), end = () => { const last = shown.filter(g => g.parentElement === this.tb && !g.classList.contains('tb-gone')).pop(); return last ? last.getBoundingClientRect().right : 0; };
      if (end() > right()) this.tb.classList.add('tb-word-off');
      if (end() > right()) {
        this.more.hidden = false;
        const over = () => this.more.getBoundingClientRect().right > right();
        /* Whole groups leave from the end while the row is too long without them. */
        let at = shown.length - 1;
        while (at > 0 && shown[at - 1].getBoundingClientRect().right + ToolbarFit.width(this.more) > right()) at--;
        const edge = shown[at]; this.flow.slice(this.flow.indexOf(edge) + 1).forEach(g => this.panel.appendChild(g));
        /* The boundary group keeps the buttons that fit; the rest open the panel, in a group of their own. */
        const rest = this.rests.get(edge), units = this.parts.get(edge);
        for (let k = units.length - 1; k >= 0 && over(); k--) rest.prepend(...units[k]);
        if (rest.children.length) this.panel.prepend(rest);
        if (!units.some(u => u[0].parentElement === edge && u[0].offsetWidth)) edge.classList.add('tb-gone');
      }
      /* The separator after a group shows only between groups. */
      const inRow = this.flow.filter(g => g.parentElement === this.tb && g.offsetWidth).pop(), inPanel = [...this.panel.children].filter(g => g.offsetWidth || this.panel.hidden).pop();
      [inRow, inPanel].forEach(g => g && g.classList.add('tb-last'));
      if (this.more.hidden || !this.panel.children.length) this.open(false); else if (!this.panel.hidden) this.place();
      if (had && document.activeElement !== had && had.isConnected && had.offsetWidth) had.focus({ preventScroll: true });
    }
    /* From the keyboard the panel takes the focus, on its first working button. */
    toggle() {
      const keys = document.activeElement === this.more && this.more.matches(':focus-visible'); this.open(this.panel.hidden);
      if (keys && !this.panel.hidden) { const first = [...this.panel.querySelectorAll('.fr-command.fr-btn')].find(b => b.offsetWidth && !b.classList.contains('fr-disabled')); if (first) first.focus(); }
    }
    open(on) {
      if (on && (this.more.hidden || !this.panel.children.length)) on = false;
      this.panel.hidden = !on; this.more.setAttribute('aria-expanded', String(on)); this.more.classList.toggle('fr-active', on);
      if (on) this.place();
    }
    /* Under More, right aligned to it, growing to the left; where More sits too far left for that, as on a phone, the panel takes the
       toolbar's width instead. */
    place() {
      const t = this.tb.getBoundingClientRect(), m = this.more.getBoundingClientRect(), room = m.right - t.left - 8, full = t.width - 16;
      const wide = room >= Math.min(480, full);
      Object.assign(this.panel.style, { left: wide ? 'auto' : '8px', right: wide ? `${Math.round(t.right - m.right)}px` : 'auto', maxWidth: `${Math.round(wide ? room : full)}px` });
    }
    stop() { this.watch.disconnect(); document.removeEventListener('pointerdown', this.outside, true); }
  }
  let toolbarFit = null;
  core.track(() => { if (toolbarFit) toolbarFit.stop(); });
  const fitToolbar = ed => { if (toolbarFit) toolbarFit.stop(); toolbarFit = new ToolbarFit(ed, preset.toolbar); };
  const refit = () => { if (toolbarFit) toolbarFit.fit(); };
  /* The mode menu shows an icon for the mode it is in, as word processors do. Viewing turns the toolbar and its popups off, so a
     popup still open, such as Find and Replace, would stay on screen and could no longer be closed: any popup closes when the
     mode changes. Its word changes width, so the row fits again. RELEASE CHECK: the collabMode button's first span, where Froala
     writes the mode's name, and findReplace.hidePopup with its 'findReplace.popup' name. */
  const modeIcon = ed => {
    const btn = ed.$tb[0].querySelector('[data-cmd="collabMode"]'), label = btn && btn.querySelector('span'); if (!label) return;
    const set = () => {
      const m = label.textContent.trim().toLowerCase();
      if (btn.dataset.mode && btn.dataset.mode !== m && ed.popups) { ed.popups.hideAll(); if (ed.findReplace && ed.popups.isVisible('findReplace.popup')) ed.findReplace.hidePopup(); }
      btn.dataset.mode = m; refit();
    };
    new MutationObserver(set).observe(label, { childList: true, characterData: true, subtree: true }); set();
  };
  core.hook('initialized', ed => { modeIcon(ed); fitToolbar(ed); });
  core.hook('calm', () => { if (toolbarFit) toolbarFit.open(false); });
  core.expose({ toolbarFit: () => toolbarFit });
  return { refit, get toolbarFit() { return toolbarFit; } };
});
