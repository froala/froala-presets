  /* Font size stepper and zoom. The minus and plus around the size box, and a zoom dropdown, as in a word processor. */
  function stepperAndZoom(FroalaEditor) {
    const size = ed => { const el = ed.selection.element(); return Math.round(parseFloat(getComputedStyle(el && el.nodeType === 1 ? el : ed.el).fontSize)) || 16; };
    const step = d => function () { this.fontSize.apply(`${Math.min(96, Math.max(8, size(this) + d))}px`); };
    FroalaEditor.DefineIcon('fontSizeDown', { NAME: 'minus', template: 'line', PATH: 'M6 12h12' });
    FroalaEditor.DefineIcon('fontSizeUp', { NAME: 'plus', template: 'line', PATH: 'M12 6v12M6 12h12' });
    FroalaEditor.RegisterCommand('fontSizeDown', { title: 'Decrease font size', focus: true, undo: true, refreshAfterCallback: true, callback: step(-1) });
    FroalaEditor.RegisterCommand('fontSizeUp', { title: 'Increase font size', focus: true, undo: true, refreshAfterCallback: true, callback: step(1) });
    /* Zoom, as Google Docs lists it: Fit, a line, then the steps. Fit is the zoom at which the page fills the window's width, and
       it keeps fitting as the window changes; the page's width is the host's to know (zoomFit), and without it Fit is 100%. The
       option zoom takes a number or 'fit'. Keys with two decimals keep this order; whole-number keys such as '1' would jump to
       the front of the list. */
    FroalaEditor.DEFAULTS.zoom = 1;
    FroalaEditor.DEFAULTS.zoomFit = null;
    const STEPS = ['0.50', '0.75', '0.90', '1.00', '1.25', '1.50', '2.00'];
    const pct = z => `${Math.round(z * 100)}%`;
    FroalaEditor.PLUGINS.pageZoom = function (editor) {
      let fits = false;
      const fitZoom = () => { const f = editor.opts.zoomFit, z = typeof f === 'function' ? +f(editor) : 1; return Math.min(2, Math.max(0.25, Math.floor((z || 1) * 100) / 100)); };
      /* Sets the zoom, a number or 'fit', and tells the host: zoom.changed with the zoom and whether it fits. */
      const set = val => {
        const fit = val === 'fit', z = fit ? fitZoom() : +val || 1, same = fit === fits && z === editor.opts.zoom;
        fits = fit; editor.opts.zoom = z; editor.el.style.zoom = z;
        if (editor.$tb) editor.button.refresh(editor.$tb.find('.fr-command[data-cmd="zoom"]'));
        if (!same) editor.events.trigger('zoom.changed', [z, fit]);
      };
      return {
        _init() {
          const start = editor.opts.zoom; editor.opts.zoom = 1;
          if (start === 'fit' || +start !== 1) set(start);
          const ro = new ResizeObserver(() => { if (fits) requestAnimationFrame(() => { if (fits) set('fit'); }); });
          ro.observe(editor.$wp[0]); editor.events.on('destroy', () => ro.disconnect());
        },
        set, fits: () => fits, label: () => (fits ? 'Fit' : pct(editor.opts.zoom))
      };
    };
    FroalaEditor.RegisterCommand('zoom', {
      title: 'Zoom', type: 'dropdown', focus: false, undo: false, refreshAfterCallback: true, displaySelection: true, defaultSelection: '100%', displaySelectionWidth: 46,
      html() {
        const item = (v, t) => `<li role="presentation"><a class="fr-command" tabIndex="-1" role="option" aria-selected="false" data-cmd="zoom" data-param1="${v}" title="${t}">${t}</a></li>`;
        return `<ul class="fr-dropdown-list" role="presentation">${item('fit', 'Fit')}<li class="frx-zoom-line" role="separator"></li>${STEPS.map(v => item(v, pct(+v))).join('')}</ul>`;
      },
      /* Froala refreshes the toolbar after a command only while the text has focus, and zoom leaves focus where it was, so the
         label is refreshed by pageZoom.set; otherwise it would show 100% until the next click in the text. */
      callback(cmd, val) { this.pageZoom.set(val); },
      refresh($btn) { $btn.find('> span').text(this.pageZoom ? this.pageZoom.label() : pct(+this.opts.zoom || 1)); },
      /* The list marks the zoom in use, as every list of values does. */
      refreshOnShow($btn, $dropdown) {
        const fit = this.pageZoom && this.pageZoom.fits(), z = +this.opts.zoom || 1;
        $dropdown.find('.fr-command[data-param1]').each((i, a) => { const v = a.getAttribute('data-param1'), on = fit ? v === 'fit' : v !== 'fit' && Math.abs(+v - z) < 0.005; a.classList.toggle('fr-active', on); a.setAttribute('aria-selected', String(on)); });
      }
    });
  }
  define('stepperAndZoom', stepperAndZoom, `.frx-zoom-line{height:1px;margin:6px 0;background:currentColor;opacity:.16}`);
