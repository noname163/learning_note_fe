<script setup>
import { useI18n } from '../i18n';
import { computed, ref, watch } from 'vue';
import { errorMessage } from '../api';
import { confirmQuestionImport, downloadQuestionTemplate, previewQuestionImport } from '../services/questionService';

const props = defineProps({
  open: { type: Boolean, default: false },
  topicId: { type: [Number, String], default: null },
  noteId: { type: [Number, String], default: null },
  referenceNoteId: { type: [Number, String], default: null },
  topicScoped: { type: Boolean, default: false },
});
const { t } = useI18n();
const emit = defineEmits(['close', 'imported']);

const file = ref(null);
const preview = ref(null);
const error = ref('');
const busy = ref(false);
const importValidOnly = ref(true);

const validItems = computed(() => preview.value?.items?.filter((item) => item.valid) || []);
const selectedItems = computed(() => (importValidOnly.value ? validItems.value : preview.value?.items || []));

watch(() => props.open, (open) => {
  if (!open) return;
  file.value = null;
  preview.value = null;
  error.value = '';
  importValidOnly.value = true;
});

function context() {
  return {
    topicId: props.topicId || null,
    noteId: props.noteId || null,
    referenceNoteId: props.referenceNoteId || props.noteId || null,
    topicScoped: props.topicScoped,
  };
}

function onFileChange(event) {
  file.value = event.target.files?.[0] || null;
  preview.value = null;
  error.value = '';
}

function itemPrompt(item) {
  return item.questionType === 'FLASHCARD' ? item.frontText : item.questionText;
}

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

async function downloadTemplate(format) {
  error.value = '';
  try {
    const response = await downloadQuestionTemplate(format, context());
    downloadBlob(response.data, `questions-template.${format}`);
  } catch (e) {
    error.value = errorMessage(e, t('question.cannotDownloadTemplate'));
  }
}

async function previewFile() {
  if (!file.value) {
    error.value = t('question.chooseImportFile');
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    preview.value = (await previewQuestionImport(file.value, context())).data;
  } catch (e) {
    error.value = errorMessage(e, t('question.cannotPreviewImport'));
  } finally {
    busy.value = false;
  }
}

async function confirmImport() {
  if (!selectedItems.value.length) {
    error.value = t('question.noValidRows');
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    const response = await confirmQuestionImport({
      topicId: props.topicId ? Number(props.topicId) : null,
      referenceNoteId: props.referenceNoteId || props.noteId ? Number(props.referenceNoteId || props.noteId) : null,
      items: selectedItems.value,
    }, context());
    emit('imported', response.data);
    emit('close');
  } catch (e) {
    error.value = errorMessage(e, t('question.cannotImportQuestions'));
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <Teleport to="body">
  <div v-if="open" class="modal-backdrop">
    <section class="question-import-modal" role="dialog" aria-modal="true" :aria-label="t('question.importTitle')" @keydown.esc="emit('close')">
      <header class="section-header">
        <div>
          <h2>{{ t('question.importTitle') }}</h2>
          <p>{{ t('question.importSubtitle') }}</p>
        </div>
        <button class="secondary" type="button" @click="emit('close')">{{ t('common.close') }}</button>
      </header>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="import-toolbar">
        <button class="secondary" type="button" @click="downloadTemplate('csv')">{{ t('question.downloadCsvTemplate') }}</button>
        <button class="secondary" type="button" @click="downloadTemplate('json')">{{ t('question.downloadJsonTemplate') }}</button>
      </div>

      <label class="file-input">
        {{ t('question.csvOrJsonFile') }}
        <input type="file" accept=".csv,.json,application/json,text/csv" @change="onFileChange" />
      </label>
      <div class="form-actions">
        <button type="button" :disabled="busy || !file" @click="previewFile">{{ t('question.uploadPreview') }}</button>
      </div>

      <section v-if="preview" class="import-preview">
        <div class="import-summary">
          <b>{{ preview.totalRows }}</b> {{ t('question.rows') }}
          <b>{{ preview.validRows }}</b> {{ t('common.valid') }}
          <b>{{ preview.invalidRows }}</b> {{ t('common.invalid') }}
        </div>
        <label class="check-row">
          <input v-model="importValidOnly" type="checkbox" />
          {{ t('question.importValidRowsOnly') }}
        </label>

        <div class="question-table-wrap import-preview-table" tabindex="0">
          <table class="question-table">
            <thead>
              <tr>
                <th>{{ t('question.importRow') }}</th>
                <th>{{ t('question.type') }}</th>
                <th>{{ t('question.difficulty') }}</th>
                <th>{{ t('notes.question') }}</th>
                <th>{{ t('question.status') }}</th>
                <th>{{ t('question.errors') }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in preview.items" :key="item.rowNumber">
                <td>{{ item.rowNumber }}</td>
                <td>{{ item.questionType || '-' }}</td>
                <td>{{ item.difficulty ? t(`enum.difficulty.${item.difficulty}`) : '-' }}</td>
                <td>{{ itemPrompt(item) || '-' }}</td>
                <td>
                  <span :class="['import-status', item.valid ? 'valid' : 'invalid']">{{ item.valid ? t('common.valid') : t('common.invalid') }}</span>
                </td>
                <td>{{ item.errors?.join(', ') || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <section class="import-preview-cards">
          <article v-for="item in preview.items" :key="item.rowNumber" class="import-row-card">
            <div>
              <b>{{ t('question.importRow') }} {{ item.rowNumber }}</b>
              <span :class="['import-status', item.valid ? 'valid' : 'invalid']">{{ item.valid ? t('common.valid') : t('common.invalid') }}</span>
            </div>
            <p>{{ item.questionType || '-' }} / {{ item.difficulty ? t(`enum.difficulty.${item.difficulty}`) : '-' }}</p>
            <p>{{ itemPrompt(item) || '-' }}</p>
            <p v-if="item.errors?.length" class="error">{{ item.errors.join(', ') }}</p>
          </article>
        </section>

        <div class="form-actions">
          <button type="button" :disabled="busy || !validItems.length" @click="confirmImport">{{ t('question.confirmImport') }}</button>
        </div>
      </section>
    </section>  </div>
  </Teleport>
</template>