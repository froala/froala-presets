# Advanced preset

A word processor in the browser, modelled on Google Docs. It has a menu bar, a one-row toolbar with More, pages or pageless, an outline, comments, version history, the AI chat, templates, variables and page elements. It is the window on the Demo page (`site/wysiwyg-editor/demo/index.html`, built by `tools/build_overview.py`), and it runs on its own in `site/preset-preview/advanced/index.html`.

```text
advanced/
  preset.json                the manifest: its 27 shell modules, 10 extensions, its window, styles and fills (../README.md)
  preset.js                  the config every module reads: toolbar rows, Froala plugins and options, fonts, palette, Google Docs'
                             names and keys, the shortcuts window, modes, templates and building blocks, page defaults, menus,
                             variables, strings and the Demo's three views
  window.html                the window's markup: title bar, menu bar, toolbar slot, page, side panels, layers, the sample's template
  data/sample-document.html  the document it opens with; data/cover.svg goes in place of {{COVER}}
  styles/window.css          its look, after the shell's sheets
```

The machinery is in `../shared/shell/` (its README lists the modules), the loader and helpers in `../shared/runtime/`. What a product cloned from this preset changes is `preset.js`, `window.html`, `styles/` and `data/`; it has no module of its own.

## How it runs

The page that shows it, its host, runs the runtime, compat, the extensions and the shell, each in its own script scope, then starts the preset: `FroalaShell.mount('advanced', options)`. The config is made first, then the modules in the manifest's order, then the editor is built. The Demo is the host on `site/wysiwyg-editor/demo/index.html` (`src/overview/mount.js`): it passes Maya Chen as the user, the people mentions offer, its scripted AI answers and quick actions, its stage for the undo floor and the site header for the bars to stay under. Without those, as on the preview page, the preset opens its sample with a user called You, no people and no AI model.

Froala is not in the repository. On the site the runtime loads `froala-editor` from jsDelivr at the version in `src/shared/versions.json`, file by file with each file's checksum (`src/shared/integrity.json`), with the plugins in `froala` in `preset.js`; after changing that list, run `python3 -I tools/integrity.py`. Every loaded plugin is on except Font Awesome (`pluginsEnabled` in `preset.js`).

## The views

One window serves the Demo's three levels as views (`views` in `preset.js`, `../shared/shell/views.js`, the owner's call of 31 October 2026): Simple keeps only its basic buttons and has no menu bar or AI, Advanced (the start) shows the toolbar's rows, and All features adds the toolbar's extra groups and the menus' `all` items. The Demo's setting picks one with `setView`; a switch never rebuilds the editor, so comments and versions survive. The presets data (`src/pages/presets/data.json`) lists them as Simple editor, Advanced editor and Everything. A clone declares its own views, or none, and leaves `views` out of its manifest.

## Working on it

- Content a product replaces is in `preset.js` (templates, blocks, menus, variables, strings), `window.html` (the title) and `data/`. People never are: the host passes them.
- Side panels share the canvas tone and the right rail. A new one follows Variables (`../shared/shell/variables.js`): it sits in the editor's box before the chat's rail, opening it puts the others away, and `fitSide` (`side-fit.js`) narrows it or lays it over the page so the sheet keeps its room.
- Run `python3 -I tools/build_overview.py`, serve `site/` on port 8765 and open `overview.html` and `preset-preview-advanced.html` at 1440 pixels and at phone width, light and dark. `?compat-off=<name>` shows Froala without one fix. In `tools/qa`, run `npm run overview`, `npm run smoke advanced`, `npm run a11y` and `npm run layers`; `tools/check.sh` runs everything.
- Never put a license key in the repository. The Demo passes none, so Froala shows its license notice: its banner over the text and Powered by Froala in the box's corner. Keep both; `tools/qa/overview.js` checks them under a host name that is not localhost. A product passes `key` from its own environment, as Install shows.
- Code that depends on a Froala version or its internals carries a `RELEASE CHECK` comment (`git grep -n "RELEASE CHECK" src/presets`).
- The package, `@froala/preset-advanced`, is planned and not published (`plans/preset-package-plan.md`).
