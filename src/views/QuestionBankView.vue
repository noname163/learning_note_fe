<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import QuestionImportModal from '../components/QuestionImportModal.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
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
const { t } = useI18n();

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
    error.value = errorMessage(e, t('question.cannotLoad'));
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
    error.value = errorMessage(e, t('question.cannotSave'));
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
    error.value = errorMessage(e, t('question.cannotUpdateArchiveStatus'));
  }
}

async function confirmDelete() {
  try {
    await deleteQuestion(pendingDelete.value.id);
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('question.cannotDelete'));
  }
}

async function startSelectedReview() {
  if (!selectedIds.value.size) return;
  try {
    const created = (await createLearnSession({ mode: 'SELECTED_QUESTIONS', questionIds: [...selectedIds.value], applySpacedRepetition: true })).data;
    selectedIds.value = new Set();
    await router.push({ name: 'learn-session', params: { sessionId: created.id } });
  } catch (e) {
    error.value = errorMessage(e, t('question.cannotStartSelectedReview'));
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
        <h1>{{ t('question.questionBank') }}</h1>
        <p>{{ t('question.searchCreateEditArchive') }}</p>
      </div>
      <div class="topic-actions">
        <button class="secondary" :disabled="!selectedIds.size" @click="startSelectedReview">{{ t('question.startPracticeFromSelected') }}</button>
        <button class="secondary" @click="openImport">{{ t('question.importQuestions') }}</button>
        <button @click="openCreate">{{ t('common.createQuestion') }}</button>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <form class="filters question-bank-filters" @submit.prevent="load">
      <input v-model="filters.keyword" :placeholder="t('question.searchQuestions')" />
      <select v-model="filters.topicId">
        <option value="">{{ t('notes.allTopics') }}</option>
        <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
      </select>
      <select v-model="filters.referenceNoteId">
        <option value="">{{ t('question.allNotes') }}</option>
        <option v-for="note in notes" :key="note.id" :value="note.id">{{ note.title }}</option>
      </select>
      <select v-model="filters.questionType">
        <option value="">{{ t('question.allTypes') }}</option>
        <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ t(`enum.questionType.${type}`) }}</option>
      </select>
      <select v-model="filters.difficulty">
        <option value="">{{ t('question.allDifficulty') }}</option>
        <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
      </select>
      <select v-model="filters.reviewStatus">
        <option value="">{{ t('question.allStatus') }}</option>
        <option value="ACTIVE">{{ t('enum.reviewStatus.ACTIVE') }}</option>
        <option value="ARCHIVED">{{ t('enum.reviewStatus.ARCHIVED') }}</option>
        <option value="SUSPENDED">{{ t('enum.reviewStatus.SUSPENDED') }}</option>
      </select>
      <button>{{ t('common.apply') }}</button>
    </form>

    <p v-if="loading">{{ t('common.loading') }}</p>
    <section v-else-if="!questions.length" class="empty-state">
      <h2>{{ t('question.noQuestions') }}</h2>
      <p>{{ t('question.noQuestionsDescription') }}</p>
    </section>
    <section v-else class="question-table-wrap" tabindex="0">
      <table class="question-table">
        <caption class="sr-only">{{ t('question.bankResults') }}</caption>
        <thead>
          <tr>
            <th scope="col"><span class="sr-only">{{ t('common.select') }}</span></th>
            <th scope="col">{{ t('notes.question') }}</th>
            <th scope="col">{{ t('notes.topic') }}</th>
            <th scope="col">{{ t('question.type') }}</th>
            <th scope="col">{{ t('question.status') }}</th>
            <th scope="col">{{ t('question.difficulty') }}</th>
            <th scope="col"><span class="sr-only">{{ t('common.actions') }}</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="question in questions" :key="question.id">
            <td><input type="checkbox" :aria-label="`${t('common.select')} ${prompt(question)}`" :checked="selectedIds.has(question.id)" @change="toggleSelected(question.id)" /></td>
            <td>
              <MarkdownViewer class="question-title-preview markdown-compact" :value="prompt(question)" />
              <small v-if="question.referenceNoteTitle">{{ question.referenceNoteTitle }}</small>
            </td>
            <td>{{ question.topicTitle }}</td>
            <td>{{ t(`enum.questionType.${question.questionType}`) }}</td>
            <td>{{ t(`enum.reviewStatus.${question.reviewStatus}`) }}</td>
            <td><span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${question.difficulty}`) }}</span></td>
            <td class="table-actions">
              <button class="secondary" @click="openEdit(question)">{{ t('common.edit') }}</button>
              <button class="secondary" @click="toggleArchive(question)">{{ question.reviewStatus === 'ARCHIVED' ? t('common.restore') : t('common.archive') }}</button>
              <button class="danger" @click="pendingDelete = question">{{ t('common.delete') }}</button>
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
      :title="t('common.delete')"
      :message="t('question.deleteQuestion')"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      @cancel="pendingDelete = null"
      @confirm="confirmDelete"
    />
  </main>
</template>
