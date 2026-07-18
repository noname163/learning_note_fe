<script setup>
import { ref } from 'vue';
import { MdEditor } from 'md-editor-v3';
import { createTemplateFromContent } from '../services/templateService';
import ContentTemplateSelectorModal from './ContentTemplateSelectorModal.vue';
import { useI18n } from '../i18n';

const props = defineProps({
  modelValue: { type: String, default: '' },
  label: { type: String, default: '' },
  editorContext: { type: String, default: 'GENERIC' },
  placeholder: { type: String, default: '' },
  minHeight: { type: String, default: '220px' },
  height: { type: String, default: '' },
  readOnly: Boolean,
  templatesEnabled: { type: Boolean, default: false },
});

const emit = defineEmits(['update:modelValue', 'template-applied']);
const { editorLanguage, t } = useI18n();
const showTemplates = ref(false);
const message = ref('');

function joinForAppend(current, snippet) {
  if (!current.trim()) return snippet;
  return `${current.replace(/\s*$/, '')}\n\n${snippet.replace(/^\s*/, '')}`;
}

function applyTemplate({ template, content, mode }) {
  const current = props.modelValue || '';
  const next = mode === 'REPLACE' ? content : joinForAppend(current, content);
  emit('update:modelValue', next);
  emit('template-applied', template);
  if (mode === 'INSERT_AT_CURSOR') message.value = t('templates.cursorAppendFallback');
}

async function saveAsTemplate() {
  const content = props.modelValue || '';
  if (!content.trim()) {
    message.value = t('templates.addContentBeforeSaving');
    return;
  }
  const name = window.prompt(t('templates.name'));
  if (!name?.trim()) return;
  await createTemplateFromContent({
    name: name.trim(),
    description: '',
    editorContext: props.editorContext,
    contentType: 'MARKDOWN',
    content,
  });
  message.value = t('templates.saveTemplate');
}
</script>

<template>
  <div class="app-markdown-editor">
    <div v-if="label || templatesEnabled" class="editor-toolbar-row">
      <label v-if="label" class="field-label">{{ label }}</label>
      <div v-if="templatesEnabled" class="editor-template-actions">
        <button type="button" class="secondary" @click="showTemplates = true">{{ t('templates.title') }}</button>
        <button type="button" class="secondary" @click="saveAsTemplate">{{ t('templates.saveTemplate') }}</button>
      </div>
    </div>
    <MdEditor
      class="markdown-editor-control"
      :model-value="modelValue"
      :style="{ '--editor-height': height || minHeight }"
      :placeholder="placeholder"
      :read-only="readOnly"
      :language="editorLanguage"
      preview-theme="github"
      no-upload-img
      @update:model-value="emit('update:modelValue', $event)"
    />
    <div class="editor-meta-row">
      <span>{{ (modelValue || '').length }} characters</span>
      <span v-if="message">{{ message }}</span>
    </div>
    <ContentTemplateSelectorModal
      :open="showTemplates"
      :editor-context="editorContext"
      content-type="MARKDOWN"
      :has-content="!!(modelValue || '').trim()"
      @close="showTemplates = false"
      @apply="applyTemplate"
    />
  </div>
</template>
