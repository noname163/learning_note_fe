<script setup>
import { computed } from 'vue';
import { MdPreview } from 'md-editor-v3';

const props = defineProps({
  value: { type: String, default: '' },
  fallback: { type: String, default: '' },
});

const editorId = `markdown-preview-${Math.random().toString(36).slice(2)}`;
const hasValue = computed(() => Boolean(props.value && props.value.trim()));
</script>

<template>
  <div v-if="hasValue" class="markdown-viewer">
    <MdPreview :editor-id="editorId" :model-value="value" preview-theme="github" />
  </div>
  <p v-else-if="fallback" class="markdown-empty">{{ fallback }}</p>
</template>
