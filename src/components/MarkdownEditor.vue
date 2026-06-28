<script setup>
import { MdEditor } from 'md-editor-v3';

defineProps({
  modelValue: { type: String, default: '' },
  height: { type: String, default: '220px' },
  placeholder: { type: String, default: '' },
});

const emit = defineEmits(['update:modelValue']);
</script>

<template>
  <MdEditor
    class="markdown-editor-control"
    :model-value="modelValue"
    :style="{ height }"
    :placeholder="placeholder"
    language="en-US"
    preview-theme="github"
    no-upload-img
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
