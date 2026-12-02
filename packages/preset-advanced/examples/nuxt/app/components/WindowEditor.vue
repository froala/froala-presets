<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { mount } from '@froala/preset-advanced';

const el = ref(null);
const key = useRuntimeConfig().public.froalaKey;
let app = null;
onMounted(() => { app = mount(el.value, { FroalaEditor, key, view: 'advanced' }); });
onBeforeUnmount(() => { if (app) app.destroy(); });
</script>

<template>
  <div ref="el" />
</template>
