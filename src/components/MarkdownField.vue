<script setup>
import { MdEditor } from 'md-editor-v3';
import 'md-editor-v3/lib/style.css';
import { useI18n } from '../i18n';

defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  height: { type: String, default: '220px' },
});

const emit = defineEmits(['update:modelValue']);
const { editorLanguage } = useI18n();
</script>

<template>
  <MdEditor
    :model-value="modelValue"
    :language="editorLanguage"
    :placeholder="placeholder"
    :style="{ height }"
    preview-theme="github"
    code-theme="github"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
