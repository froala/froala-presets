<!-- Froala's official Vue wrapper with the preset's options: the editor and its toolbar, without the window. -->
<script setup>
import { computed, ref } from 'vue';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { register, options } from '@froala/preset-advanced';

const props = defineProps({ view: { type: String, default: 'advanced' } });
register(FroalaEditor);
const config = computed(() => options({ view: props.view, key: import.meta.env.VITE_FROALA_KEY }));
const model = ref('<p>Start writing</p>');
</script>

<template>
  <froala :tag="'textarea'" :config="config" v-model:value="model" />
</template>
