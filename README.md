# Froala presets

Ready-made editor experiences built on [Froala Editor](https://froala.com/wysiwyg-editor/), each published to npm as its own package. A preset bundles a Froala configuration, Froala extensions and, where needed, a full editor window (menus, toolbar, panels), so an app gets a complete editor from one install and one call.

## Packages

| Package | Folder | What it is |
|---|---|---|
| [`@froala/preset-advanced`](packages/preset-advanced) | `packages/preset-advanced` | A word processor on Froala: menu bar, one-row toolbar with More, pages or pageless, outline, comments, version history, AI chat, templates and variables. Three views: `simple`, `advanced`, `all` |

Each package lives in `packages/<name>` and is **independent**:

- Its own `package.json`, version and dependencies.
- Its sources sit inside its folder, so it doesn't import anything from the rest of the repository.
- It builds, tests and publishes from its own folder.

The root `package.json` only groups the packages as npm workspaces, so you can run a script across all of them from the root.

## Purpose

The presets started as the editors on the redesigned froala.com (the Demo page's word processor). This repository takes them out of the website code and ships them as npm packages, so customers can use the same editors in their own apps:

- **Drop-in.** `mount(el, { FroalaEditor, key })` builds the whole window. Or use `options()` with Froala's official React, Vue or Angular wrappers.
- **Safe in server-rendered apps.** Importing a preset runs nothing and doesn't touch `window` or `document`, which suits Next.js, Nuxt and Angular SSR.
- **Your Froala, your license.** `froala-editor` is a peer dependency, so the app installs it and passes it in, and only one copy runs. The license key comes from the app.
- **Nothing remote by default.** Helper libraries load from where the app says. The opt-in `cdn: true` loads pinned files from jsDelivr and cdnjs with Subresource Integrity checksums.

## How it works

Each preset is described by a manifest (`src/presets/<slug>/preset.json`). The manifest names the window markup, the stylesheets, the Froala extensions, the shell modules and the preset's config. The package's build, `scripts/build.mjs` (run with `npm run build`), reads the manifest and writes `dist/`:

```text
packages/preset-advanced/
  src/            sources: entry.js, index.d.ts, presets/, shared/, blocks/, site/
  scripts/        build.mjs (npm run build), integrity.mjs (npm run integrity)
  test/           type-level consumer check (npm run typecheck)
  examples/       React, Next.js, Vue, Nuxt and Angular samples
  dist/           built output, not committed:
                  index.js, index.d.ts, styles.css, window.html
```

`dist/index.js` is one ES module. It wraps the preset's browser scripts (runtime, compat fixes, extensions, window shell) in a function that runs only on the first `register()` or `mount()`. The scripts share state through a private scope object instead of `window` globals. The [package README](packages/preset-advanced/README.md) covers the API and the build in detail.

## Getting started

You need Node 14.17 or later (Node 18 or later for `npm run integrity`).

```sh
git clone https://github.com/froala/froala-presets.git
cd froala-presets
npm install            # installs every package's dev dependencies (workspaces)
npm run build          # builds every package
npm test               # builds and type-checks every package
```

Or work in one package:

```sh
cd packages/preset-advanced
npm install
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

## Publishing to npm

Each package publishes on its own:

1. Bump `version` in `packages/<name>/package.json`.
2. From that folder, run `npm test`, then `npm publish`. `prepublishOnly` rebuilds and type-checks first, and `publishConfig.access` is `public` for the `@froala` scope.

Or create a GitHub release tagged `<name>@<version>`, for example `preset-advanced@0.1.0`. The **Publish preset-advanced** workflow (`.github/workflows/publish-preset-advanced.yml`) then builds, tests and publishes with provenance. It needs an `NPM_TOKEN` repository secret with publish rights to the `@froala` scope.

The **CI** workflow builds, type-checks and dry-run packs every package on each push and pull request.

## Adding a preset

1. Create `packages/preset-<slug>/` with its own `package.json`, `src/`, `scripts/` and `README.md`. Copying `packages/preset-advanced` is the fastest start.
2. Keep every source the build reads inside the package folder.
3. Add a job (or a matrix entry) for it in `.github/workflows/ci.yml`, and a publish workflow.
