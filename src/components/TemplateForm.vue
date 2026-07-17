<script setup>
import { useI18n } from '../i18n';
import { reactive, watch } from 'vue';
import MarkdownEditor from './MarkdownEditor.vue';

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
const form = reactive({ name: '', description: '', editorContext: 'GENERIC', contentType: 'MARKDOWN', content: '' });

watch(() => props.initialValue, (value) => Object.assign(form, {
  name: value?.name || '',
  description: value?.description || '',
  editorContext: value?.editorContext || 'GENERIC',
  contentType: value?.contentType || 'MARKDOWN',
  content: value?.content || '',
}), { immediate: true });

function submit() {
  emit('submit', {
    name: form.name.trim(),
    description: form.description,
    editorContext: form.editorContext,
    contentType: form.contentType,
    content: form.content,
  });
}
</script>

<template>
  <form class="template-form" @submit.prevent="submit">
    <label>{{ t('templates.name') }}<input v-model="form.name" required maxlength="255"></label>
    <label>{{ t('templates.description') }}<textarea v-model="form.description" rows="2" /></label>
    <div class="form-grid">
      <label>{{ t('templates.editorContext') }}<select v-model="form.editorContext"><option v-for="context in editorContexts" :key="context" :value="context">{{ context }}</option></select></label>
      <label>{{ t('templates.contentType') }}<select v-model="form.contentType"><option value="MARKDOWN">Markdown</option><option value="PLAIN_TEXT">Plain text</option></select></label>
    </div>
    <label>{{ t('notes.content') }}<MarkdownEditor v-model="form.content" height="300px" :editor-context="form.editorContext" /></label>
    <div class="form-actions">
      <button type="button" class="secondary" @click="$emit('cancel')">{{ t('common.cancel') }}</button>
      <button :disabled="submitting || !form.name.trim() || !form.content.trim()">{{ t('templates.saveTemplate') }}</button>
    </div>
  </form>
</template>
