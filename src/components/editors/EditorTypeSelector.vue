<script setup>
import { EDITOR_TYPES, editorTypeLabelKey } from '../../editor/editorTypes';
import { useI18n } from '../../i18n';

defineProps({ modelValue: { type: String, default: 'MARKDOWN' }, disabled: Boolean });
const emit = defineEmits(['update:modelValue']);
const { t } = useI18n();
</script>

<template>
  <label class="editor-type-selector">
    <span>{{ t('editor.type.label') }}</span>
    <select :value="modelValue" :disabled="disabled" @change="emit('update:modelValue', $event.target.value)">
      <option v-for="type in EDITOR_TYPES" :key="type" :value="type">{{ t(editorTypeLabelKey(type)) }}</option>
    </select>
  </label>
</template>
