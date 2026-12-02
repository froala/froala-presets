  /* Toolbars in the Demo page's order (src/shared/toolbar-order.json). froalaToolbar(buttons) sorts and groups any set, or
     with none gives the Demo's toolbar on Froala's own buttons, the same at every width; on a phone a set of more than ten
     folds into Froala's More groups in that order. RELEASE CHECK, Froala's command names in the order file. */
  const FROALA_TOOLBAR = {{TOOLBAR}};
  const froalaToolbar = (buttons = FROALA_TOOLBAR.standard) => {
    const { order, phone } = FROALA_TOOLBAR, known = new Set(order.flat());
    const all = [...new Set(buttons.flat())].filter(b => b !== '|'), own = all.filter(b => !known.has(b));
    const rows = order.map(g => g.filter(b => all.includes(b))).filter(g => g.length);
    if (own.length) rows.push(own);
    let xs = rows;
    if (all.length > 10) {
      xs = {};
      order.forEach((g, i) => g.filter(b => all.includes(b)).forEach(b => (xs[phone[i]] = xs[phone[i]] || { buttons: [] }).buttons.push(b)));
      if (own.length) (xs.moreMisc = xs.moreMisc || { buttons: [] }).buttons.push(...own);
      Object.entries(xs).forEach(([k, g]) => { g.buttonsVisible = k === 'history' ? g.buttons.length : 0; });
    }
    return { toolbarButtons: rows, toolbarButtonsMD: rows, toolbarButtonsSM: rows, toolbarButtonsXS: xs };
  };
