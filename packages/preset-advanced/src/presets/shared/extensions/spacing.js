  /* Line & paragraph spacing, as in Google Docs: Froala's line height button grown into the full list. Line heights (the
     editor's lineHeights option), space before and after each paragraph, custom spacing, and the print controls that keep a
     paragraph with the next, keep its lines on one page, avoid a single line at the top or bottom of a page, and start a
     new page. The values are plain CSS on each paragraph, so they print and travel with the HTML. Options: spacingCustom, a
     function the host opens its custom spacing dialog with. Event: spacing.changed, with a sentence saying what changed. */
  const FLOW = { keepNext: ['breakAfter', 'avoid', 'Keep with next'], keepLines: ['breakInside', 'avoid', 'Keep lines together'], noSingle: ['orphans', '2', 'Prevent single lines'], breakBefore: ['breakBefore', 'page', 'Add page break before'] };
  /* The list the dropdown and a host's menu both show. */
  const spacingItems = lineHeights => [...Object.entries(lineHeights || {}).map(([t, v]) => ({ v, t, kind: 'line' })), '-',
    { v: 'before', t: 'Add space before paragraph', kind: 'space' }, { v: 'after', t: 'Add space after paragraph', kind: 'space' }, '-',
    { v: 'custom', t: 'Custom spacing', kind: 'custom' }, '-', ...Object.entries(FLOW).map(([v, f]) => ({ v, t: f[2], kind: 'flow' }))];
  /* The dropdown's markup. Froala builds the toolbar before the plugins exist, so it comes from the options alone. */
  const spacingList = lineHeights => `<ul class="fr-dropdown-list sp-list" role="presentation">${spacingItems(lineHeights).map(x => (x === '-' ? '<li class="sp-sep" role="separator"></li>'
    : `<li role="presentation"><a class="fr-command" tabindex="-1" role="option" data-cmd="spacing" data-param1="${x.v}" title="${esc(x.t)}">${esc(x.t)}</a></li>`)).join('')}</ul>`;
  function spacingMenu(FroalaEditor) {
    FroalaEditor.DEFAULTS.spacingCustom = null;
    FroalaEditor.PLUGINS.spacing = function (editor) {
      const blocks = () => editor.selection.blocks().filter(b => b && b !== editor.el && editor.el.contains(b) && /^(P|H[1-6]|LI|BLOCKQUOTE|PRE|DIV|TD|TH)$/.test(b.tagName));
      /* A table cell takes no margin, so the space before and after its text is the cell's padding, as Google Docs spaces a cell's lines. */
      const room = (b, side) => (/^T[DH]$/.test(b.tagName) ? 'padding' : 'margin') + side;
      const first = () => blocks()[0];
      const lines = () => Object.values(editor.opts.lineHeights || {});
      const spaced = side => { const b = first(); return !!b && parseFloat(getComputedStyle(b)[room(b, side)]) > 0; };
      const tell = msg => editor.events.trigger('spacing.changed', [msg]);
      const restyle = fn => {
        const bs = blocks(); if (!bs.length) { tell('Put the caret in a paragraph first.'); return false; }
        editor.undo.saveStep(); fn(bs); editor.undo.saveStep(); editor.events.trigger('contentChanged'); return true;
      };
      const api = {
        /* A line spacing is on when the paragraph sets it, or, setting none, when its text runs at that spacing, so the list
           always marks the spacing in use, as Google Docs ticks it. */
        isOn(v) {
          const b = first(); if (!b) return false;
          if (lines().includes(v)) { if (b.style.lineHeight) return b.style.lineHeight === v; const cs = getComputedStyle(b); return Math.abs(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) - parseFloat(v)) < 0.02; }
          const f = FLOW[v]; return !!f && b.style[f[0]] === f[1];
        },
        label(v) {
          if (v === 'before') return `${spaced('Top') ? 'Remove' : 'Add'} space before paragraph`;
          if (v === 'after') return `${spaced('Bottom') ? 'Remove' : 'Add'} space after paragraph`;
          return (spacingItems(editor.opts.lineHeights).find(x => x.v === v) || {}).t;
        },
        apply(v) {
          if (lines().includes(v)) { editor.lineHeight.apply(v); return; }
          if (v === 'custom') { if (editor.opts.spacingCustom) editor.opts.spacingCustom(editor); return; }
          if (v === 'before' || v === 'after') {
            const side = v === 'before' ? 'Top' : 'Bottom', add = !spaced(side);
            if (restyle(bs => bs.forEach(b => { b.style[room(b, side)] = add ? '12pt' : '0'; }))) tell(`${add ? 'Added' : 'Removed'} the space ${v} the paragraph.`);
            return;
          }
          const f = FLOW[v]; if (!f) return;
          const on = !api.isOn(v);
          if (restyle(bs => bs.forEach(b => { b.style[f[0]] = on ? f[1] : ''; if (v === 'noSingle') b.style.widows = on ? '2' : ''; }))) tell(`${f[2]} ${on ? 'on' : 'off'}. It shows when you print or save as PDF.`);
        },
        /* The first paragraph's line spacing and its space before and after in points, for a custom spacing dialog. */
        current() {
          const b = first(); if (!b) return null;
          const cs = getComputedStyle(b), pt = px => Math.round(parseFloat(px) * 0.75);
          return { line: b.style.lineHeight || Math.round(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) * 100) / 100 || 1.15, before: pt(cs[room(b, 'Top')]), after: pt(cs[room(b, 'Bottom')]) };
        },
        set({ line, before, after }) {
          if (restyle(bs => bs.forEach(b => { b.style.lineHeight = String(line); b.style[room(b, 'Top')] = `${before}pt`; b.style[room(b, 'Bottom')] = `${after}pt`; }))) tell(`Line spacing ${line}, ${before} pt before and ${after} pt after.`);
        },
        /* Ticks what is set and words space before and after as Add or Remove, each time the dropdown opens. */
        sync(menu) {
          menu.querySelectorAll('[data-cmd="spacing"]').forEach(a => {
            const v = a.dataset.param1, on = lines().includes(v) || FLOW[v] ? api.isOn(v) : null;
            if (v === 'before' || v === 'after') a.textContent = a.title = api.label(v);
            a.classList.toggle('sp-on', !!on); if (on !== null) a.setAttribute('aria-selected', String(!!on));
          });
        }
      };
      return api;
    };
    FroalaEditor.DefineIcon('spacing', Object.assign({}, FroalaEditor.ICONS.lineHeight));
    FroalaEditor.RegisterCommand('spacing', {
      type: 'dropdown', title: 'Line & paragraph spacing', focus: true, undo: false, refreshAfterCallback: true,
      html() { return spacingList(this.opts.lineHeights); },
      callback(cmd, v) { this.spacing.apply(v); },
      refreshOnShow($btn, $dropdown) { this.spacing.sync($dropdown[0]); }
    });
  }
  HELPERS.spacingItems = spacingItems;
  define('spacing', spacingMenu, `.fr-toolbar [data-cmd="spacing"].fr-active + .fr-dropdown-menu .fr-dropdown-wrapper{max-height:none!important;height:auto!important}
.fr-toolbar [data-cmd="spacing"].fr-active + .fr-dropdown-menu .fr-dropdown-content{max-height:none!important;overflow:visible!important}
.sp-list{min-width:248px;padding:6px 0!important}
.sp-list a{position:relative;padding:0 16px 0 40px!important;white-space:nowrap}
.sp-list a.sp-on::before{content:"";position:absolute;left:14px;top:50%;width:16px;height:16px;margin-top:-8px;background:currentColor;-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/contain no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M5 12.5l4.5 4.5L19 7.5'/%3E%3C/svg%3E") center/contain no-repeat}
.fr-dropdown-menu .fr-dropdown-list.sp-list li.sp-sep{height:1px;margin:8px 0!important;padding:0!important;background:var(--paper-line,#E3E7ED)}`);
