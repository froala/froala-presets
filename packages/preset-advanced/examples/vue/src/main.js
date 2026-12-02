// Vue 3 with Vite: Froala's CSS and the preset's, and Froala's official Vue wrapper, once for the app.
import { createApp } from 'vue';
import 'froala-editor/js/plugins.pkgd.min.js';
import 'froala-editor/css/froala_editor.pkgd.min.css';
import '@froala/preset-advanced/styles.css';
import VueFroala from 'vue-froala-wysiwyg';
import App from './App.vue';

createApp(App).use(VueFroala).mount('#app');
