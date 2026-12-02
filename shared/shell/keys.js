/* ===== keys.js. Keys: labels as each platform writes them, Froala's shortcuts window with the preset's list (preset.help, as
   [heading, [[keys, what they do]]]), and tooltip timing. ===== */
FroalaShell.module('keys', ['runtime', 'core', 'preset'], ({ runtime, core, preset }) => {
  const { $, esc, MAC } = runtime;
  const helpSets = () => preset.help.map(([title, rows]) => ({ title, commands: rows.map(([k, desc]) => ({ val: kb(k), desc })) }));
  /* Key labels as each platform writes them: ⌥⇧⌘Z in Apple's modifier order on a Mac, Ctrl+Shift+Z elsewhere. */
  const KEY_ORDER = ['Ctrl', 'Alt', 'Shift', 'Mod'], KEY_GLYPH = { Ctrl: '⌃', Alt: '⌥', Shift: '⇧', Mod: '⌘' };
  const kb = k => {
    if (!k) return '';
    const mods = k.split(/\+(?=.)/), key = mods.pop();
    if (!MAC) return [...mods.map(m => (m === 'Mod' ? 'Ctrl' : m)), key].join('+');
    const glyphs = mods.sort((a, b) => KEY_ORDER.indexOf(a) - KEY_ORDER.indexOf(b)).map(m => KEY_GLYPH[m] || m).join('');
    return glyphs + (glyphs && key.length > 1 ? ' ' : '') + key;
  };
  /* The Mac key symbols are small in the mono font, so they are set in the system font at the size of the letters. */
  const kbHtml = k => esc(kb(k)).replace(/[⌘⇧⌥⌃]/g, m => `<span class="kb-sym">${m}</span>`);
  /* Toolbar tooltips wait half a second, as in Google Docs, so they do not flash past while the pointer crosses the toolbar.
     Once one has shown, the next button's shows at once, until the pointer rests off the buttons for a moment. The capture
     runs before Froala hides the tooltip, so it can still see whether one was showing. RELEASE CHECK: .fr-tooltip.fr-visible, and
     .fr-btn in .fr-toolbar and .fr-popup. */
  let tipWarm = 0;
  document.addEventListener('pointerout', e => {
    if (!e.target.closest || !e.target.closest('.fr-toolbar .fr-btn, .fr-popup .fr-btn')) return;
    const t = $('.fr-tooltip.fr-visible'); if (!t || +getComputedStyle(t).opacity < .5) return;
    document.documentElement.classList.add('tips-warm'); clearTimeout(tipWarm);
    tipWarm = setTimeout(() => document.documentElement.classList.remove('tips-warm'), 700);
  }, { capture: true, signal: core.signal });
  core.track(() => { clearTimeout(tipWarm); document.documentElement.classList.remove('tips-warm'); });

  if (preset.help) core.froalaOptions(() => ({ helpSets: helpSets() }));
  return { kb, kbHtml };
});
