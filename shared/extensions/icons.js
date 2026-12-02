  /* Line icons for the extension buttons, drawn like the rest of the toolbar. RELEASE CHECK: FroalaEditor.SVG and the AI review's
     icon names (aiCollabReviewEyeClosed, aiCollabReviewEyeOpen). */
  function lineIcons(FroalaEditor) {
    /* Clear formatting as the T with a stroke that word processors use (Material format_clear, Apache 2.0), instead of Froala's A. */
    FroalaEditor.SVG.clearFormatting = 'M3.27 5L2 6.27l6.97 6.97L6.5 19h3l1.57-3.66L16.73 21 18 19.73 3.55 5.27 3.27 5zM6 5v.18L8.82 8h2.4l-.72 1.68 2.1 2.1L14.21 8H20V5H6z';
    FroalaEditor.DefineIconTemplate('line', '<svg class="fr-svg" focusable="false" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="[PATH]" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>');
    /* The AI rewrite card toggles between the proposed text and the changes. A page with a plus and a minus says that better than an eye. */
    ['aiCollabReviewEyeClosed', 'aiCollabReviewEyeOpen'].forEach(name => FroalaEditor.DefineIcon(name, { NAME: 'changes', template: 'line', PATH: 'M9 3.5h7.5l4 4V18H9zM5.5 7v13.5H16M14.75 8.5v5M12.25 11h5M12.25 15.5h5' }));
  }
  define('lineIcons', lineIcons,
    /* Froala's stylesheet fills every toolbar icon path, which would fill the line icons too. */
    '.fr-svg path[fill="none"]{fill:none!important}');
