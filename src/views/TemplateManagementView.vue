<script setup>
import { onMounted, ref } from 'vue';
import { archiveTemplate, createTemplate, deleteTemplate, duplicateTemplate, listTemplates, restoreTemplate, setDefaultTemplate, unsetDefaultTemplate, updateTemplate } from '../services/templateService';
import TemplateCard from '../components/TemplateCard.vue';
import TemplateForm from '../components/TemplateForm.vue';
import { useI18n } from '../i18n';
import TemplatePreviewModal from '../components/TemplatePreviewModal.vue';
import { errorMessage, pageItems } from '../api';

const contexts = ['NOTE_CONTENT', 'NOTE_SUMMARY', 'TOPIC_DESCRIPTION', 'QUESTION_SAMPLE_ANSWER', 'QUESTION_EXPLANATION', 'DAILY_LOG_CONTENT', 'STUDY_PLAN_GOAL', 'SKILL_PROOF_ANSWER', 'GENERIC'];
const editorContext = ref('');
const contentType = ref('MARKDOWN');
const status = ref('');
const { t } = useI18n();
const scope = ref('');
const items = ref([]);
const editing = ref(null);
const showForm = ref(false);
const preview = ref(null);
const keyword = ref('');
const error = ref('');
const submitting = ref(false);

async function load() {
  try {
    items.value = pageItems((await listTemplates({
      editorContext: editorContext.value || undefined,
      contentType: contentType.value || undefined,
      status: status.value || undefined,
      scope: scope.value || undefined,
      keyword: keyword.value,
      size: 100,
    })).data);
  } catch (e) {
    error.value = errorMessage(e);
  }
}

async function save(payload) {
  submitting.value = true;
  try {
    editing.value ? await updateTemplate(editing.value.id, payload) : await createTemplate(payload);
    showForm.value = false;
    editing.value = null;
    await load();
  } finally {
    submitting.value = false;
  }
}

async function act(fn, template) {
  try {
    await fn(template.id);
    await load();
  } catch (e) {
    error.value = errorMessage(e);
  }
}

async function remove(template) {
  if (!window.confirm(t('templates.deleteConfirm', { name: template.name }))) return;
  await act(deleteTemplate, template);
}

function edit(template) {
  if (template.scope !== 'USER') return;
  editing.value = template;
  showForm.value = true;
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('templates.title') }}</h1>
        <p>{{ t('templates.managementSubtitle') }}</p>
      </div>
      <button @click="editing = null; showForm = true">{{ t('templates.actions.create') }}</button>
    </header>
    <section class="panel template-filter">
      <input v-model="keyword" :placeholder="t('templates.search')" @keyup.enter="load">
      <select v-model="editorContext"><option value="">{{ t('templates.filters.allContexts') }}</option><option v-for="context in contexts" :key="context" :value="context">{{ t(`templates.editorContexts.${context}`) }}</option></select>
      <select v-model="contentType"><option value="">{{ t('templates.filters.allContentTypes') }}</option><option value="MARKDOWN">{{ t('templates.contentTypes.MARKDOWN') }}</option><option value="PLAIN_TEXT">{{ t('templates.contentTypes.PLAIN_TEXT') }}</option></select>
      <select v-model="scope"><option value="">{{ t('templates.filters.allScopes') }}</option><option value="USER">{{ t('templates.myTemplates') }}</option><option value="SYSTEM">{{ t('templates.system') }}</option></select>
      <select v-model="status"><option value="">{{ t('templates.filters.activeAndArchived') }}</option><option value="ACTIVE">{{ t('templates.statuses.ACTIVE') }}</option><option value="ARCHIVED">{{ t('templates.statuses.ARCHIVED') }}</option></select>
      <button @click="load">{{ t('templates.search') }}</button>
    </section>
    <p v-if="error" class="error">{{ error }}</p>
    <section v-if="showForm" class="panel template-editor">
      <h2>{{ editing ? t('templates.actions.edit') : t('templates.actions.create') }}</h2>
      <TemplateForm :initial-value="editing" :submitting="submitting" @submit="save" @cancel="showForm = false" />
    </section>
    <div class="template-grid">
      <TemplateCard v-for="item in items" :key="item.id" :template="item" @select="preview = item" @preview="preview = item" @edit="edit" @duplicate="act(duplicateTemplate, $event)" @archive="act(archiveTemplate, $event)" @restore="act(restoreTemplate, $event)" @default="act(setDefaultTemplate, $event)" @unset-default="act(unsetDefaultTemplate, $event)" @delete="remove" />
      <p v-if="!items.length">{{ t('templates.noTemplatesFound') }}</p>
    </div>
    <TemplatePreviewModal :open="!!preview" :template="preview" @close="preview = null" />
  </main>
</template>
