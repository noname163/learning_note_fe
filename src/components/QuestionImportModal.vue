<script setup>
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
    error.value = errorMessage(e, 'Cannot download template.');
  }
}

async function previewFile() {
  if (!file.value) {
    error.value = 'Choose a CSV or JSON file first.';
    return;
  }
  busy.value = true;
  error.value = '';
  try {
    preview.value = (await previewQuestionImport(file.value, context())).data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot preview import file.');
  } finally {
    busy.value = false;
  }
}

async function confirmImport() {
  if (!selectedItems.value.length) {
    error.value = 'No valid rows selected for import.';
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
    error.value = errorMessage(e, 'Cannot import questions.');
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div v-if="open" class="modal-backdrop">
    <section class="question-import-modal">
      <header class="section-header">
        <div>
          <h2>Import questions</h2>
          <p>Preview CSV or JSON rows before importing them.</p>
        </div>
        <button class="secondary" type="button" @click="emit('close')">Close</button>
      </header>

      <p v-if="error" class="error">{{ error }}</p>

      <div class="import-toolbar">
        <button class="secondary" type="button" @click="downloadTemplate('csv')">Download CSV Template</button>
        <button class="secondary" type="button" @click="downloadTemplate('json')">Download JSON Template</button>
      </div>

      <label class="file-input">
        CSV or JSON file
        <input type="file" accept=".csv,.json,application/json,text/csv" @change="onFileChange" />
      </label>
      <div class="form-actions">
        <button type="button" :disabled="busy || !file" @click="previewFile">Upload preview</button>
      </div>

      <section v-if="preview" class="import-preview">
        <div class="import-summary">
          <b>{{ preview.totalRows }}</b> rows
          <b>{{ preview.validRows }}</b> valid
          <b>{{ preview.invalidRows }}</b> invalid
        </div>
        <label class="check-row">
          <input v-model="importValidOnly" type="checkbox" />
          Import valid rows only
        </label>

        <div class="question-table-wrap import-preview-table">
          <table class="question-table">
            <thead>
              <tr>
                <th>Row</th>
                <th>Type</th>
                <th>Difficulty</th>
                <th>Question</th>
                <th>Status</th>
                <th>Errors</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in preview.items" :key="item.rowNumber">
                <td>{{ item.rowNumber }}</td>
                <td>{{ item.questionType || '-' }}</td>
                <td>{{ item.difficulty || '-' }}</td>
                <td>{{ itemPrompt(item) || '-' }}</td>
                <td>
                  <span :class="['import-status', item.valid ? 'valid' : 'invalid']">{{ item.valid ? 'Valid' : 'Invalid' }}</span>
                </td>
                <td>{{ item.errors?.join(', ') || '-' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <section class="import-preview-cards">
          <article v-for="item in preview.items" :key="item.rowNumber" class="import-row-card">
            <div>
              <b>Row {{ item.rowNumber }}</b>
              <span :class="['import-status', item.valid ? 'valid' : 'invalid']">{{ item.valid ? 'Valid' : 'Invalid' }}</span>
            </div>
            <p>{{ item.questionType || '-' }} / {{ item.difficulty || '-' }}</p>
            <p>{{ itemPrompt(item) || '-' }}</p>
            <p v-if="item.errors?.length" class="error">{{ item.errors.join(', ') }}</p>
          </article>
        </section>

        <div class="form-actions">
          <button type="button" :disabled="busy || !validItems.length" @click="confirmImport">Confirm Import</button>
        </div>
      </section>
    </section>
  </div>
</template>
