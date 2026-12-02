<!-- The whole window: mount once the element is in the page, destroy before it goes. -->
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { mount } from '@froala/preset-advanced';

const props = defineProps({ view: { type: String, default: 'advanced' } });
const el = ref(null);
let app = null;
onMounted(() => { app = mount(el.value, { FroalaEditor, key: import.meta.env.VITE_FROALA_KEY, view: props.view }); });
onBeforeUnmount(() => { if (app) app.destroy(); });
</script>

<template>
  <div ref="el" />
</template>
