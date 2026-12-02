// Froala's official Vue wrapper, in the browser only (.client).
import VueFroala from 'vue-froala-wysiwyg';

export default defineNuxtPlugin(nuxtApp => { nuxtApp.vueApp.use(VueFroala); });
