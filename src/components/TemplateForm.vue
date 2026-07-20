<script setup>
import { useI18n } from '../i18n';
import { reactive, watch } from 'vue';
import AppContentEditor from './editors/AppContentEditor.vue';

const editorContexts = [
  'GENERIC',
  'TOPIC_DESCRIPTION',
  'NOTE_SUMMARY',
  'NOTE_CONTENT',
  'QUESTION_SAMPLE_ANSWER',
  'QUESTION_EXPLANATION',
  'QUESTION_HINT',
  'QUESTION_KEY_POINTS',
  'QUESTION_COMMON_MISTAKES',
  'QUESTION_INTERVIEW_TIPS',
  'STUDY_PLAN_GOAL',
  'DAILY_LOG_CONTENT',
  'SKILL_PROOF_ANSWER',
];

const props = defineProps({ initialValue: Object, submitting: Boolean });
const { t } = useI18n();
const emit = defineEmits(['submit', 'cancel']);
const form = reactive({ name: '', description: '', editorContext: 'GENERIC', contentType: 'MARKDOWN', editorType: 'MARKDOWN', content: '', isDefault: false });

watch(() => props.initialValue, (value) => Object.assign(form, {
  name: value?.name || '',
  description: value?.description || '',
  editorContext: value?.editorContext || 'GENERIC',
  contentType: value?.contentType || 'MARKDOWN',
  editorType: value?.editorType || (value?.contentType === 'PLAIN_TEXT' ? 'PLAIN_TEXT' : 'MARKDOWN'),
  content: value?.content || '',
  isDefault: Boolean(value?.isDefault),
}), { immediate: true });

function submit() {
  emit('submit', {
    name: form.name.trim(),
    description: form.description,
    editorContext: form.editorContext,
    contentType: form.editorType === 'RICH_TEXT' ? 'TIPTAP_JSON' : form.editorType,
    editorType: form.editorType,
    content: form.content,
    isDefault: form.isDefault,
  });
}
</script>

<template>
  <form class="template-form" @submit.prevent="submit">
    <label>{{ t('templates.name') }}<input v-model="form.name" required maxlength="255"></label>
    <label>{{ t('templates.description') }}<textarea v-model="form.description" rows="2" /></label>
    <div class="form-grid">
      <label>{{ t('templates.editorContext') }}<select v-model="form.editorContext"><option v-for="context in editorContexts" :key="context" :value="context">{{ t(`templates.editorContexts.${context}`) }}</option></select></label>
      <label>{{ t('editor.type.label') }}<select v-model="form.editorType"><option value="MARKDOWN">{{ t('editor.type.markdown') }}</option><option value="RICH_TEXT">{{ t('editor.type.richText') }}</option><option value="PLAIN_TEXT">{{ t('editor.type.plainText') }}</option></select></label>
    </div>
    <label>{{ t('templates.content') }}<AppContentEditor v-model="form.content" v-model:editor-type="form.editorType" height="300px" :editor-context="form.editorContext" /></label>
    <label class="checkbox-row template-default-checkbox"><input v-model="form.isDefault" type="checkbox" /> <span>{{ t('templates.setAsDefault') }}</span></label>
    <div class="form-actions">
      <button type="button" class="secondary" @click="$emit('cancel')">{{ t('common.cancel') }}</button>
      <button :disabled="submitting || !form.name.trim() || !form.content.trim()">{{ t('templates.saveTemplate') }}</button>
    </div>
  </form>
</template>
