/* ===== full-screen.js. Full screen, the bars that stay under the site navigation, Escape for Froala windows, version history. ===== */
FroalaShell.module('fullScreen', ['runtime', 'core', 'options'], ({ runtime, core, options }) => {
  const { $, $$ } = runtime;
  /* Full screen. The whole window covers the page and the browser goes full screen around it, its tabs and address bar
     gone. Where the browser has no full screen for a page (an iPhone, a frame that does not allow it), the window still
     covers the page. The page goes full screen, not the window, because Froala's popups hang off the page body and would
     not show outside a full screen element; they are lifted above the window. Esc leaves, after closing whatever menu or
     popup is open first: Chromium browsers hand Esc to the page through the keyboard lock (holding Esc leaves at once),
     the others take Esc themselves and leave at the first press, so the window closes Froala's popups as it leaves. */
  let full = false, held = false;
  const fullBtn = $('#btn-full'), root = document.documentElement, keys = navigator.keyboard;
  const leaveBrowserFull = () => { if (!held) return; held = false; if (keys && keys.unlock) keys.unlock(); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); };
  const setFull = on => {
    if (on === full) return; full = on;
    core.studio.classList.toggle('is-full', on); root.classList.toggle('studio-full', on);
    /* A toggle keeps its name and says its state, so only the tooltip changes. */
    fullBtn.setAttribute('aria-pressed', String(on)); fullBtn.title = on ? 'Exit full screen (Esc)' : 'Full screen';
    if (on) fullBtn.setAttribute('aria-keyshortcuts', 'Escape'); else fullBtn.removeAttribute('aria-keyshortcuts');
    /* Froala's own Full screen button shows the state too. RELEASE CHECK: fr-active on a toolbar button. */
    if (core.heroEditor) core.heroEditor.$tb.find('[data-cmd="fullscreen"]').toggleClass('fr-active', on);
    /* The browser asks for a click, so a full screen started from a script stays inside the page. Left again before the
       browser answers, it leaves at once. */
    if (on && document.fullscreenEnabled && !document.fullscreenElement) {
      root.requestFullscreen({ navigationUI: 'hide' }).then(() => { held = true; if (!full) leaveBrowserFull(); else if (keys && keys.lock) return keys.lock(['Escape']); return undefined; }).catch(() => {});
    }
    /* RELEASE CHECK: popups.hideAll, Froala's popups module. */
    if (!on) { leaveBrowserFull(); if (core.heroEditor) core.heroEditor.popups.hideAll(); }
    requestAnimationFrame(core.fitHeight);
    if (on) core.say('Full screen. Press Esc to leave.', 3500);
  };
  fullBtn.addEventListener('click', () => setFull(!full));
  /* The browser left full screen itself, on Esc or its own control, so the window leaves too. */
  document.addEventListener('fullscreenchange', () => { if (held && !document.fullscreenElement) { held = false; setFull(false); } }, { signal: core.signal });
  /* The top bar and the toolbar stick under the host's own fixed header, options.stickyUnder (the site's navigation on the Demo
     page; window.css). Their offsets follow the heights of that header and the bar, and the window marks when they are pinned,
     for the toolbar's shadow. */
  const siteHead = options.stickyUnder, studioBar = $('.studio-bar', core.studio);
  if (siteHead && studioBar) {
    const setHead = () => { document.documentElement.style.setProperty('--site-head', `${siteHead.offsetHeight}px`); core.studio.style.setProperty('--studio-bar', `${studioBar.offsetHeight}px`); };
    setHead(); const heights = core.track(new ResizeObserver(setHead)); heights.observe(siteHead); heights.observe(studioBar);
    core.track(() => document.documentElement.style.removeProperty('--site-head'));
    const pinned = () => { const r = core.studio.getBoundingClientRect(), h = siteHead.offsetHeight; core.studio.classList.toggle('tb-stuck', r.top < h - 1 && r.bottom > h); };
    addEventListener('scroll', pinned, { passive: true, signal: core.signal }); pinned();
  }
  /* What Esc closes before it leaves full screen. RELEASE CHECK: fr-active on Froala's open .fr-popup, .fr-modal and .fr-dropdown. */
  const somethingOpen = () => $$('.mb-menu:not([hidden]), .fr-popup.fr-active, .fr-modal.fr-active, .studio-layer:not([hidden]), .fr-dropdown.fr-active').some(el => el.offsetWidth);
  /* Capture, so the check runs before Froala's own Esc closes a popup. */
  addEventListener('keydown', e => { if (e.key === 'Escape' && full && !somethingOpen()) { e.preventDefault(); setFull(false); fullBtn.focus(); } }, { capture: true, signal: core.signal });
  /* A window destroyed in full screen gives the page back. */
  core.track(() => { root.classList.remove('studio-full'); leaveBrowserFull(); });
  /* Froala's own full screen covers only the editor box. The whole window goes full screen instead. */
  core.froalaEvents({ 'commands.before'(cmd) { if (cmd === 'fullscreen') { setFull(!full); return false; } return undefined; } });
  core.expose({}, () => ({ full }));
  return { get full() { return full; }, setFull };
});
