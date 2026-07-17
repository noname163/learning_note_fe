<script setup>
import AppMarkdownEditor from './AppMarkdownEditor.vue';

defineProps({
  modelValue: { type: String, default: '' },
  height: { type: String, default: '220px' },
  placeholder: { type: String, default: '' },
  label: { type: String, default: '' },
  editorContext: { type: String, default: 'GENERIC' },
  templatesEnabled: { type: Boolean, default: false },
  readOnly: Boolean,
});

const emit = defineEmits(['update:modelValue', 'template-applied']);
</script>

<template>
  <AppMarkdownEditor
    :model-value="modelValue"
    :height="height"
    :placeholder="placeholder"
    :label="label"
    :editor-context="editorContext"
    :templates-enabled="templatesEnabled"
    :read-only="readOnly"
    @update:model-value="emit('update:modelValue', $event)"
    @template-applied="emit('template-applied', $event)"
  />
</template>
