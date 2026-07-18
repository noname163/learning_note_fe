<script setup>
import { ref } from 'vue';
import { useI18n } from '../i18n';
import { exportNotesJson, importNoteMarkdown, importNotesJson } from '../services/noteService';

const { t } = useI18n();
const jsonResult = ref(null);
const markdownResult = ref(null);
const jsonError = ref('');
const markdownError = ref('');
const exporting = ref(false);
const importingJson = ref(false);
const importingMarkdown = ref(false);
const markdownForm = ref({
  topicId: '',
  topicTitle: '',
  markdown: '',
});

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

async function downloadJson() {
  exporting.value = true;
  jsonError.value = '';
  try {
    const payload = (await exportNotesJson()).data;
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `learning-notes-${new Date().toISOString().slice(0, 10)}.json`);
  } catch (e) {
    jsonError.value = e.response?.data?.message || t('settings.cannotExportNotes');
  } finally {
    exporting.value = false;
  }
}

async function uploadJson(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  importingJson.value = true;
  jsonError.value = '';
  jsonResult.value = null;
  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    const payload = Array.isArray(parsed) ? { notes: parsed } : parsed;
    jsonResult.value = (await importNotesJson(payload)).data;
  } catch (e) {
    jsonError.value = e.response?.data?.message || e.message || t('settings.cannotImportJson');
  } finally {
    importingJson.value = false;
    event.target.value = '';
  }
}

async function submitMarkdown() {
  importingMarkdown.value = true;
  markdownError.value = '';
  markdownResult.value = null;
  try {
    const payload = {
      topicId: markdownForm.value.topicId ? Number(markdownForm.value.topicId) : null,
      topicTitle: markdownForm.value.topicTitle || null,
      markdown: markdownForm.value.markdown,
    };
    markdownResult.value = (await importNoteMarkdown(payload)).data;
    if (markdownResult.value.imported > 0) {
      markdownForm.value.markdown = '';
    }
  } catch (e) {
    markdownError.value = e.response?.data?.message || t('settings.cannotImportMarkdown');
  } finally {
    importingMarkdown.value = false;
  }
}
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('settings.title') }}</h1>
        <p>{{ t('settings.subtitle') }}</p>
      </div>
    </header>

    <section class="panel settings-section">
      <div class="section-header">
        <div>
          <h2>{{ t('templates.title') }}</h2>
          <p>{{ t('templates.managementSubtitle') }}</p>
        </div>
        <RouterLink class="button-link" to="/settings/templates">{{ t('templates.actions.manage') }}</RouterLink>
      </div>
    </section>

    <section class="panel settings-section">
      <div class="section-header">
        <div>
          <h2>{{ t('settings.jsonTitle') }}</h2>
          <p>{{ t('settings.jsonSubtitle') }}</p>
        </div>
        <button :disabled="exporting" @click="downloadJson">
          {{ exporting ? t('settings.exporting') : t('settings.exportJson') }}
        </button>
      </div>

      <p v-if="jsonError" class="error">{{ jsonError }}</p>
      <label class="file-input">
        {{ t('settings.importJson') }}
        <input type="file" accept="application/json,.json" :disabled="importingJson" @change="uploadJson" />
      </label>
      <section v-if="jsonResult" class="import-result">
        <strong>{{ t('settings.importResult', jsonResult) }}</strong>
        <ul>
          <li v-for="message in jsonResult.messages" :key="message">{{ message }}</li>
        </ul>
      </section>
    </section>

    <section class="panel settings-section">
      <div class="section-header">
        <div>
          <h2>{{ t('settings.markdownTitle') }}</h2>
          <p>{{ t('settings.markdownSubtitle') }}</p>
        </div>
      </div>

      <p v-if="markdownError" class="error">{{ markdownError }}</p>
      <form class="settings-form" @submit.prevent="submitMarkdown">
        <label>
          {{ t('settings.topicId') }}
          <input v-model="markdownForm.topicId" type="number" min="1" />
        </label>
        <label>
          {{ t('settings.topicTitle') }}
          <input v-model="markdownForm.topicTitle" />
        </label>
        <label class="wide">
          {{ t('settings.markdownText') }}
          <textarea v-model="markdownForm.markdown" rows="14" required placeholder="# My note"></textarea>
        </label>
        <div class="form-actions wide">
          <button :disabled="importingMarkdown">
            {{ importingMarkdown ? t('settings.importing') : t('settings.importMarkdown') }}
          </button>
        </div>
      </form>

      <section v-if="markdownResult" class="import-result">
        <strong>{{ t('settings.importResult', markdownResult) }}</strong>
        <ul>
          <li v-for="message in markdownResult.messages" :key="message">{{ message }}</li>
        </ul>
      </section>
    </section>
  </main>
</template>
