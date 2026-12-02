# Examples

Short samples of `@froala/preset-advanced` in an app, for the package's readers. The package is planned and not on npm, so they are not installed or built here; each folder holds only the files that use the package, in an app made by the framework's own starter. Each shows both ways in:

- **The official wrapper.** `register(FroalaEditor)` once, then `options({ view, key })` as the wrapper's config: the editor and its toolbar, without the window.
- **The whole window.** `mount(el, { FroalaEditor, key, view })` once the element is in the page, and `destroy()` when the component goes.

| Folder | Starter | The wrapper | The window |
|---|---|---|---|
| `react-vite/` | `npm create vite@latest -- --template react` | `src/WrapperEditor.jsx` | `src/WindowEditor.jsx` (`useEffect`, which StrictMode runs twice in development) |
| `nextjs/` | `npx create-next-app@latest` | `app/editor/WrapperEditor.jsx` | `app/editor/WindowEditor.jsx`, both loaded with `dynamic(..., { ssr: false })` in `app/editor/page.jsx` |
| `vue/` | `npm create vue@latest` | `src/WrapperEditor.vue` | `src/WindowEditor.vue` (`onMounted`, `onBeforeUnmount`) |
| `nuxt/` | `npm create nuxt@latest` | `app/components/WrapperEditor.vue` | `app/components/WindowEditor.vue`, both inside `<ClientOnly>` in `app/pages/editor.vue` |
| `angular/` | `ng new` | `src/app/wrapper-editor.component.ts` | `src/app/window-editor.component.ts` (`isPlatformBrowser`, `ngOnDestroy`) |

Install Froala and its wrapper for your framework next to the package. The wrappers were at 5.6.0 on 25 November 2026, with `froala-editor` 5.6.0 (`npm view react-froala-wysiwyg version`), and each pins `froala-editor` exactly, so keep the two on the same version for one copy of Froala in the app.

```sh
npm install froala-editor@5.6.0 react-froala-wysiwyg@5.6.0     # React and Next.js
npm install froala-editor@5.6.0 vue-froala-wysiwyg@5.6.0       # Vue and Nuxt
npm install froala-editor@5.6.0 angular-froala-wysiwyg@5.6.0   # Angular
```

Until the package ships, build it (`python3 -I tools/build_preset.py --package` in this repository) and install it from its folder: `npm install <path to>/packages/preset-advanced`.

The CSS goes in once per app: Froala's `froala-editor/css/froala_editor.pkgd.min.css`, then `@froala/preset-advanced/styles.css` (in Angular, both in `angular.json` under `styles`, as `node_modules/froala-editor/css/froala_editor.pkgd.min.css` and `node_modules/@froala/preset-advanced/dist/styles.css`).

The license key comes from your environment (`VITE_FROALA_KEY`, `NEXT_PUBLIC_FROALA_KEY`, `NUXT_PUBLIC_FROALA_KEY`, Angular's `environment.froalaKey`), never from the repository. Without one, Froala shows its license notice, and the package never hides it.
