/* ===== preset.js. The Advanced preset's config: everything the shell modules read as preset. The toolbar, the fonts and the
   palette Froala gets, Google Docs' names and keys, the shortcuts window, the modes, the templates and building blocks, the
   page to start from, the menus and the Froala plugins to load. A product cloned from this preset changes this file, its
   window and its sample content, and leaves src/presets/shared alone (src/presets/README.md).
   The config is made once, before any module starts; a function in it, such as a menu item's run, may use the modules this
   file names when it runs. ===== */
FroalaShell.preset('advanced', ['runtime', 'core', 'title', 'documents', 'fullScreen', 'versions', 'rail', 'outline', 'details', 'downloads', 'pages', 'pageSetup', 'templates', 'review', 'variables', 'textCase', 'menuSearch', 'popups', 'adapters'], ({ runtime, core, title, documents, fullScreen, versions, rail, outline, details, downloads, pages, pageSetup, templates, review, variables, textCase, menuSearch, popups, adapters }) => {
  const { esc, escAttr, is } = runtime;
  /* Toolbar. One row: the word processor toolbar people know, in Google Docs' order. All features adds the rest of what Froala
     ships at the end of the same row, and Simple keeps a basic set. What does not fit waits under More (ToolbarFit, shared/shell/toolbar-fit.js). */
  const DOCS_ROW = [['undo', 'redo', 'print'], ['zoom'], ['paragraphFormat'], ['fontFamily'], ['fontSizeDown', 'fontSize', 'fontSizeUp'], ['bold', 'italic', 'underline', 'textColor', 'backgroundColor'],
    ['insertLink', 'collabAddComment', 'insertImage'], ['align', 'spacing', 'todoList', 'formatUL', 'formatOL', 'outdent', 'indent', 'clearFormatting'], ['collabMode']];
  /* All features' groups, the ones other editors use: text, insert, symbols, templates and variables, AI, review, document and
     view. Templates and variables are menu items in Advanced, Insert, Template and Insert, Variable, as in Google Docs (owner, 28
     October). Commands people rarely reach for in a toolbar (select all, show blocks, PDF, table of contents, help) stay in the menus. */
  const MORE_ROWS = [['strikeThrough', 'subscript', 'superscript', 'inlineClass', 'paragraphStyle'], ['insertTable', 'insertVideo', 'insertFiles', 'codeSnippet', 'insertHR', 'pageBreak', 'insertAnchor'],
    ['emoticons', 'specialCharacters'], ['insertTemplate', 'mergeField'], ['aiAssist', 'aiImproveWriting', 'aiChangeTone', 'aiTranslateTo', 'aiChatAssistant'],
    ['trackChanges', 'collabPanel', 'versionControl'], ['findReplaceButton', 'import_from_word', 'export_to_word'], ['html', 'markdown', 'fullscreen']];
  /* Simple's buttons, a basic set from the first row. */
  const SIMPLE_ROW = [['undo', 'redo'], ['paragraphFormat'], ['bold', 'italic', 'underline'], ['insertLink', 'insertImage'], ['formatUL', 'formatOL']];

  /* Each option is drawn in its own font. Keys use single quotes because Froala writes them into a style attribute. */
  const FONTS = { 'Arial,Helvetica,sans-serif': 'Arial', "'Courier New',Courier,monospace": 'Courier New', 'Georgia,serif': 'Georgia', "'JetBrains Mono',monospace": 'JetBrains Mono',
    'Lato,sans-serif': 'Lato', 'Merriweather,serif': 'Merriweather', 'Montserrat,sans-serif': 'Montserrat', 'Nunito,sans-serif': 'Nunito', "'Open Sans',sans-serif": 'Open Sans',
    'Roboto,sans-serif': 'Roboto', "'Times New Roman',Times,serif": 'Times New Roman', "'Trebuchet MS',sans-serif": 'Trebuchet MS', 'Verdana,Geneva,sans-serif': 'Verdana' };
  /* Five free Google fonts join the system ones. Their stylesheet loads with the editor, so the list shows each in its own face. */
  const GOOGLE_FONTS = 'https://fonts.googleapis.com/css2?family=Lato:wght@400;700&family=Merriweather:wght@400;700&family=Montserrat:wght@400;700&family=Open+Sans:wght@400;700&family=Roboto:wght@400;700&display=swap';
  /* Google Docs' line spacings, and 1.7, the spacing the document's own text runs at (window.css), so the list always has the
     spacing in use to mark, as the size list has 17. */
  const LINE = { Single: '1', '1.15': '1.15', '1.5': '1.5', '1.7': '1.7', Double: '2' };
  /* The text and highlight palette: ten columns, greys, full colors, then three lighter and three darker rows of each, as
     in Google Docs. These are colors for the document, not the page's own palette. */
  const PALETTE = [
    '#000000', '#434343', '#666666', '#999999', '#B7B7B7', '#CCCCCC', '#D9D9D9', '#EFEFEF', '#F3F3F3', '#FFFFFF',
    '#980000', '#FF0000', '#FF9900', '#FFFF00', '#00FF00', '#00FFFF', '#4A86E8', '#0000FF', '#9900FF', '#FF00FF',
    '#E6B8AF', '#F4CCCC', '#FCE5CD', '#FFF2CC', '#D9EAD3', '#D0E0E3', '#C9DAF8', '#CFE2F3', '#D9D2E9', '#EAD1DC',
    '#DD7E6B', '#EA9999', '#F9CB9C', '#FFE599', '#B6D7A8', '#A2C4C9', '#A4C2F4', '#9FC5E8', '#B4A7D6', '#D5A6BD',
    '#CC4125', '#E06666', '#F6B26B', '#FFD966', '#93C47D', '#76A5AF', '#6D9EEB', '#6FA8DC', '#8E7CC3', '#C27BA0',
    '#A61C00', '#CC0000', '#E69138', '#F1C232', '#6AA84F', '#45818E', '#3C78D8', '#3D85C6', '#674EA7', '#A64D79',
    '#85200C', '#990000', '#B45F06', '#BF9000', '#38761D', '#134F5C', '#1155CC', '#0B5394', '#351C75', '#741B47',
    '#5B0F00', '#660000', '#783F04', '#7F6000', '#274E13', '#0C343D', '#1C4587', '#073763', '#20124D', '#4C1130'];

  /* Google Docs' sizes, and the sizes the document's own styles use (17 text, 20, 28 and 32 headings), so the size in the box is
     always in the list to be marked. */
  const FONT_SIZES = ['8', '9', '10', '11', '12', '14', '16', '17', '18', '20', '24', '28', '30', '32', '36', '48', '60', '72', '96'];
  const PARAGRAPH_STYLES = { 'fr-lead': 'Lead paragraph', 'fr-callout': 'Callout', 'fr-fine': 'Fine print' };
  const INLINE_CLASSES = { 'fr-mark': 'Marker', 'fr-kbd': 'Keyboard key', 'fr-caps': 'Small caps' };
  /* Each palette colour named as Google Docs names it, for screen readers in Page setup: the greys, then a hue, light 3 to 1 above
     it and dark 1 to 3 below. */
  const PS_GREYS = ['black', 'dark gray 4', 'dark gray 3', 'dark gray 2', 'dark gray 1', 'gray', 'light gray 1', 'light gray 2', 'light gray 3', 'white'];
  const PS_HUES = ['red berry', 'red', 'orange', 'yellow', 'green', 'cyan', 'cornflower blue', 'blue', 'purple', 'magenta'];
  const PS_SHADES = [null, null, ['light', 3], ['light', 2], ['light', 1], ['dark', 1], ['dark', 2], ['dark', 3]];
  const PALETTE_NAMES = Object.fromEntries(PALETTE.map((c, i) => {
    const row = Math.floor(i / 10), hue = PS_HUES[i % 10], shade = PS_SHADES[row];
    const n = row === 0 ? PS_GREYS[i % 10] : shade ? `${shade[0]} ${hue} ${shade[1]}` : hue;
    return [c, n[0].toUpperCase() + n.slice(1)];
  }));
  /* A window under 600 pixels wide, a phone, opens at Fit, as Google Docs does there: the A4 sheet and its canvas strips fill the
     width instead of running off its side (stepper-zoom.js, Fit; pages.js, fitZoom). Only the first build: a zoom the reader
     picks afterwards stays for New and Make a copy. The core reads its zoom state after this function (core.js, build), so the
     start goes there. */
  let firstBuild = true;
  /* Headless (the package's options(), no window), there is no studio to measure, and the app sets its own zoom. */
  const phoneFit = () => { if (firstBuild && core.studio && core.studio.getBoundingClientRect().width < 600) core.O.fit = true; firstBuild = false; };
  /* Froala's options for this preset. The shell adds the height, the toolbar rows (toolbar), the host's people, user and AI
     (adapters) and what each feature needs (core.js). */
  const editor = FE => (phoneFit(), {
    attribution: false, language: 'en_docs', htmlExecuteScripts: false, placeholderText: 'Start writing', toolbarSticky: false,
    paragraphFormat: { N: 'Normal text', H1: 'Heading 1', H2: 'Heading 2', H3: 'Heading 3', H4: 'Heading 4', PRE: 'Code' },
    paragraphFormatSelection: true, fontFamilySelection: true, fontSizeSelection: true, paragraphDefaultSelection: 'Normal text',
    fontFamily: FONTS, fontSize: FONT_SIZES, lineHeights: LINE,
    /* Emoji in one list, every one in its place and no row of category icons over it (owner, 29 October 2026). The row would
       show a single tab, so window.css hides it. RELEASE CHECK: FE.DEFAULTS.emoticonsSet, a list of categories that each
       carry their emoticons. */
    emoticonsSet: [{ id: 'all', name: 'Emoji', code: '1f600', emoticons: (FE.DEFAULTS.emoticonsSet || []).flatMap(s => s.emoticons) }],
    emoticonsUseImage: false, colorsText: PALETTE, colorsBackground: [...PALETTE, 'REMOVE'], colorsStep: 10, tableColors: [...PALETTE, 'REMOVE'], tableColorsStep: 10, paragraphMultipleStyles: false,
    paragraphStyles: PARAGRAPH_STYLES, inlineClasses: INLINE_CLASSES,
    /* Every plugin Froala has loaded but Font Awesome, which the Demo leaves out (owner, 29 October 2026). */
    pluginsEnabled: Object.keys(FE.PLUGINS).filter(p => p !== 'fontAwesome'), quickInsertEnabled: false,
    /* The link popup keeps Back only; Froala's sample link list (Froala, Google, Facebook) is not part of this document. */
    linkInsertButtons: ['linkBack'],
    /* An image added by address or pasted from another site keeps its address instead of going through Froala's proxy
       (imageCORSProxy, cors-anywhere.froala.com); plans/site-hardening-plan.md, S7. */
    imageUploadRemoteUrls: false,
    aiSupplementalTermsAccepted: true, inlineSuggestions: false,
    aiChatWelcomeMessage: 'Ask about this document, or start with one of the actions below. In this demo the answers are scripted.',
    collabConfig: { panel: { defaultState: 'hidden' }, versionControl: { autoSaveEnabled: false } },
    /* Color pickers offer the palette and No color, without Froala's HEX field; Froala's own counters stay hidden, as the status
       line counts; selected text shows no buttons over it. */
    charCounterCount: false, wordCounterCount: false, colorsHEXInput: false, selectionActionButtons: []
  });
  /* The Froala plugins this preset loads (runtime/loader.js): the core in one download, the extras one by one. */
  const froala = {
    core: ['paragraph_format', 'lists', 'link', 'quote', 'align', 'table', 'char_counter', 'colors', 'font_family', 'font_size', 'line_height', 'emoticons', 'special_characters',
      'code_view', 'code_beautifier', 'fullscreen', 'print', 'markdown', 'track_changes', 'word_counter', 'quick_insert', 'page_break', 'word_paste', 'image', 'video', 'file',
      'inline_class', 'inline_style', 'paragraph_style', 'help', 'find_and_replace'],
    coreCss: ['table', 'char_counter', 'colors', 'emoticons', 'special_characters', 'code_view', 'fullscreen', 'markdown', 'quick_insert', 'page_break', 'image', 'video', 'file', 'help', 'find_and_replace'],
    extras: ['ai_assist', 'collaborative', 'code_snippet', 'link_to_anchor', 'files_manager', 'export_to_word', 'import_from_word', 'draggable', 'line_breaker', 'url', 'entities'],
    extrasCss: ['ai_assist', 'collaborative', 'code_snippet', 'files_manager', 'link_to_anchor', 'draggable', 'line_breaker'],
    /* TOAST UI only: no button uses Embedly, whose plugin adds cdn.embedly.com's script to every page it starts on, or Font
       Awesome, which pluginsEnabled leaves out (plans/site-hardening-plan.md, W3). */
    thirdParty: ['image_tui'], thirdPartyCss: ['image_tui']
  };
  /* The document's variables, [key, name, value], unless the host passes its own (adapters.variables). The Variables panel changes this list, and every rebuild of the editor keeps the
     changes. Plan and Renewal date have values, so the sample shows filled chips beside empty ones. */
  const VARIABLES = adapters.variables || [['first_name', 'First name', ''], ['company', 'Company', ''], ['plan', 'Plan', 'Team'], ['renewal_date', 'Renewal date', '1 March']];
  /* Froala's own words in Google Docs' sentence case ("Insert code snippet", not "Insert Code Snippet"), and Google Docs' names
     where they differ, through Froala's language option. Words that are names (Word, Markdown, AI) keep their capitals.
     RELEASE CHECK: a Froala update can add Title Case strings; they are lowered on their own, names need adding to KEEP. */
  const DOCS_NAMES = {
    'Font family': 'Font', 'Paragraph format': 'Styles', 'Background color': 'Highlight color', 'Ordered list': 'Numbered list',
    'Unordered list': 'Bulleted list', 'Code view': 'HTML source', 'Fullscreen': 'Full screen', 'Line height': 'Line spacing', 'Emoticons': 'Emoji',
    'Inline class': 'Inline style', 'Version control': 'Version history', 'Accept single change': 'Accept change', 'Reject single change': 'Reject change',
    'Ask AI to generate or refine text, adjusting its tone and language.': 'Ask AI', 'Open the AI chat assistant panel': 'AI chat',
    'Image cannot be loaded from the passed link.': 'This image could not be loaded. Check the address or the file, then try again.',
    'Save this version': 'Name current version', 'View version history': 'See version history', 'Shortcuts': 'Keyboard shortcuts', 'comment or tag with @': 'Comment, or mention someone with @', 'Insert anchor': 'Add bookmark', 'Anchor name': 'Bookmark name', 'Enter the anchor name without space': 'A name without spaces',
    'Align left': 'Left align', 'Align center': 'Center align', 'Align right': 'Right align', 'Align justify': 'Justify', 'Switch mode': 'Editing mode',
    'Edit document with real-time sync': 'Edit document directly', 'Add suggestions as yjs-tracked changes': 'Edits become suggestions', 'Read-only — no edits allowed': 'Read or print final document'
  };
  const KEEP = new Set(['Froala', 'Word', 'Markdown', 'Google', 'Microsoft', 'Awesome', 'Prism', 'Unicode', 'English', 'Latin', 'Greek', 'Cyrillic', 'Docs']);
  /* Google Docs' keys. Froala's own clash with it and with the browser: Cmd+S (strikethrough, Save page elsewhere), Cmd+D
     (bookmark, the browser's bookmark), Cmd+P (insert files, Print everywhere else) and Cmd+M (comment, which minimizes the
     window on a Mac). They move to Google Docs' keys, and Google Docs' keys for styles, lists, alignment and scripts are added.
     Froala runs a shortcut's command without its value, so the added ones arrive as docsKey and run in docsKey() below.
     RELEASE CHECK: SHORTCUTS_MAP and its key format ('^' Shift, '@' Alt, then the key code) are Froala internals. */
  const DOCS_KEYS = [
    [55, 'formatOL', true, false, '7'], [56, 'formatUL', true, false, '8'], [57, 'todoList', true, false, '9'],
    [48, 'N', false, true, '0'], [49, 'H1', false, true, '1'], [50, 'H2', false, true, '2'], [51, 'H3', false, true, '3'], [52, 'H4', false, true, '4'],
    [76, 'left', true, false, 'L'], [69, 'center', true, false, 'E'], [82, 'right', true, false, 'R'], [74, 'justify', true, false, 'J'],
    [220, 'clearFormatting', false, false, '\\'], [190, 'superscript', false, false, '.'], [188, 'subscript', false, false, ','],
    [190, 'fontSizeUp', true, false, '.'], [188, 'fontSizeDown', true, false, ','], [72, 'replace', true, false, 'H'], [83, 'save', false, false, 'S']
  ];
  /* Froala's Keyboard shortcuts window, rewritten to list what this studio does: Cmd+P prints here, and the demo adds its own
     keys. Each one is checked in tools/qa/overview.js. */
  const HELP = [
    ['Common actions', [['Mod+C', 'Copy'], ['Mod+X', 'Cut'], ['Mod+V', 'Paste'], ['Mod+Shift+V', 'Paste without formatting'], ['Mod+Z', 'Undo'], ['Mod+Shift+Z', 'Redo'], ['Mod+F', 'Find'], ['Mod+Shift+H', 'Find and replace'], ['Mod+P', 'Print']]],
    ['Insert', [['Mod+K', 'Link'], ['Mod+Alt+M', 'Comment'], ['Mod+Shift+I', 'AI Assist'], ['@', 'Mention a person'], ['/', 'Insert menu, on an empty line']]],
    ['Text', [['Mod+A', 'Select all'], ['Mod+B', 'Bold'], ['Mod+I', 'Italic'], ['Mod+U', 'Underline'], ['Mod+Shift+X', 'Strikethrough'], ['Mod+.', 'Superscript'], ['Mod+,', 'Subscript'], ['Mod+Shift+.', 'Increase font size'], ['Mod+Shift+,', 'Decrease font size'], ['Mod+\\', 'Clear formatting']]],
    ['Paragraphs', [['Mod+Alt+0', 'Normal text'], ['Mod+Alt+1', 'Heading 1'], ['Mod+Alt+2', 'Heading 2'], ['Mod+Alt+3', 'Heading 3'], ['Mod+Alt+4', 'Heading 4'], ['Mod+Shift+L', 'Left align'], ['Mod+Shift+E', 'Center align'], ['Mod+Shift+R', 'Right align'], ['Mod+Shift+J', 'Justify'], ['Mod+Shift+7', 'Numbered list'], ['Mod+Shift+8', 'Bulleted list'], ['Mod+Shift+9', 'Checklist'], ['Mod+]', 'Increase indent'], ['Mod+[', 'Decrease indent'], ["Mod+'", 'Quote'], ["Mod+Shift+'", 'Remove one quote level']]],
    ['Images and video', [['Mod++', 'Larger, hold to speed up'], ['Mod+-', 'Smaller, hold to speed up']]],
    ['Tables', [['Alt+Space', 'Select the cell'], ['Shift+Arrow keys', 'Extend the selection']]],
    ['Moving around', [['Mod+/', 'Keyboard shortcuts'], ['Alt+/', 'Search the menus'], ['Alt+F10', 'Focus the toolbar'], ['Esc', 'Close and return to the text']]]
  ];
  const MODES = {
    editing: ['Edit document directly', 'pen', 'Editing. Changes go straight into the document.'],
    suggesting: ['Edits become suggestions', 'suggest', 'Suggesting. Your edits arrive as suggestions in the margin.'],
    viewing: ['Read or print final document', 'eye', 'Viewing. The document is read only.']
  };
  const toggleOpt = (key, label) => ed => { ed.opts[key] = !ed.opts[key]; core.say(`${label} ${ed.opts[key] ? 'on' : 'off'}.`); };
  const imageFrom = layer => ed => { ed.commands.exec('insertImage'); ed.commands.exec(layer); };
  /* Templates. Ready-made documents and sections, searched by name and inserted at the caret, as in a word processor.
     Their fields are the document's variables (VARIABLES), so renaming one in the Variables panel renames them too. */
  const mf = key => `<span class="frx-merge" contenteditable="false" data-field="${escAttr(key)}">${esc((VARIABLES.find(([k]) => k === key) || [key, key])[1])}</span>`;
  const TPL_ICON = { mail: 'M3.5 5.5h17v13h-17zM3.5 7l8.5 6 8.5-6', sign: 'M4 18c3-1 4-7 6-7s1 6 4 6 3-3 6-3M4 21h16', head: 'M4 4h16v16H4zM4 9h16M8 6.5h4', table: 'M4 5h16v14H4zM4 10h16M4 14.5h16M10 5v14', bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6M9 16h3', shield: 'M12 21s7-3.5 7-9.5V5l-7-2.5L5 5v6.5C5 17.5 12 21 12 21zM9 12l2 2 4-4', report: 'M5 3h10l4 4v14H5zM9 17v-4M12 17v-7M15 17v-2' };
  const TEMPLATES = [
    { name: 'Signature, multi-line', desc: 'Signature line with name and company variables', icon: 'sign',
      html: `<p><br></p><p>Signed&nbsp; ____________________</p><p>Name&nbsp; ${mf('first_name')}</p><p>Company&nbsp; ${mf('company')}</p><p>Date&nbsp; ____________________</p><p><br></p>` },
    { name: 'Company letterhead', desc: 'Name, address and contact details across the top', icon: 'head',
      html: `<table style="width:100%"><tbody><tr><td style="width:50%"><p><span style="font-size:24px"><strong>Northwind</strong> Press</span></p></td><td style="width:50%"><p>hello@northwind.example</p><p>180 Harbor Street, Boston, MA 02110</p><p>+1 617 555 0100</p></td></tr></tbody></table><p><br></p>` },
    { name: 'Projections table', desc: 'Annual financial projections with change', icon: 'table',
      html: `<table style="width:100%"><thead><tr><th colspan="4">Financial projections</th></tr><tr><th><br></th><th>FY 2026</th><th>FY 2027 (projected)</th><th>Change (%)</th></tr></thead><tbody><tr><td>Revenue ($M)</td><td>8</td><td>10</td><td>25</td></tr><tr><td>Net profit ($M)</td><td><br></td><td><br></td><td><br></td></tr><tr><td>Cash flow ($M)</td><td><br></td><td><br></td><td><br></td></tr><tr><td>ROI (%)</td><td><br></td><td><br></td><td><br></td></tr></tbody></table><p><br></p>` },
    { name: 'Balance sheet', desc: 'Assets, liabilities and equity, this year and last', icon: 'table',
      html: `<table style="width:100%"><thead><tr><th colspan="4">Balance sheet</th></tr><tr><th>Group</th><th>Item</th><th>This year ($)</th><th>Last year ($)</th></tr></thead><tbody>${[['Assets', ['Current assets', 'Non-current assets', 'Total assets']], ['Liabilities', ['Current liabilities', 'Non-current liabilities', 'Total liabilities']], ['Equity', ['Share capital', 'Retained earnings', 'Total equity']]].map(([g, rows]) => rows.map((r, i) => `<tr>${i ? '' : `<td rowspan="3"><strong>${g}</strong></td>`}<td>${r}</td><td><br></td><td><br></td></tr>`).join('')).join('')}</tbody></table><p><br></p>` },
    { name: 'Invoice', desc: 'Line items, total and payment terms', icon: 'bill',
      html: `<h2>Invoice</h2><p><strong>Bill to</strong>&nbsp; ${mf('company')}</p><table style="width:100%"><thead><tr><th>Item</th><th>Quantity</th><th>Price</th><th>Amount</th></tr></thead><tbody><tr><td>Editor license, Professional</td><td>1</td><td><br></td><td><br></td></tr><tr><td><br></td><td><br></td><td><br></td><td><br></td></tr><tr><td colspan="3"><strong>Total</strong></td><td><br></td></tr></tbody></table><p>Payment is due within 30 days.</p>` },
    { name: 'Offer letter', desc: 'Name and company from variables', icon: 'mail',
      html: `<h2>Offer of employment</h2><p>Dear ${mf('first_name')},</p><p>We are delighted to offer you a role at ${mf('company')}.</p><table style="width:100%"><tbody><tr><td>Role</td><td><br></td></tr><tr><td>Start date</td><td><br></td></tr><tr><td>Salary</td><td><br></td></tr></tbody></table><p>Please sign and return this letter within two weeks.</p>` },
    { name: 'Policy renewal letter', desc: 'Renewal notice with policy and plan variables', icon: 'shield',
      html: `<h2>Your policy renews soon</h2><p>Dear ${mf('first_name')},</p><p>Your ${mf('plan')} policy renews on ${mf('renewal_date')}. Nothing changes unless you tell us.</p><ul><li>Check your cover is still right for you</li><li>Tell us about any changes before the renewal date</li></ul><p>Kind regards,<br>The renewals team</p>` },
    { name: 'Project status report', desc: 'Summary, milestones and risks with an owner each', icon: 'report',
      html: `<h2>Status report</h2><p><strong>Summary</strong>&nbsp; On track for the March release.</p><table style="width:100%"><thead><tr><th>Milestone</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody><tr><td>Design sign-off</td><td><br></td><td><br></td><td>Done</td></tr><tr><td>Beta</td><td><br></td><td><br></td><td>On track</td></tr><tr><td>Launch</td><td><br></td><td><br></td><td>At risk</td></tr></tbody></table><h3>Risks</h3><ul><li><br></li></ul>` }
  ];
  /* Building blocks. A few ready-made sections, inserted where the caret is, as in an online document. */
  const BLOCKS = {
    meeting: `<h2>Meeting notes</h2><p><strong>Date</strong>&nbsp; ${new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</p><p><strong>Attendees</strong>&nbsp; </p><h3>Notes</h3><ul><li><br></li></ul><h3>Action items</h3><ol><li><br></li></ol>`,
    email: '<p><strong>To</strong>&nbsp; </p><p><strong>Subject</strong>&nbsp; </p><p>Hi there,</p><p><br></p><p>Best regards,</p>',
    decision: '<h2>Decision log</h2><table style="width:100%"><thead><tr><th>Decision</th><th>Owner</th><th>Date</th><th>Status</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td><td>Proposed</td></tr></tbody></table><p><br></p>',
    tracker: '<h2>Project tracker</h2><table style="width:100%"><thead><tr><th>Task</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody><tr><td><br></td><td><br></td><td><br></td><td>Not started</td></tr><tr><td><br></td><td><br></td><td><br></td><td>Not started</td></tr></tbody></table><p><br></p>'
  };
  /* Pages on A4 to start (the owner's call, 27 October), one inch all round. Set as default, in Page setup, keeps another start
     for New, Document, in this browser. */
  const PAGE_START = { on: true, paper: 'a4', land: false, m: { t: 1, b: 1, l: 1, r: 1 }, color: '#FFFFFF', bg: '#FFFFFF' };
  /* Items: t label, d description, i icon, c core command, k shortcut that works in Froala, run(ed), sub menu, on(ed) for a check,
     radio, sel when it needs a selection, x built with an extension, all only with All features on, grid the table size grid, whose
     run gets the size. '-' separates, '+' opens the All features part (menus.js reads them). */
  const MENUS = [
    ['File', [
      { t: 'New', i: 'file', sub: [{ t: 'Document', run: ed => documents.discardFirst(ed, 'Discard and start new', () => documents.newDoc(ed)) }, { t: 'From template', i: 'pages', x: true, run: ed => documents.discardFirst(ed, 'Discard and pick a template', async () => { await documents.newDoc(ed); setTimeout(() => templates.openTemplates(), 150); }) }] },
      { t: 'Open', i: 'folder', c: 'import_from_word', run: ed => documents.discardFirst(ed, 'Discard and open a file', () => { ed.commands.exec('import_from_word'); popups.placePopup(ed, 'import_from_word'); }) }, { t: 'Make a copy', i: 'dup', run: ed => documents.copyFirst(ed) }, '-',
      { t: 'Download', i: 'download', sub: [{ t: 'Microsoft Word (.docx)', c: 'export_to_word' }, { t: 'PDF document (.pdf)', c: 'getPDF' }, { t: 'Plain text (.txt)', run: ed => downloads.DOWNLOADS.txt(ed) }, { t: 'Web page (.html)', run: ed => downloads.DOWNLOADS.html(ed) }, { t: 'Markdown (.md)', run: ed => downloads.DOWNLOADS.md(ed) }] }, '-',
      { t: 'Rename', i: 'pen', run: () => title.renameStart() }, '-',
      { t: 'Version history', i: 'history', sub: [{ t: 'Name current version', run: () => documents.saveVersion() }, { t: 'See version history', run: () => versions.openHistory() }] }, '-',
      { t: 'Details', i: 'info', run: () => details.openCount(true) },
      /* Page setup opens Google Docs' window: pages or pageless, orientation, paper size, page colour and margins (shared/shell/page-setup.js). */
      { t: 'Page setup', i: 'pages', run: () => pageSetup.openPageSetup() },
      { t: 'Print', i: 'print', k: 'Mod+P', run: ed => pages.printDoc(ed) }]],
    ['Edit', [
      { t: 'Undo', i: 'undo', c: 'undo', k: 'Mod+Z' }, { t: 'Redo', i: 'redo', c: 'redo', k: 'Mod+Shift+Z' }, '-',
      { t: 'Cut', i: 'cut', k: 'Mod+X', sel: true, run: () => document.execCommand('cut') }, { t: 'Copy', i: 'copy', k: 'Mod+C', sel: true, run: () => document.execCommand('copy') },
      { t: 'Paste', i: 'paste', k: 'Mod+V', run: ed => downloads.pasteFrom(ed, false) }, { t: 'Paste without formatting', k: 'Mod+Shift+V', run: ed => downloads.pasteFrom(ed, true) }, '-',
      { t: 'Select all', i: 'all', c: 'selectAll', k: 'Mod+A' }, { t: 'Delete', i: 'trash', sel: true, run: () => document.execCommand('delete') }, '-',
      { t: 'Find and replace', i: 'find', c: 'findReplaceButton', k: 'Mod+Shift+H' }]],
    ['View', [
      { t: 'Mode', i: 'pen', sub: Object.entries(MODES).map(([m, [d, i]]) => ({ t: m[0].toUpperCase() + m.slice(1), d, i, radio: true, on: is.mode(m), run: ed => core.setMode(ed, m) })) }, '-',
      { t: 'Comments', i: 'comment', sub: [['Hide comments', 'hidden'], ['Minimize comments', 'collapsed'], ['Expand comments', 'expanded']].map(([t, s]) => ({ t, radio: true, on: is.panel(s), run: () => rail.commentsPanel(s) })) },
      { t: 'Show outline', i: 'list', on: () => !core.studio.classList.contains('no-side'), run: () => outline.setSide(core.studio.classList.contains('no-side')) }, '-',
      { t: 'Show print layout', on: () => pages.PAGE.on, run: () => pages.setPages(!pages.PAGE.on) },
      { t: 'Show non-printing characters', on: () => core.studio.classList.contains('np-chars'), run: () => { const on = core.studio.classList.toggle('np-chars'); core.say(on ? 'Paragraph marks on.' : 'Paragraph marks off.'); } }, '-',
      { t: 'Full screen', i: 'full', on: () => fullScreen.full, run: () => fullScreen.setFull(!fullScreen.full) }, '+',
      { t: 'Show blocks', c: 'showBlocks', on: is.blocks, x: true, all: true }, { t: 'Markdown', c: 'markdown', on: is.markdown, all: true }, { t: 'HTML source', c: 'html', on: is.html, all: true },
      { t: 'Dark editor', on: () => core.O.theme === 'dark', run: () => core.setTheme(core.O.theme === 'dark' ? 'light' : 'dark'), all: true }]],
    ['Insert', [
      { t: 'Image', i: 'image', sub: [{ t: 'Upload from computer', i: 'upload', run: imageFrom('imageUpload') }, { t: 'By URL', i: 'link', run: imageFrom('imageByURL') }] },
      /* Table opens with Building blocks above the grid, as Google Docs puts Table templates above its grid: the grid grows under
         the pointer, so anything below it would move out of reach. The one third level in the menus (owner, 29 October 2026). */
      { t: 'Table', i: 'table', c: 'insertTable', sub: [{ t: 'Building blocks', i: 'blocks', sub: [
        { t: 'Meeting notes', i: 'people', run: ed => templates.insertBlock(ed, 'meeting') }, { t: 'Email draft', i: 'tpl-mail', run: ed => templates.insertBlock(ed, 'email') },
        { t: 'Decision log', i: 'tpl-table', run: ed => templates.insertBlock(ed, 'decision') }, { t: 'Project tracker', i: 'tpl-report', run: ed => templates.insertBlock(ed, 'tracker') }] }, '-',
        { t: 'Table', c: 'insertTable', grid: true, run: (ed, size) => ed.table.insert(size.r, size.c) }] },
      { t: 'Template', i: 'pages', x: true, sub: TEMPLATES.map((x, n) => ({ t: x.name, i: `tpl-${x.icon}`, run: () => templates.useTemplate(x) })) },
      { t: 'Link', i: 'link', c: 'insertLink', k: 'Mod+K' },
      { t: 'Variable', i: 'variable', x: true, run: ed => variables.createVariable(ed, true) },
      { t: 'Symbols', i: 'smile', sub: [{ t: 'Emoji', c: 'emoticons' }, { t: 'Special characters', c: 'specialCharacters' }] }, '-',
      { t: 'Block quote', i: 'para', run: ed => ed.quote.apply('increase') }, { t: 'Code block', i: 'code', c: 'codeSnippet' }, { t: 'Horizontal line', i: 'line', c: 'insertHR' }, { t: 'Bookmark', i: 'bookmark', c: 'insertAnchor' },
      /* Page elements, as Google Docs lists them. */
      { t: 'Page elements', i: 'pages', sub: [{ t: 'Table of contents', i: 'list', x: true, run: () => outline.insertToc() },
        { t: 'Header', i: 'header', x: true, run: () => pages.editPagePart('head') }, { t: 'Footer', i: 'footer', x: true, run: () => pages.editPagePart('foot') },
        { t: 'Watermark', i: 'watermark', x: true, run: () => pages.editPagePart('mark') }, { t: 'Page numbers', i: 'hash', x: true, on: () => pages.PAGE.numbers, run: () => pages.togglePageNumbers() },
        { t: 'Footnote', i: 'footnote', x: true, c: 'insertFootnote' }, '-', { t: 'Page break', i: 'pagebreak', c: 'pageBreak' }] }, '-',
      { t: 'Comment', i: 'comment', c: 'collabAddComment', k: 'Mod+Alt+M' }, '+',
      { t: 'Video', i: 'video', c: 'insertVideo', all: true }, { t: 'File', i: 'attach', c: 'insertFiles', all: true }]],
    ['Format', [
      { t: 'Text', i: 'bold', sub: [{ t: 'Bold', i: 'bold', c: 'bold', k: 'Mod+B' }, { t: 'Italic', i: 'italic', c: 'italic', k: 'Mod+I' }, { t: 'Underline', i: 'underline', c: 'underline', k: 'Mod+U' }, { t: 'Strikethrough', i: 'strike', c: 'strikeThrough', k: 'Mod+Shift+X' },
        { t: 'Small caps', run: ed => core.inlineOnly(ed, 'fr-caps') }, { t: 'Superscript', i: 'sup', c: 'superscript', k: 'Mod+.' }, { t: 'Subscript', i: 'sub', c: 'subscript', k: 'Mod+,' }, '-',
        { t: 'Increase font size', c: 'fontSizeUp', k: 'Mod+Shift+.', x: true }, { t: 'Decrease font size', c: 'fontSizeDown', k: 'Mod+Shift+,', x: true }] },
      /* Menus go two levels deep (owner, 28 October 2026), so Capitalization sits beside Text rather than inside it. Insert, Table is the one exception. */
      { t: 'Capitalization', i: 'caps', sub: [['UPPERCASE', 'upper'], ['lowercase', 'lower'], ['Title Case', 'title'], ['Sentence case', 'sentence']].map(([t, how]) => ({ t, run: ed => textCase.changeCase(ed, how) })) },
      { t: 'Paragraph styles', i: 'para', sub: [['Normal text', 'N', 'P'], ['Heading 1', 'H1'], ['Heading 2', 'H2'], ['Heading 3', 'H3'], ['Heading 4', 'H4']].map(([t, f, tag = f], n) => ({ t, radio: true, k: `Mod+Alt+${n}`, on: is.tag(tag), run: ed => ed.paragraphFormat.apply(f) })) },
      { t: 'Align & indent', i: 'align', sub: [{ t: 'Left', c: 'alignLeft', k: 'Mod+Shift+L' }, { t: 'Center', c: 'alignCenter', k: 'Mod+Shift+E' }, { t: 'Right', c: 'alignRight', k: 'Mod+Shift+R' }, { t: 'Justified', c: 'alignJustify', k: 'Mod+Shift+J' }, '-', { t: 'Increase indent', c: 'indent', k: 'Mod+]' }, { t: 'Decrease indent', c: 'outdent', k: 'Mod+[' }] },
      { t: 'Line & paragraph spacing', i: 'spacing', sub: FroalaExtensions.spacingItems(LINE).map(x => (x === '-' ? '-' : x.kind === 'line' ? { t: x.t, radio: true, on: ed => ed.spacing.isOn(x.v), run: ed => ed.spacing.apply(x.v) }
        : x.kind === 'flow' ? { t: x.t, on: ed => ed.spacing.isOn(x.v), run: ed => ed.spacing.apply(x.v) } : { t: x.t, label: x.kind === 'space' ? ed => ed.spacing.label(x.v) : null, run: ed => ed.spacing.apply(x.v) })) },
      { t: 'Bullets & numbering', i: 'list', sub: [{ t: 'Numbered list', c: 'formatOL', k: 'Mod+Shift+7' }, { t: 'Bulleted list', c: 'formatUL', k: 'Mod+Shift+8' }, { t: 'Checklist', c: 'todoList', k: 'Mod+Shift+9', x: true }] }, '-',
      { t: 'Clear formatting', i: 'clear', c: 'clearFormatting', k: 'Mod+\\' }, '+',
      { t: 'Paragraph style', all: true, sub: [['Lead paragraph', 'fr-lead'], ['Callout', 'fr-callout'], ['Fine print', 'fr-fine']].map(([t, cls]) => ({ t, run: ed => ed.paragraphStyle.apply(cls) })) },
      { t: 'Inline style', all: true, sub: [['Marker', 'fr-mark'], ['Keyboard key', 'fr-kbd']].map(([t, cls]) => ({ t, run: ed => core.inlineOnly(ed, cls) })) }]],
    ['Tools', [
      { t: 'Word count', i: 'count', run: ed => details.openCount(ed) },
      { t: 'Review suggested edits', i: 'suggest', run: () => review.openReview() },
      { t: 'Variables', i: 'variable', x: true, run: () => variables.openVariables(null, true) }, '-',
      /* Preferences holds the browser's spelling suggestions first, then the extensions' own switches, each marked. */
      { t: 'Preferences', i: 'gear', sub: [{ t: 'Show spelling suggestions', on: ed => ed.el.spellcheck, run: ed => { ed.el.spellcheck = !ed.el.spellcheck; } }, '-',
        { t: 'Automatic formatting', x: true, on: ed => ed.opts.autoformat, run: toggleOpt('autoformat', 'Automatic formatting') }, { t: 'Slash commands', x: true, on: ed => ed.opts.slashCommands, run: toggleOpt('slashCommands', 'Slash commands') }, { t: 'Mentions', x: true, on: ed => ed.opts.mentions, run: toggleOpt('mentions', 'Mentions') }] }, '+',
      { t: 'AI Assist', i: 'ai', all: true, sub: [{ t: 'Ask AI', c: 'aiAssist', k: 'Mod+Shift+I' }, { t: 'Improve writing', c: 'aiImproveWriting' }, { t: 'Chat with the document', c: 'aiChatAssistant' }] },
      { t: 'Track changes', c: 'trackChanges', on: is.trackChanges, all: true }]],
    ['Help', [
      /* Search and the shortcuts; the tour, Froala's help and its updates belong to the site, not the preset (owner, 28 and 29 October). */
      { t: 'Search the menus', i: 'search', k: 'Alt+/', run: () => menuSearch.openPalette() }, '-',
      { t: 'Keyboard shortcuts', i: 'keys', c: 'help', k: 'Mod+/' }]]
  ];
  /* Icons for submenu items, which list only a name. Toggles keep their check mark instead. */
  const SUB_ICON = { Document: 'file', 'Microsoft Word (.docx)': 'file', 'PDF document (.pdf)': 'file', 'Plain text (.txt)': 'file', 'Web page (.html)': 'code', 'Markdown (.md)': 'md',
    'Name current version': 'pen', 'See version history': 'history', 'Code block': 'code', People: 'people', Emoji: 'smile', 'Special characters': 'omega',
    'Page break': 'pagebreak', 'Table of contents': 'list', 'Small caps': 'caps', Size: 'para', 'Increase font size': 'sizeup', 'Decrease font size': 'sizedown',
    Center: 'center', Right: 'right', Left: 'align', Justified: 'justify', 'Increase indent': 'indent', 'Decrease indent': 'outdent',
    'Numbered list': 'olist', 'Bulleted list': 'ulist', Checklist: 'checks', 'Inline style': 'para', 'Ask AI': 'ai', 'Improve writing': 'pen', 'Chat with the document': 'comment',
    'First name': 'variable', Company: 'variable', Plan: 'variable', 'Renewal date': 'variable' };
  return {
    toolbar: { rows: DOCS_ROW, extra: MORE_ROWS, end: 'collabMode' },
    /* The Demo's three levels (views.js): Simple, a basic toolbar without menus or AI; Advanced, the word processor; All
       features, every Froala option in the toolbar and the menus. */
    views: { start: 'advanced', list: { simple: { toolbar: SIMPLE_ROW, menus: false, ai: false }, advanced: {}, all: { extras: true, reveal: true, leave: ['html', 'markdown', 'showBlocks', 'trackChanges'] } } },
    install: { rows: { simple: SIMPLE_ROW, advanced: DOCS_ROW, more: MORE_ROWS }, fonts: FONTS, googleFonts: GOOGLE_FONTS, lineHeights: LINE },
    froala, editor, fonts: FONTS, googleFonts: GOOGLE_FONTS, lineHeights: LINE, palette: PALETTE, paletteNames: PALETTE_NAMES,
    words: { names: DOCS_NAMES, keep: KEEP, keys: DOCS_KEYS }, help: HELP, modes: MODES,
    templates: TEMPLATES, blocks: BLOCKS, icons: Object.fromEntries(Object.entries(TPL_ICON).map(([k, d]) => [`tpl-${k}`, d])),
    page: { start: PAGE_START, storage: 'froala-demo-page' }, menus: MENUS, menuIcons: SUB_ICON, variables: VARIABLES,
    strings: { offline: 'You are offline. Editing still works, and PDF and Word files wait for the connection.', save: 'Nothing to save. The demo keeps your changes while this page is open.' }
  };
});
