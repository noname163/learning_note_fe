<script setup>
import { ref } from 'vue';
import { createTemplateFromContent } from '../../services/templateService';
import { convertEditorContent, isContentEmpty } from '../../editor/editorContentConverter';
import { normalizeEditorType } from '../../editor/editorTypes';
import { useI18n } from '../../i18n';
import ContentTemplateSelectorModal from '../ContentTemplateSelectorModal.vue';
import EditorConversionDialog from './EditorConversionDialog.vue';
import EditorTypeSelector from './EditorTypeSelector.vue';
import MarkdownContentEditor from './MarkdownContentEditor.vue';
import PlainTextContentEditor from './PlainTextContentEditor.vue';
import TiptapContentEditor from './TiptapContentEditor.vue';

const props = defineProps({
  modelValue: { type: String, default: '' },
  editorType: { type: String, default: 'MARKDOWN' },
  label: { type: String, default: '' },
  editorContext: { type: String, default: 'GENERIC' },
  placeholder: { type: String, default: '' },
  minHeight: { type: String, default: '220px' },
  height: { type: String, default: '' },
  readOnly: Boolean,
  templatesEnabled: { type: Boolean, default: false },
  allowEditorTypeSelection: { type: Boolean, default: true },
});
const emit = defineEmits(['update:modelValue', 'update:editorType', 'template-applied']);
const { t } = useI18n();
const showTemplates = ref(false);
const message = ref('');
const pendingType = ref('');

function requestType(nextType) {
  const normalized = normalizeEditorType(nextType);
  if (normalized === normalizeEditorType(props.editorType)) return;
  if (!isContentEmpty(props.modelValue, props.editorType)) {
    pendingType.value = normalized;
    return;
  }
  emit('update:editorType', normalized);
}

function confirmConversion(converted) {
  emit('update:modelValue', converted);
  emit('update:editorType', pendingType.value);
  pendingType.value = '';
}

function clearAndSwitch() {
  emit('update:modelValue', '');
  emit('update:editorType', pendingType.value);
  pendingType.value = '';
}

function joinForAppend(current, snippet) {
  if (!current.trim()) return snippet;
  return `${current.replace(/\s*$/, '')}\n\n${snippet.replace(/^\s*/, '')}`;
}

function applyTemplate({ template, content, mode }) {
  const converted = template.editorType && template.editorType !== props.editorType ? convertEditorContent(content, template.editorType, props.editorType) : content;
  const current = props.modelValue || '';
  emit('update:modelValue', mode === 'REPLACE' ? converted : joinForAppend(current, converted));
  emit('template-applied', template);
  if (mode === 'INSERT_AT_CURSOR') message.value = t('templates.cursorAppendFallback');
}

async function saveAsTemplate() {
  const content = props.modelValue || '';
  if (isContentEmpty(content, props.editorType)) {
    message.value = t('templates.addContentBeforeSaving');
    return;
  }
  const name = window.prompt(t('templates.name'));
  if (!name?.trim()) return;
  await createTemplateFromContent({
    name: name.trim(),
    description: '',
    editorContext: props.editorContext,
    contentType: props.editorType === 'PLAIN_TEXT' ? 'PLAIN_TEXT' : 'MARKDOWN',
    editorType: props.editorType,
    content,
  });
  message.value = t('templates.saveTemplate');
}
</script>

<template>
  <div class="app-content-editor">
    <div v-if="label || allowEditorTypeSelection || templatesEnabled" class="editor-toolbar-row">
      <label v-if="label" class="field-label">{{ label }}</label>
      <EditorTypeSelector v-if="allowEditorTypeSelection" :model-value="normalizeEditorType(editorType)" :disabled="readOnly" @update:model-value="requestType" />
      <div v-if="templatesEnabled" class="editor-template-actions">
        <button type="button" class="secondary" @click="showTemplates = true">{{ t('templates.title') }}</button>
        <button type="button" class="secondary" @click="saveAsTemplate">{{ t('templates.saveTemplate') }}</button>
      </div>
    </div>
    <TiptapContentEditor v-if="normalizeEditorType(editorType) === 'RICH_TEXT'" :model-value="modelValue" :placeholder="placeholder" :read-only="readOnly" :min-height="height || minHeight" @update:model-value="emit('update:modelValue', $event)" />
    <PlainTextContentEditor v-else-if="normalizeEditorType(editorType) === 'PLAIN_TEXT'" :model-value="modelValue" :placeholder="placeholder" :read-only="readOnly" :min-height="height || minHeight" @update:model-value="emit('update:modelValue', $event)" />
    <MarkdownContentEditor v-else :model-value="modelValue" :placeholder="placeholder" :read-only="readOnly" :min-height="height || minHeight" @update:model-value="emit('update:modelValue', $event)" />
    <div class="editor-meta-row">
      <span>{{ t('editor.status.characters', { count: (modelValue || '').length }) }}</span>
      <span v-if="message">{{ message }}</span>
    </div>
    <ContentTemplateSelectorModal :open="showTemplates" :editor-context="editorContext" :content-type="editorType === 'PLAIN_TEXT' ? 'PLAIN_TEXT' : 'MARKDOWN'" :has-content="!isContentEmpty(modelValue, editorType)" @close="showTemplates = false" @apply="applyTemplate" />
    <EditorConversionDialog :open="!!pendingType" :content="modelValue" :source-type="editorType" :target-type="pendingType" @cancel="pendingType = ''" @clear="clearAndSwitch" @confirm="confirmConversion" />
  </div>
</template>
