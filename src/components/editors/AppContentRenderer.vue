<script setup>
import { computed } from 'vue';
import { MdPreview } from 'md-editor-v3';
import { normalizeEditorType } from '../../editor/editorTypes';
import { sanitizeHtml, tiptapJsonToHtml } from '../../editor/editorContentConverter';

const props = defineProps({ content: { type: String, default: '' }, value: { type: String, default: '' }, editorType: { type: String, default: 'MARKDOWN' }, fallback: { type: String, default: '' } });
const editorId = `content-preview-${Math.random().toString(36).slice(2)}`;
const actualContent = computed(() => props.content || props.value || '');
const type = computed(() => normalizeEditorType(props.editorType));
const hasValue = computed(() => Boolean(actualContent.value.trim()));
const html = computed(() => sanitizeHtml(tiptapJsonToHtml(actualContent.value)));
</script>

<template>
  <div v-if="hasValue && type === 'MARKDOWN'" class="markdown-viewer">
    <MdPreview :editor-id="editorId" :model-value="actualContent" preview-theme="github" />
  </div>
  <div v-else-if="hasValue && type === 'RICH_TEXT'" class="content-renderer rich-text-renderer" v-html="html" />
  <p v-else-if="hasValue" class="content-renderer plain-text-renderer">{{ actualContent }}</p>
  <p v-else-if="fallback" class="markdown-empty">{{ fallback }}</p>
</template>
