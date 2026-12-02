# The shell

The app around the editor, layer 6 of `plans/presets-platform-plan.md`: one module per job, shared by every preset. A preset lists the modules it uses in its manifest (`shell` in `src/presets/<slug>/preset.json`), and they start in that order when the host calls `FroalaShell.mount`. `shell.js` is the registry; `../README.md` has the contract.

Each module reads its content from the preset's config (`preset`), finds its parts of the window by id or class inside `#studio`, and plugs into `core` with hooks; none of them names a person, a product or the Demo page. The class names are the Advanced window's, so a new window that keeps them gets the shell's behaviour; its look comes from the preset's own sheet.

## The modules

| File | Module | Its job | Needs | Reads from `preset` | Its parts of the window |
|---|---|---|---|---|---|
| `core.js` | core | The window, its state and events, building Froala (the CDN's, or the host's `FroalaEditor` with its `editor` options and `key`), the theme, the counts, a failed load, calm, the instance | runtime, preset, adapters, options | `toolbar`, `froala`, `editor`, `extensions`, `googleFonts`, `variables`, `modes`, `strings`, `install` | `#studio`, `#studio-body`, `#studio-toolbar`, `.studio-main`, `.tb-skel`, `#ov-tip`, `#ov-words`, `#ov-chars`, `#ov-read`, `#tpl-doc` |
| `title.js` | title | The document's name; others read it with `name()` | core | | `#doc-title` |
| `toolbar-fit.js` | toolbar | One toolbar row and a More panel, the mode menu's icon | core, preset | `toolbar` (`rows`, `extra`, `end`) | the toolbar Froala draws; `toolbar-fit.css` |
| `labels.js` | labels | Froala's words in the preset's names and case, the preset's keys and their hints | core, preset, adapters | `words` (`names`, `keep`, `keys`), `strings.save` | |
| `documents.js` | documents | New, Open, Make a copy, comments on a selection, named versions | core, title, layers | | |
| `full-screen.js` | fullScreen | Full screen, the browser's own where it has one, and the bars that stay under the host's header | runtime, core, options | | `#btn-full`, `.studio-bar` |
| `history.js` | versions | Version history as Google Docs reads it | runtime, core, layers | | `#btn-history` |
| `rail.js` | rail | The right rail: the folded AI chat, Comments, Variables, quick actions | runtime, core, icons, variables?, adapters | | `#panel-open` |
| `side-fit.js` | sideFit | Side panels that leave the sheet its room, resize grips, the edge button | runtime, core | | `.side`, `#panel-open` |
| `file-drop.js` | fileDrop | Files dropped from outside the browser | core | | |
| `outline.js` | outline | The outline and the table of contents | runtime, core | | `#outline`, `#side-count`, `#side-open`, `#side-close` |
| `layers.js` | layers | Layers over the window, the question window, keeping the selection | runtime, core | | `.studio-layer`, `#nd-dialog` and its fields |
| `details.js` | details | Word count and Document details | runtime, core, title?, layers | | `#wc-dialog` |
| `spacing-dialog.js` | spacingDialog | Custom spacing for the spacing extension | runtime, core, layers | | `#sp-dialog` |
| `downloads.js` | downloads | Downloads as text, HTML and Markdown, Paste from the menu, the PDF's name | runtime, core, title? | | |
| `keys.js` | keys | Key labels per platform, the shortcuts window, tooltip timing | runtime, core, preset | `help` | |
| `icons.js` | icons | Line icons by name, `ICON(name)` | preset | `icons` | |
| `pages.js` | pages | Pages or pageless, header, footer, numbers, watermark, print (with the core's `googleFonts`) | runtime, core, title?, layers, preset | `page` (`start`, `storage`) | `#ov-pages` |
| `page-setup.js` | pageSetup | File, Page setup | runtime, core, layers, pages, preset | `page`, `palette` | `#ps-dialog` |
| `templates.js` | templates | The template picker and building blocks | runtime, core, layers, icons, menus?, preset | `templates`, `blocks` | `#templates` |
| `review.js` | review | Tools, Review suggested edits | runtime, core | | `#review` |
| `variables.js` | variables | The Variables panel | runtime, core, layers | | `#vars` |
| `case.js` | textCase | Format, Capitalization | core | | |
| `menus.js` | menus | The menu bar: items, submenus, the table grid, keys and pointer | runtime, core, layers, keys, icons, menuSearch?, popups, preset, options | `menus`, `menuIcons` | `#menubar` |
| `menu-search.js` | menuSearch | Help, Search the menus | runtime, core, layers, keys, menus, preset | `menus` | `#palette` |
| `popups.js` | popups | Froala's popups and dropdowns placed at the caret and in the window | runtime, core, layers | | |
| `views.js` | views | Named views of the window (the Demo's Simple, Advanced and All features), switched in place; `setView`; the host's `options.view` to open in | runtime, core, preset, options, toolbar?, rail? | `views` (`start`, `list`: each view's `toolbar`, `menus`, `ai`, `extras`, `reveal`, `leave`) | `views.css` |

`shell.css` holds the window's tokens and round icon buttons for every preset; `toolbar-fit.css` what ToolbarFit needs to measure the row; `views.css` what a view hides. A module's sheet joins a preset's styles when the module is in its manifest.

## Hooks

A feature tells the core what it needs, and the core never calls it by name:

| Call | When it runs |
|---|---|
| `core.froalaOptions(FE => ({...}))` | As the editor is made; its options go over the preset's |
| `core.froalaEvents({ name() {} })` | On Froala's event; handlers run in module order, and the first that returns false cancels it |
| `core.hook('register', FE => ...)` | Once Froala has loaded, before the editor is made: commands, icons, languages |
| `core.hook('initialized', ed => ...)` | When the editor is up |
| `core.hook('settled', (ed, { edited }) => ..., order)` | A moment later, after the host's `built` event; a higher order runs after the rest |
| `core.hook('counted', ed => ...)` | When the counts change |
| `core.hook('calm', ed => ...)` | Back to a clean window: every popup, menu, layer and view put away |
| `core.hook('reset', () => ...)` | Before a new document |
| `core.hook('destroying', ed => ...)` | Before the editor is replaced, or the window destroyed |
| `core.expose(methods, state)` | Methods for the host's instance, and what its `state()` reports |
| `{ signal: core.signal }`, `core.track(x)` | What a module starts outside its own elements ends with the instance's `destroy()`: a listener on `window`, `document` or the host's elements takes the signal, and `track` keeps an observer (disconnected) or a function (called) |

## Working on it

- A change here changes every preset. Run `npm run smoke`, `npm run overview` and `npm run layers` in `tools/qa`.
- A new module: one file, `FroalaShell.module(name, needs, init)`, a row in the table above, and a line in the manifests that use it. Mount starts only the modules a preset's manifest lists (`FroalaShell.uses`, written by the build).
- A listener on `window` or `document`, or on an element the host owns, takes `{ signal: core.signal }`; an observer of something outside the window, or a style sheet in the page's head, goes to `core.track`. Mount, destroy and mount again must leave one toolbar and no listener behind (`tools/qa/unit/dom/package.test.js`).
- Code that depends on a Froala version or its internals carries a `RELEASE CHECK` comment.
