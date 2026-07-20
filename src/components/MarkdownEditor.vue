<script setup>
import AppMarkdownEditor from './AppMarkdownEditor.vue';
import AppContentEditor from './editors/AppContentEditor.vue';

defineProps({
  modelValue: { type: String, default: '' },
  height: { type: String, default: '220px' },
  placeholder: { type: String, default: '' },
  label: { type: String, default: '' },
  editorContext: { type: String, default: 'GENERIC' },
  templatesEnabled: { type: Boolean, default: false },
  readOnly: Boolean,
  editorType: { type: String, default: 'MARKDOWN' },
  allowEditorTypeSelection: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue', 'update:editorType', 'template-applied']);
</script>

<template>
  <AppContentEditor
    v-if="allowEditorTypeSelection || editorType !== 'MARKDOWN'"
    :model-value="modelValue"
    :editor-type="editorType"
    :height="height"
    :placeholder="placeholder"
    :label="label"
    :editor-context="editorContext"
    :templates-enabled="templatesEnabled"
    :read-only="readOnly"
    :allow-editor-type-selection="allowEditorTypeSelection"
    @update:model-value="emit('update:modelValue', $event)"
    @update:editor-type="emit('update:editorType', $event)"
    @template-applied="emit('template-applied', $event)"
  />
  <AppMarkdownEditor
    v-else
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
