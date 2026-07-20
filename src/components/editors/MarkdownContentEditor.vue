<script setup>
import { MdEditor } from 'md-editor-v3';
import { useI18n } from '../../i18n';

defineProps({ modelValue: { type: String, default: '' }, placeholder: { type: String, default: '' }, readOnly: Boolean, minHeight: { type: String, default: '220px' } });
const emit = defineEmits(['update:modelValue']);
const { editorLanguage } = useI18n();
</script>

<template>
  <MdEditor class="markdown-editor-control" :model-value="modelValue" :style="{ '--editor-height': minHeight }" :placeholder="placeholder" :read-only="readOnly" :language="editorLanguage" preview-theme="github" no-upload-img @update:model-value="emit('update:modelValue', $event)" />
</template>
