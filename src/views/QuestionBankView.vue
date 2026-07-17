<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import QuestionImportModal from '../components/QuestionImportModal.vue';
import { errorMessage } from '../api';
import { listNotes } from '../services/noteService';
import { listTopics } from '../services/topicService';
import {
  QUESTION_DIFFICULTIES,
  QUESTION_TYPES,
  archiveQuestion,
  createLearnSession,
  createQuestion,
  deleteQuestion,
  listQuestions,
  restoreQuestion,
  updateQuestion,
} from '../services/questionService';

const questions = ref([]);
const topics = ref([]);
const notes = ref([]);
const selectedIds = ref(new Set());
const filters = ref({ keyword: '', topicId: '', referenceNoteId: '', questionType: '', difficulty: '', reviewStatus: '', sourceType: '' });
const loading = ref(true);
const error = ref('');
const modalOpen = ref(false);
const importModalOpen = ref(false);
const editingQuestion = ref(null);
const saving = ref(false);
const pendingDelete = ref(null);
const router = useRouter();

async function loadLookups() {
  const [topicResponse, noteResponse] = await Promise.all([
    listTopics({ size: 200 }),
    listNotes({ size: 500 }),
  ]);
  topics.value = topicResponse.data.content || topicResponse.data;
  notes.value = noteResponse.data.content || noteResponse.data;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const params = Object.fromEntries(Object.entries(filters.value).filter(([, value]) => value));
    questions.value = (await listQuestions(params)).data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load questions.');
  } finally {
    loading.value = false;
  }
}

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function toggleSelected(id) {
  const next = new Set(selectedIds.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selectedIds.value = next;
}

function openCreate() {
  editingQuestion.value = null;
  modalOpen.value = true;
}

function openEdit(question) {
  editingQuestion.value = question;
  modalOpen.value = true;
}

async function saveQuestion(payload) {
  saving.value = true;
  error.value = '';
  try {
    if (editingQuestion.value) await updateQuestion(editingQuestion.value.id, payload);
    else await createQuestion({ ...payload, noteId: null });
    modalOpen.value = false;
    await load();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot save question.');
  } finally {
    saving.value = false;
  }
}

function openImport() {
  importModalOpen.value = true;
}

async function afterImport() {
  await load();
}

async function toggleArchive(question) {
  try {
    if (question.reviewStatus === 'ARCHIVED') await restoreQuestion(question.id);
    else await archiveQuestion(question.id);
    await load();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot update archive status.');
  }
}

async function confirmDelete() {
  try {
    await deleteQuestion(pendingDelete.value.id);
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot delete question.');
  }
}

async function startSelectedReview() {
  if (!selectedIds.value.size) return;
  try {
    const created = (await createLearnSession({ mode: 'SELECTED_QUESTIONS', questionIds: [...selectedIds.value], applySpacedRepetition: true })).data;
    selectedIds.value = new Set();
    await router.push({ name: 'learn-session', params: { sessionId: created.id } });
  } catch (e) {
    error.value = errorMessage(e, 'Cannot start selected review.');
  }
}

onMounted(async () => {
  await loadLookups();
  await load();
});
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>Question Bank</h1>
        <p>Search, filter, create, edit, archive, and delete questions across topics.</p>
      </div>
      <div class="topic-actions">
        <button class="secondary" :disabled="!selectedIds.size" @click="startSelectedReview">Start practice from selected</button>
        <button class="secondary" @click="openImport">Import Questions</button>
        <button @click="openCreate">Create question</button>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <form class="filters question-bank-filters" @submit.prevent="load">
      <input v-model="filters.keyword" placeholder="Search questions" />
      <select v-model="filters.topicId">
        <option value="">All topics</option>
        <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
      </select>
      <select v-model="filters.referenceNoteId">
        <option value="">All notes</option>
        <option v-for="note in notes" :key="note.id" :value="note.id">{{ note.title }}</option>
      </select>
      <select v-model="filters.questionType">
        <option value="">All types</option>
        <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ type.replace('_', ' ') }}</option>
      </select>
      <select v-model="filters.difficulty">
        <option value="">All difficulty</option>
        <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
      </select>
      <select v-model="filters.reviewStatus">
        <option value="">All status</option>
        <option value="ACTIVE">ACTIVE</option>
        <option value="ARCHIVED">ARCHIVED</option>
        <option value="SUSPENDED">SUSPENDED</option>
      </select>
      <button>Apply</button>
    </form>

    <p v-if="loading">Loading...</p>
    <section v-else-if="!questions.length" class="empty-state">
      <h2>No questions</h2>
      <p>Create a question from a topic, note, or this bank.</p>
    </section>
    <section v-else class="question-table-wrap">
      <table class="question-table">
        <caption class="sr-only">Question bank results</caption>
        <thead>
          <tr>
            <th scope="col"><span class="sr-only">Select</span></th>
            <th scope="col">Question</th>
            <th scope="col">Topic</th>
            <th scope="col">Type</th>
            <th scope="col">Status</th>
            <th scope="col">Difficulty</th>
            <th scope="col"><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="question in questions" :key="question.id">
            <td><input type="checkbox" :aria-label="`Select ${prompt(question)}`" :checked="selectedIds.has(question.id)" @change="toggleSelected(question.id)" /></td>
            <td>
              <MarkdownViewer class="question-title-preview markdown-compact" :value="prompt(question)" />
              <small v-if="question.referenceNoteTitle">{{ question.referenceNoteTitle }}</small>
            </td>
            <td>{{ question.topicTitle }}</td>
            <td>{{ question.questionType.replace('_', ' ') }}</td>
            <td>{{ question.reviewStatus }}</td>
            <td><span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ question.difficulty }}</span></td>
            <td class="table-actions">
              <button class="secondary" @click="openEdit(question)">Edit</button>
              <button class="secondary" @click="toggleArchive(question)">{{ question.reviewStatus === 'ARCHIVED' ? 'Restore' : 'Archive' }}</button>
              <button class="danger" @click="pendingDelete = question">Delete</button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <QuestionFormModal
      :open="modalOpen"
      :initial-value="editingQuestion"
      :topics="topics"
      :notes="notes"
      :require-topic-select="true"
      :busy="saving"
      @cancel="modalOpen = false"
      @submit="saveQuestion"
    />
    <QuestionImportModal
      :open="importModalOpen"
      :topic-id="filters.topicId || null"
      :note-id="filters.referenceNoteId || null"
      :reference-note-id="filters.referenceNoteId || null"
      @close="importModalOpen = false"
      @imported="afterImport"
    />
    <ConfirmDialog
      :open="!!pendingDelete"
      title="Delete"
      message="Delete this question?"
      confirm-label="Delete"
      cancel-label="Cancel"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </main>
</template>
