# Presets

A preset is a finished editor for one job, built from Froala, a few of our own pieces and its own config. There are two: **Advanced**, the word processor on the Demo page (`site/wysiwyg-editor/demo/index.html`), and **Comment box**, a short reply composer. Each has a preview page of its own, `site/preset-preview/<slug>/index.html`, with the preset alone as a host page starts it.

```text
src/presets/
  shared/            what every preset uses; change it only for all of them
    runtime/         helpers, the Froala loader and Markdown, reached as window.FroalaRuntime
    compat.js        workarounds for Froala bugs, one function each
    extensions/      our Froala plugins, on Froala's public API, one file each
    shell/           the app around the editor, one module per job (shell/README.md)
  advanced/          the Advanced preset (its README)
  comment-box/       the Comment box preset (its README)
```

## Six kinds of code, kept apart

| Kind | Where | What it is |
|---|---|---|
| Froala | not in this folder | The `froala-editor` package and its plugins, used as shipped. On the site the runtime loads it from jsDelivr, file by file, at the version in `src/shared/versions.json`, each file with its checksum from `src/shared/integrity.json` (`tools/integrity.py`); an app installs it from npm and passes its `FroalaEditor`, and the package loads nothing from a CDN unless the app says `cdn: true`. |
| Runtime | `shared/runtime/` | `$`, `$$`, `esc`, the loader that fetches the plugins a preset names, Markdown, and `is`, what state an editor is in. |
| Compat | `shared/compat.js` | Small fixes for Froala bugs, each named, with the Froala version it was seen in, and checked in `tools/qa`. |
| Extensions | `shared/extensions/` | Features Froala does not ship (checklists, slash commands, variables, footnotes and more), on Froala's public API. |
| Shell | `shared/shell/` | The window's machinery: menus, toolbar fit, layers, side panels, pages, print, templates, version history. No content and no people. |
| Preset | `<slug>/` | One product: its manifest, its config (`preset.js`), its window, its look and its sample content, and any module only it needs. |

The page that shows a preset is its host. It passes what it owns, the user, the people, the AI model, as adapters, and drives the preset through the instance `FroalaShell.mount` returns. The Demo page is one host (`src/overview/mount.js`); a preview page is the simplest one.

## Clone a preset

1. **Pick the starting point.** Copy `comment-box/` for a small editor or `advanced/` for a document editor to `src/presets/<slug>/`, where the slug is the product's in `src/pages/presets/data.json`.
2. **Edit the manifest**, `preset.json`: `slug` and `name`, the shell modules you keep (`shell`, `core` first), the extensions (`extensions`), and your own files. Leave a module out by taking it off `shell`.
3. **Edit the config**, `preset.js`: change the slug in `FroalaShell.preset('<slug>', ...)`, then the toolbar rows, the Froala plugins to load (`froala`), Froala's options (`editor`), and the content the modules you kept read (menus, templates, help, page defaults, strings). `shared/shell/README.md` lists what each module reads.
4. **Edit the window and the look**: `window.html` keeps the ids the shell finds (`#studio`, `#studio-toolbar`, `#studio-body`, and those of the modules you kept); `styles/` takes a class prefix the home page does not use, such as `cb-` for the Comment box.
5. **Build and check.** `python3 -I tools/build_preset.py <slug>` writes `site/preset-preview/<slug>/index.html`; `node tools/qa/check_layers.js` checks that every module the preset needs is in its manifest; `npm run smoke <slug>` in `tools/qa` loads it, opens its menus, and tries dark and a phone. `tools/build_overview.py` builds every preset's preview with the Demo.

Never put a license key in the repository, and never hide Froala's license notice; a product passes its key from its own environment.

## The contract

### The manifest, `preset.json`

| Key | What it says |
|---|---|
| `slug`, `name` | The folder's name, the product's slug, and its name |
| `window` | The window's markup |
| `styles` | The preset's style sheets, in cascade order. `shared/shell/shell.css` (the window's tokens) and the sheet of each listed module that has one come first. |
| `extensions` | Our extensions to load, by file name in `shared/extensions/`, in order; `[]` for none |
| `shell` | Shell modules, by file name in `shared/shell/`, in start order, `core` first |
| `config` | The config file, `preset.js` |
| `app` | The preset's own modules, which start after the shell's |
| `fills` | Placeholders in the window (`{{SAMPLE_DOCUMENT}}`) and the file each is filled from; an SVG becomes a `data:` address |

`tools/build_preset.py` checks the manifest and says what is wrong.

### The config, `preset.js`

```js
FroalaShell.preset('<slug>', ['runtime', 'adapters', 'documents'], ({ runtime, adapters, documents }) => {
  const ROWS = [['undo', 'redo'], ['bold', 'italic']];
  return {
    toolbar: { rows: ROWS, extra: [], end: undefined },   // the row; groups shown only with the window's extras; the group kept at the right end
    froala: { core: ['link', 'lists'], coreCss: [] },     // the plugins to load (runtime/loader.js)
    editor: FE => ({ placeholderText: 'Write here' }),    // Froala's options
    menus: [['File', [{ t: 'New', run: ed => documents.newDoc(ed) }]]]
  };
});
```

The config is made once, before any module starts. A function in it, such as a menu item's `run`, may use the modules it names when it runs, never as the config is made. Every key a module reads is listed in `shared/shell/README.md`.

### A module

```js
FroalaShell.module('outline', ['runtime', 'core'], ({ runtime, core }) => {
  const { $, esc } = runtime;
  /* ...the job... */
  core.hook('counted', paintOutline);
  core.expose({ view: toView });
  return { insertToc, toView };
});
```

A module gets only what its needs name: other modules, and the built-ins `runtime`, `adapters`, `options` and `preset`. A need that ends in `?` is optional and is `null` when the preset leaves that module out. What the module returns is what the others may use; using anything else, or a module before it has started, throws with both names. The core names no feature: a feature plugs in with `core.froalaOptions`, `core.froalaEvents`, `core.hook` and `core.expose` (`shared/shell/core.js`).

### Mounting

```js
const editor = FroalaShell.mount('<slug>', {
  root: document.querySelector('#studio'),
  adapters: { user, people, ai: { request, actions }, document, variables },
  activity: document.querySelector('.stage'),        // what else counts as the reader's first touch (the undo floor)
  stickyUnder: document.querySelector('.site-header') // a fixed header the window's bars stay under
});
editor.on('built', ed => { /* the editor is up */ });
```

`mount` returns the instance: `ready`, `editor`, `on`, `state`, `setTheme`, `setMode`, `calm`, `select`, `say`, `preset`, `destroy`, and what the preset's modules add (`openMenu`, `openHistory`, `view`, `newDocument`, `toolbarFit`, `setView`). `destroy()` destroys the editor, ends every listener and observer the modules started outside the window (`core.signal`, `core.track`) and empties the root, so the host can mount again. Mount starts only the modules in the preset's manifest. Every adapter is optional; without them a preset runs on its own sample content, a user called You and no AI model.

## Checks

| Check | What it covers |
|---|---|
| `npm run layers` (`tools/qa/check_layers.js`) | Every runtime, compat, extension, shell, config and app file uses only its own names, the lower layers and its needs; each manifest holds what its parts need |
| `npm run smoke [slug]` (`tools/qa/preset_smoke.js`) | Each preset alone: it loads, its toolbar is full, its menus and dropdowns open, the console stays clean, dark and a phone work |
| `npm run unit` | The pure parts of the shell, the runtime and the Advanced config |
| `npm run overview`, `dark`, `a11y` | The Advanced preset in the Demo page |

The planned npm package for a preset (`@froala/preset-<slug>`) is described in `plans/preset-package-plan.md` and `plans/presets-platform-plan.md`. The Advanced preset's is built from this folder: `python3 -I tools/build_preset.py --package` writes `packages/preset-advanced/dist/`, the same scripts each in a scope of its own inside one ES module, with `register`, `options` and `mount` (`packages/preset-advanced/README.md`). Its `register` and `options` start the labels module without the window, through `FroalaShell.headless`.
