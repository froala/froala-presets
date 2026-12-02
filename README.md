# Froala presets

Ready-made editor experiences built on [Froala Editor](https://froala.com/wysiwyg-editor/), each published to npm as its own package. A preset bundles a Froala configuration, Froala extensions and, where needed, a full editor window (menus, toolbar, panels), so an app gets a complete editor from one install and one call.

## Packages

| Package | Folder | What it is |
|---|---|---|
| [`@froala/preset-advanced`](packages/preset-advanced) | `packages/preset-advanced` | A word processor on Froala: menu bar, one-row toolbar with More, pages or pageless, outline, comments, version history, AI chat, templates and variables. Three views: `simple`, `advanced`, `all` |

## Purpose

The presets started as the editors on the redesigned froala.com (the Demo page's word processor). This repository takes them out of the website code and ships them as npm packages, so customers can use the same editors in their own apps:

- **Drop-in.** `mount(el, { FroalaEditor, key })` builds the whole window. Or use `options()` with Froala's official React, Vue or Angular wrappers.
- **Safe in server-rendered apps.** Importing a preset runs nothing and doesn't touch `window` or `document`, which suits Next.js, Nuxt and Angular SSR.
- **Your Froala, your license.** `froala-editor` is a peer dependency, so the app installs it and passes it in, and only one copy runs. The license key comes from the app.
- **Nothing remote by default.** Helper libraries load from where the app says. The opt-in `cdn: true` loads pinned files from jsDelivr and cdnjs with Subresource Integrity checksums.

## Repository layout

The building blocks every preset uses live once, in `shared/`. Each preset package holds only what is unique to it, plus a manifest (`src/preset.json`) that picks which shared parts it needs. One build tool combines the two into a self-contained `dist/` per package.

```text
froala-presets/
  shared/                       build-time sources every preset can use (never published on their own)
    runtime/                    DOM helpers, the CDN loader, Markdown, state                 always included
    compat.js                   page-wide Froala fixes (a11y, focus, popups)                 always included
    extensions/                 Froala plugins: checklists, mentions, merge fields, ...      as a manifest names them
    shell/                      the window's modules: menus, rail, pages, review, ...        as a manifest names them
    entry/entry.js              the package entry: register(), options(), mount()
    blocks/toolbar.js           froalaToolbar(), which sorts buttons into toolbar-order.json's order
    site/home.css               the froala.com home-page styles the window takes its look from
    versions.json               the one Froala version every preset runs
    integrity.json              sha384 checksums of every CDN file any preset can load
    toolbar-order.json          the toolbar order
    PRESETS.md, README.md       the manifest contract and the shared layer, as written in the source repository
  tools/build/
    build.mjs                   builds one preset package (each package's npm run build)
    integrity.mjs               refreshes shared/integrity.json for every preset (npm run integrity)
  packages/
    preset-advanced/
      src/                      preset.json (manifest), preset.js (config), window.html, styles/, data/, index.d.ts
      test/  examples/
      dist/                     built, not committed: index.js, index.d.ts, styles.css, window.html
```

## How it works

1. **The manifest picks the parts.** `packages/preset-<slug>/src/preset.json` names the window markup, the stylesheets, the shared extensions and shell modules (in start order), the preset's config and the fill-ins. For example, a comment-box preset might load just `["core", "toolbar-fit", "keys"]` and no extensions. A full word processor loads them all.
2. **The build inlines only those parts.** `tools/build/build.mjs` reads the manifest and validates every entry. It then concatenates `shared/runtime`, `shared/compat.js`, the named extensions and shell modules, and the preset's config into `dist/index.js`. Each script gets its own scope inside a `make()` function that runs on the first `register()` or `mount()`, never on import. Names the scripts share on froala.com as `window` globals move to a private scope object.
3. **Each package's output stands alone.** `dist/` doesn't depend on `shared/` or on other presets at runtime, so apps install one preset plus `froala-editor`. If an app uses two presets, each carries its own copy of the shared code it needs.
4. **Versions and checksums are shared.** `shared/versions.json` sets the Froala version for every preset, and each package's `froala-editor` peer dependency is checked against it. `shared/integrity.json` holds the checksums for all presets. Each build takes only its own preset's share and fails if one is missing.

See the [package README](packages/preset-advanced/README.md) for the API and more detail on the build.

## Getting started

You need Node 14.17 or later (Node 18 or later for `npm run integrity`).

```sh
git clone https://github.com/froala/froala-presets.git
cd froala-presets
npm install            # installs every package's dev dependencies (npm workspaces)
npm run build          # builds every preset package
npm test               # builds and type-checks every preset package
npm run pack:check     # dry-run npm pack for every package
npm run integrity      # refreshes shared/integrity.json (after a version, plugin or library change)
```

Or work in one package:

```sh
cd packages/preset-advanced
npm run build
npm test
```

## Using a preset in an app

```sh
npm install froala-editor @froala/preset-advanced
```

```js
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import 'froala-editor/css/froala_editor.pkgd.min.css';
import '@froala/preset-advanced/styles.css';
import { mount } from '@froala/preset-advanced';

const app = mount(document.querySelector('#editor'), {
  FroalaEditor,
  key: import.meta.env.VITE_FROALA_KEY,
  view: 'advanced'
});
// app.destroy() when the component unmounts
```

## Adding a preset

1. Create `packages/preset-<slug>/` with a `package.json` (copy the one in `preset-advanced` and change the name, description and version) and a `src/` folder containing:
   - `preset.json`: the `slug` must match the folder name. List only the shared `extensions` and `shell` modules this preset needs. `shell` starts with `core`.
   - `preset.js`: the config, `FroalaShell.preset(slug, needs, ctx => config)`, including a `froala` object naming the Froala plugins to load.
   - `window.html`, styles, data, and `index.d.ts`.
   - Optionally `entry.js`, to replace `shared/entry/entry.js` for this package only.
2. Run `npm run integrity` at the root, so the checksum table covers the new preset's Froala plugins.
3. Run `npm test` in the package.
4. Add a publish workflow for it, modelled on `.github/workflows/publish-preset-advanced.yml`. CI picks up the new package through the workspace.

A new module that more than one preset will use goes in `shared/extensions/` or `shared/shell/`. Presets that don't name it in their manifest don't include it.

## Publishing to npm

Each package publishes on its own:

1. Bump `version` in `packages/<name>/package.json`.
2. From that folder, run `npm test`, then `npm publish`. `prepublishOnly` rebuilds and type-checks first, and `publishConfig.access` is `public` for the `@froala` scope.

Or create a GitHub release tagged `<name>@<version>`, for example `preset-advanced@0.1.0`. The **Publish preset-advanced** workflow then builds, tests and publishes with provenance. It needs an `NPM_TOKEN` repository secret with publish rights to the `@froala` scope.

The **CI** workflow builds, type-checks and dry-run packs every package on each push and pull request, on Node 18, 20 and 22.
