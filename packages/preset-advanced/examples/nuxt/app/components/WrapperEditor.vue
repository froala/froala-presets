<script setup>
import { ref } from 'vue';
import FroalaEditor from 'froala-editor';
import 'froala-editor/js/plugins.pkgd.min.js';
import { register, options } from '@froala/preset-advanced';

register(FroalaEditor);
const config = options({ view: 'advanced', key: useRuntimeConfig().public.froalaKey });
const model = ref('<p>Start writing</p>');
</script>

<template>
  <froala :tag="'textarea'" :config="config" v-model:value="model" />
</template>
