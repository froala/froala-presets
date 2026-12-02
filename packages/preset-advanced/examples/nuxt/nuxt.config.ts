// Nuxt 4: Froala's CSS and the preset's for every page, and the license key from the environment (NUXT_PUBLIC_FROALA_KEY).
export default defineNuxtConfig({
  css: ['froala-editor/css/froala_editor.pkgd.min.css', '@froala/preset-advanced/styles.css'],
  runtimeConfig: { public: { froalaKey: '' } }
});
