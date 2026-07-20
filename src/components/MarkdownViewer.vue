<script setup>
import { computed } from 'vue';
import { MdPreview } from 'md-editor-v3';
import AppContentRenderer from './editors/AppContentRenderer.vue';

const props = defineProps({
  value: { type: String, default: '' },
  editorType: { type: String, default: 'MARKDOWN' },
  fallback: { type: String, default: '' },
});

const editorId = `markdown-preview-${Math.random().toString(36).slice(2)}`;
const hasValue = computed(() => Boolean(props.value && props.value.trim()));
</script>

<template>
  <AppContentRenderer v-if="editorType !== 'MARKDOWN'" :content="value" :editor-type="editorType" :fallback="fallback" />
  <div v-else-if="hasValue" class="markdown-viewer">
    <MdPreview :editor-id="editorId" :model-value="value" preview-theme="github" />
  </div>
  <p v-else-if="fallback" class="markdown-empty">{{ fallback }}</p>
</template>
