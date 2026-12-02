# Shared by every preset

Four layers every preset uses, each in a script scope of its own, loaded in this order by `tools/build_preset.py`: the runtime, compat, the extensions and the shell. `../README.md` says how they fit together and how to clone a preset.

## runtime/, helpers and the loader

`dom.js` (`$`, `$$`, `esc`, `escAttr`, `fmt`, `inView`, motion and the platform), `loader.js` (Froala and the plugins a preset names in its config's `froala`, then the libraries a plugin needs on first use), `markdown.js` (`htmlToMd`, `showMarkdown`) and `state.js` (`is`, what state an editor is in), exported by `runtime.js` as `window.FroalaRuntime` and handed to every shell module as `runtime`. The loader is the home page's, made to take the plugins as an argument; the build fills in the Froala version from `const V` in `site/index.html`, and `tools/release_check.py` keeps its library versions equal to the home page's.

## shell/, the app around the editor

One module per job, from the menu bar to print, each `FroalaShell.module(name, needs, init)`. `shell/README.md` lists them, what each reads from a preset's config and the hooks they plug into the core with.

## compat.js, fixes for Froala bugs

Each function fixes one Froala bug, names the Froala version and carries a `RELEASE CHECK` comment. `tools/qa` checks that it works and, with `?compat-off=<name>`, that Froala still has the bug; when that check fails, delete the fix (`MAINTAINING.md`, Compat). The home page carries a copy, the `froala-compat` script in `site/index.html`: after editing `compat.js`, copy it there whole and run all three builds, as `tools/release_check.py` fails until the two match.

It runs in its own script scope and is reached through `window.FroalaCompat`. Pages that start an editor call the fixes they need on each editor, mostly in its `initialized` event: every preset (the shell's core calls all of them), the Features page and the page templates (`src/blocks/blocks.js`).

## extensions/, our Froala plugins

Each feature file adds one thing Froala does not ship, as a command, and a plugin where it keeps state, on Froala's public API, with its CSS. `kit.js`, `icons.js` and `install.js` are the plumbing. They run in their own script scope, see Froala and their editor options and nothing of the page, and are installed by `install.js` through `window.FroalaExtensions.install(FroalaEditor)`. `options.d.ts` lists the options they read, the API they add and the events they fire.

| File | What it adds |
|---|---|
| `kit.js` | `define()`, which every extension uses to register itself and its CSS; small helpers |
| `icons.js` | Line icons for the extensions' toolbar buttons |
| `autoformat.js` | Markdown habits as you type: `## ` for a heading, `- ` for a list, `[] ` for a checklist, `**x**` for bold |
| `slash-mentions.js` | Slash commands and @mentions |
| `merge-fields.js` | Variables: chips such as First name, with Manage variables, copy and paste |
| `checklists.js` | Checklists with ticks that live in the HTML |
| `outline-toc.js` | Heading ids, and a linked table of contents |
| `show-blocks.js` | Outlines each block with its tag |
| `stepper-zoom.js` | Zoom, and a font size stepper |
| `templates.js` | A Template button that opens the host's template picker |
| `spacing.js` | Line and paragraph spacing, as Google Docs lists it |
| `footnotes.js` | Footnotes, numbered in the order of the text, notes at the end |
| `install.js` | The entry point: registers every extension and its CSS once |

Their classes start with `frx-`, so they never meet Froala's own `fr-` (decided 31 October 2026); content saved or pasted with the old `fr-todo`, `fr-merge`, `fr-mention`, `fr-toc`, `fr-footnotes` or `fr-fn-ref` reads as `frx-` (`upgrade` in `kit.js`, the `legacyClasses` plugin in `install.js`). `FroalaExtensions.install(FE, names)` registers the extensions in the script, or only those named (by their `define` name); the line icons always come. `install(FE, names, { css: false })` leaves their CSS out of the page, for the package, whose `styles.css` carries it (`tools/build_preset.py --package` reads it from each `define` call, so the CSS stays a plain string). A preset's manifest lists the extension files to load (`extensions`), so a preset without one never downloads it. A preset leaves one out by dropping its plugin from `pluginsEnabled` and its button from the toolbar rows and menus; `autoformat`, `slashCommands` and `mentions` are also boolean options. Mark a menu item that uses one with `x: true` (the preset's menus, `preset.js`) so it shows the Extension chip.

The load order is each preset's manifest: `kit.js` and `icons.js` first, the listed extensions, `install.js` last (`tools/build_preset.py`). `npm run layers` (`tools/qa/check_layers.js`) fails if the runtime, compat, an extension, a shell module, a preset's config or app, or the Demo's own scripts use a name from outside their scope, and if a preset's manifest leaves out a module its parts need.
