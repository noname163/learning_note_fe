<script setup>
import { onMounted, ref } from 'vue';
import { archiveTemplate, createTemplate, duplicateTemplate, listTemplates, restoreTemplate, setDefaultTemplate, updateTemplate } from '../services/templateService';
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
  await fn(template.id);
  await load();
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
        <p>Create reusable content snippets for Markdown editors.</p>
      </div>
      <button @click="editing = null; showForm = true">{{ t('templates.saveTemplate') }}</button>
    </header>
    <section class="panel template-filter">
      <input v-model="keyword" placeholder="Search templates" @keyup.enter="load">
      <select v-model="editorContext"><option value="">All contexts</option><option v-for="context in contexts" :key="context" :value="context">{{ context }}</option></select>
      <select v-model="contentType"><option value="">All content types</option><option value="MARKDOWN">Markdown</option><option value="PLAIN_TEXT">Plain text</option></select>
      <select v-model="scope"><option value="">{{ t('common.all') }} scopes</option><option value="USER">{{ t('templates.myTemplates') }}</option><option value="SYSTEM">{{ t('templates.system') }} Templates</option></select>
      <select v-model="status"><option value="">Active and archived</option><option value="ACTIVE">Active</option><option value="ARCHIVED">Archived</option></select>
      <button @click="load">Search</button>
    </section>
    <p v-if="error" class="error">{{ error }}</p>
    <section v-if="showForm" class="panel template-editor">
      <h2>{{ editing ? 'Edit' : 'Create' }} template</h2>
      <TemplateForm :initial-value="editing" :submitting="submitting" @submit="save" @cancel="showForm = false" />
    </section>
    <div class="template-grid">
      <TemplateCard v-for="item in items" :key="item.id" :template="item" @select="preview = item" @preview="preview = item" @edit="edit" @duplicate="act(duplicateTemplate, $event)" @archive="act(archiveTemplate, $event)" @restore="act(restoreTemplate, $event)" @default="act(setDefaultTemplate, $event)" />
      <p v-if="!items.length">No templates found.</p>
    </div>
    <TemplatePreviewModal :open="!!preview" :template="preview" @close="preview = null" />
  </main>
</template>
