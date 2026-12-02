# @froala/preset-advanced

The Advanced preset for [Froala Editor](https://froala.com/wysiwyg-editor/): a word processor built on Froala, packaged so an app can drop it in. It has a menu bar, a one-row toolbar with More, pages or pageless layout, an outline, comments, version history, an AI chat, templates and variables. It is the same editor as the Demo page on the redesigned froala.com.

The package exports three functions and a stylesheet:

- `register(FroalaEditor)` installs the preset's extensions on your Froala.
- `options({ view })` returns Froala options for the editor alone. Use it with Froala's official React, Vue or Angular wrappers.
- `mount(el, {...})` builds the whole word-processor window inside an element.
- `styles.css` holds the window's look.

## One package, three views

Simple, Advanced and All features are views of this one package, chosen with the `view` option. They are not separate packages.

| View | What it shows |
|---|---|
| `simple` | A basic toolbar, no menu bar and no AI |
| `advanced` | The word processor's toolbar row and menus (the default) |
| `all` | Every Froala tool the preset loads, in the toolbar and the menus |

## Install

`froala-editor` 5.6 is a peer dependency. Your app installs Froala and passes it in, so only one copy of Froala runs.

```sh
npm install froala-editor @froala/preset-advanced
```

Nothing loads from another host unless you ask for it:

- `mount` uses your `FroalaEditor`.
- The helper libraries that some buttons need load only from where `libs` says.
- The five Google fonts in the font list stay off.
- `cdn: true` loads Froala (when you pass none) and any libraries you don't name from jsDelivr and cdnjs. Each file is pinned to a version and carries its sha384 checksum (Subresource Integrity), so the browser refuses a file that doesn't match.
- `googleFonts: true` loads the fonts from Google. Google's stylesheets differ by browser, so they carry no checksum.

## The API

```js
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import 'froala-editor/css/froala_editor.pkgd.min.css';
import '@froala/preset-advanced/styles.css';
import { register, options, mount } from '@froala/preset-advanced';
```

Importing the package runs nothing and doesn't touch `window` or `document`. That makes it safe in modules that Next.js, Nuxt or Angular render on the server. All the work happens in the browser, when you call `register` or `mount`.

### register(FroalaEditor, { libs })

`register` installs the following on your `FroalaEditor`:

- the preset's extensions: checklists, slash commands and mentions, variables, footnotes, spacing, zoom and more
- its language, with Google Docs' names in sentence case
- its keyboard shortcuts

Call it once, before you create any editor. `mount` calls it for you.

Some buttons need a helper library: Word export and import, PDF, code snippets, HTML source and image editing. Each library loads on first use, from where `libs` says (see the table under `mount`) or from the CDN with `cdn: true`. If neither names a library, it stays off and its button behaves as Froala ships it. That still works if your app has already put the library where Froala looks for it.

`register` loads none of Froala's plugins, so import them yourself first.

```js
register(FroalaEditor, {
  libs: {
    getPDF: () => import('html2pdf.js').then(m => { window.html2pdf = m.default; }),
    import_from_word: ['/vendor/mammoth.browser.min.js'],
    export_to_word: false
  }
});
```

### options({ view, key, ...editor })

`options` returns Froala options for the editor alone. Use them with Froala's official wrappers (`react-froala-wysiwyg`, `vue-froala-wysiwyg`, `angular-froala-wysiwyg`) or with `new FroalaEditor(el, options(...))`. They include:

- the view's toolbar, in the order from the repository's `shared/toolbar-order.json`
- the plugins
- the fonts, sizes and color palette
- the extensions' options

`key` is your Froala license key. Anything else you pass overrides the preset's options. Call `register(FroalaEditor)` first.

The menu bar, the side rail, the side panels and the template picker are part of the window, so you only get them with `mount`.

The font list names five Google fonts, but `options()` doesn't load them. Load them on your page, or they show in a fallback font.

```js
register(FroalaEditor);
const config = options({ view: 'advanced', key: import.meta.env.VITE_FROALA_KEY });
```

### mount(el, { FroalaEditor, key, editor, view, adapters, ... })

`mount` builds the whole window inside `el` (menus, toolbar, side rail, pages and side panels) and returns an instance.

```js
const app = mount(document.querySelector('#editor'), {
  FroalaEditor,
  key: import.meta.env.VITE_FROALA_KEY,
  view: 'advanced',
  adapters: { user: { id: 'u1', name: 'Ada Lovelace' }, ai: { request: myModel } }
});
app.on('built', ed => console.log(ed.html.get()));
// later, when the component goes away
app.destroy();
```

| Option | What it does |
|---|---|
| `FroalaEditor` | Your Froala class, with the plugins you imported. Required unless `cdn` is `true` |
| `key` | Your Froala license key, read from your environment |
| `editor` | Froala options that override the preset's, or a function that takes `FroalaEditor` and returns them. `events` set here run after the preset's own |
| `view` | `simple`, `advanced` (the default) or `all` |
| `adapters` | The parts your app provides: `user`, `people`, `ai` (`request`, `actions`), `document` (the HTML to open) and `variables` |
| `libs` | Where the helper libraries come from (Word export and import, PDF, code snippets, HTML source, image editing). Each entry is a list of URLs, a function that loads the library, or `false`. A library loads on first use. Any library you don't name stays off |
| `cdn` | `true` loads Froala (when you pass no `FroalaEditor`) and any libraries that `libs` doesn't name from jsDelivr and cdnjs, each with its checksum. `false` by default |
| `googleFonts` | `true` loads the font list's five Google fonts from Google. `false` by default, so they show in a fallback font unless your page loads them |
| `stickyUnder` | A fixed header on your page that the window's bars should stay below |

The instance has these methods:

- `ready()`, `editor()` and `state()`
- `on(event, fn)`, where the events are `built`, `theme`, `view` and `destroyed`
- `setView(name)`, `setTheme('light' or 'dark')` and `setMode(mode)`
- `calm()`, `say(text)`, `openMenu(name)` and `newDocument()`
- `destroy()`

`destroy()` removes the window's listeners and observers, destroys the Froala editor and empties `el`. You can then call `mount` again on the same element.

### Types

`dist/index.d.ts` types the whole API against `froala-editor`'s own types: `View`, `PresetOptions` (what `options()` takes), `EditorOptions` (what it returns), `MountOptions`, `PresetInstance`, `Adapters`, `Libs` and more.

```ts
import type { MountOptions, PresetInstance } from '@froala/preset-advanced';
```

### styles.css and window.html

`styles.css` holds the window's look and the extensions' styles. Import it once, after Froala's own CSS.

`window.html` is the window's markup as a file, and the `windowHtml` export is the same markup as a string. Use either when a server renders the page before the browser mounts it.

## How it works

This package holds only what is unique to the Advanced preset. The building blocks every preset shares live once, in the repository's top-level [`shared/`](../../shared) folder. The shared build, [`tools/build/build.mjs`](../../tools/build/build.mjs), combines the two into `dist/`.

The preset's code is not written as ES modules. It is a set of plain browser scripts: the same ones the froala.com Demo page concatenates into the page, each inside its own scope. The build turns them into one ES module that runs nothing on import:

```text
shared/runtime/*.js          ─┐  (1) runtime: DOM helpers, the CDN loader, Markdown, state       always
shared/compat.js             ─┤  (2) compat: page-wide Froala fixes (a11y, focus, popups)         always
shared/extensions/*.js       ─┤  (3) extensions: Froala plugins (checklists, mentions, ...)       those src/preset.json names
shared/shell/*.js            ─┤  (4) shell: the window's modules (menus, rail, pages, ...)        those src/preset.json names
src/preset.js                ─┘      plus this preset's config
                │
                ▼  tools/build/build.mjs  (npm run build)
shared/entry/entry.js ─► dist/index.js    make() wraps scripts 1–4, each in its own scope; it runs on the
                                          first register()/mount(), not on import
                         dist/styles.css  home-page rules the window uses + window CSS + extensions' CSS
                         dist/window.html src/window.html, with the sample document and cover filled in
                         dist/index.d.ts  src/index.d.ts
```

- **The manifest picks the shared parts.** `src/preset.json` lists the window markup, the stylesheets, the shared extensions and shell modules (in start order), the config and the fill-ins. The build includes only what it names, and fails with a clear message when something is missing. Advanced uses every shared module. A preset with a smaller manifest ships a smaller `dist/`.
- **No globals.** On froala.com the scripts share `window.FroalaRuntime`, `FroalaCompat`, `FroalaExtensions` and `FroalaShell`. In the package, the build moves each of these to a private `scope` object, and counts every move, so a source change that adds or removes one fails the build. The only global left is `window.FroalaEditor`, where Froala loaded from the CDN puts itself.
- **Lazy start.** Importing runs nothing. `register()` fills `scope.FroalaEditor` with your Froala, installs the extensions, the language and the keyboard shortcuts, and applies the compat fixes once. `mount()` writes `windowHtml` into your element and starts the shell modules the manifest names.
- **Pinned CDN files.** The Froala version comes from `shared/versions.json`, which is also checked against this package's `froala-editor` peer dependency. The build fills in the checksum of every file this preset's loader can request from `shared/integrity.json`, and fails if any checksum is missing.
- **Self-contained output.** `dist/` includes everything it needs, so the published package doesn't depend on any other preset package. `styles.css` includes what the window uses from the froala.com home-page styles (`shared/site/home.css`): the rules for Froala's classes and the window's own classes, element defaults scoped to `:where(.studio)`, the keyframes those rules use, and the design tokens they read, on `:where(:root)` so your app's own tokens win.

## Develop and build

You need Node 14.17 or later to build. The package builds from inside the repository, because it reads `shared/` and `tools/build/`.

```sh
npm install          # at the repository root (npm workspaces)
cd packages/preset-advanced
npm run build        # writes dist/
npm test             # build + type-check test/consumer.ts against dist/index.d.ts
npm run pack:check   # shows what would be published
```

| Script | What it does |
|---|---|
| `npm run build` | `node ../../tools/build/build.mjs`: writes `dist/` from `src/` and `shared/` |
| `npm run typecheck` | `tsc` checks `test/consumer.ts`, which uses the package as an app would and has `@ts-expect-error` lines for mistakes the types must catch |
| `npm test` | Build, then type-check |
| `npm run pack:check` | `npm pack --dry-run` |

After changing a version in `shared/versions.json`, or adding a Froala plugin or helper library, run `npm run integrity` at the repository root to refresh the checksums.

`dist/` is generated and never committed. `npm publish` runs `prepublishOnly`, which runs `npm test`, so a broken build can't be published.

### Source layout

| Path | What it is |
|---|---|
| `src/preset.json` | The manifest: which shared extensions and shell modules this preset loads, its window, styles, config and fill-ins |
| `src/preset.js` | The preset's config: views, toolbar rows, menus, fonts, Froala plugins and options |
| `src/window.html` | The window's markup |
| `src/styles/window.css` | The window's own styles |
| `src/data/` | The sample document and cover image filled into the window |
| `src/index.d.ts` | The public types |
| `src/entry.js` | Optional, not present here: a package-specific entry that replaces `shared/entry/entry.js` |
| `test/` | The type-level consumer check |
| `examples/` | Short samples for React (Vite, Next.js), Vue 3 (and Nuxt) and Angular. Each shows the official wrapper with `options()` and a small component that calls `mount` and `destroy`. Nothing installs, builds or runs them |

The sources come from the `develop` branch of the froala.com redesign repository (`froala-redesign-2026`). The READMEs in `src/`, `examples/` and `shared/` still describe that repository's tooling (`tools/build_preset.py`, `site/…`, `plans/…`). Here, `npm run build` replaces `tools/build_preset.py --package`, and the root `npm run integrity` replaces `tools/integrity.py`.

## Publish

1. Bump `version` in `package.json`.
2. Run `npm test` and `npm run pack:check`.
3. Run `npm publish`. `publishConfig.access` is `public`, which a scoped package needs.

The repository's `Publish preset-advanced` GitHub workflow does the same when a GitHub release tagged `preset-advanced@<version>` is published. It needs an `NPM_TOKEN` secret.

## The license

Your license key comes from your app, through `key`. Read it from your environment and never commit it to your repository. The package never hides or bypasses Froala's license notice, and it leaves Froala's `attribution` option at Froala's default unless you set it.

The package itself is `UNLICENSED` (proprietary) until Froala picks a license for it.

## Known gaps in 0.x

- **The window's styles come from the site.** `styles.css` carries what the window takes from the froala.com home-page styles. Three gaps remain:
  - The Nunito and JetBrains Mono fonts belong to the site and don't ship, so without them the window uses system fonts.
  - The rules on Froala's `.fr-` classes are not scoped to the window, so they also affect any other Froala editor on the same page.
  - The design tokens have generic names, so an app that uses `--ink` or `--paper` for something else changes the window too.
- **One window per page.** The window finds its parts by id (`#studio`, `#studio-toolbar` and others), so two windows mounted at once would interfere with each other.
- **Built from the site's scripts.** `dist/index.js` wraps the site's plain scripts, each in its own scope. Real ES module sources are planned.
