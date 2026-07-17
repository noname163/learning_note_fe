<script setup>
import MarkdownEditor from './MarkdownEditor.vue';

defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: '' },
  height: { type: String, default: '220px' },
  editorContext: { type: String, default: 'GENERIC' },
  templatesEnabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue']);
</script>

<template>
  <MarkdownEditor
    :model-value="modelValue"
    :placeholder="placeholder"
    :height="height"
    :editor-context="editorContext"
    :templates-enabled="templatesEnabled"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
