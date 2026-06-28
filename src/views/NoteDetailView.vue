<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import { deleteNote, exportNoteMarkdown, getNote } from '../services/noteService';
import { QUESTION_DIFFICULTIES, createQuestion, deleteQuestion, listQuestions, reviewQuestion } from '../services/questionService';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const note = ref(null);
const questions = ref([]);
const loading = ref(true);
const questionsLoading = ref(false);
const error = ref('');
const questionError = ref('');
const exportError = ref('');
const exportingMarkdown = ref(false);
const revealed = ref(new Set());
const savingQuestionId = ref(null);
const pendingDelete = ref(null);
const deleting = ref(false);
const questionForm = ref({
  questionText: '',
  answer: '',
  hint: '',
  difficulty: 'MEDIUM',
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    note.value = (await getNote(route.params.id)).data;
    await loadQuestions();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load note.');
  } finally {
    loading.value = false;
  }
}

async function loadQuestions() {
  questionsLoading.value = true;
  questionError.value = '';
  try {
    questions.value = (await listQuestions({ noteId: route.params.id })).data;
  } catch (e) {
    questionError.value = errorMessage(e, 'Cannot load questions.');
  } finally {
    questionsLoading.value = false;
  }
}

function toggleAnswer(id) {
  const next = new Set(revealed.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  revealed.value = next;
}

async function addQuestion() {
  questionError.value = '';
  if (!questionForm.value.questionText.trim() || !questionForm.value.answer.trim()) {
    questionError.value = 'Question and answer are required.';
    return;
  }
  try {
    const payload = {
      noteId: note.value.id,
      questionText: questionForm.value.questionText,
      answer: questionForm.value.answer,
      hint: questionForm.value.hint,
      difficulty: questionForm.value.difficulty,
    };
    const created = (await createQuestion(payload)).data;
    questions.value = [created, ...questions.value];
    questionForm.value = { questionText: '', answer: '', hint: '', difficulty: 'MEDIUM' };
  } catch (e) {
    questionError.value = e.response?.data?.message || 'Cannot create question.';
  }
}

async function submitReview(question, rating) {
  savingQuestionId.value = question.id;
  questionError.value = '';
  try {
    const updated = (await reviewQuestion(question.id, rating)).data;
    questions.value = questions.value.map((item) => (item.id === updated.id ? updated : item));
  } catch (e) {
    questionError.value = e.response?.data?.message || 'Cannot review question.';
  } finally {
    savingQuestionId.value = null;
  }
}

async function removeQuestion(question) {
  pendingDelete.value = { type: 'question', item: question };
}

async function remove() {
  pendingDelete.value = { type: 'note', item: note.value };
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    if (pendingDelete.value.type === 'question') {
      await deleteQuestion(pendingDelete.value.item.id);
      questions.value = questions.value.filter((item) => item.id !== pendingDelete.value.item.id);
    } else {
      await deleteNote(pendingDelete.value.item.id);
      router.replace({ name: 'notes' });
    }
    pendingDelete.value = null;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot delete item.');
  } finally {
    deleting.value = false;
  }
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

function safeFilename(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note';
}

async function downloadMarkdown() {
  exportingMarkdown.value = true;
  exportError.value = '';
  try {
    const response = await exportNoteMarkdown(note.value.id);
    downloadBlob(response.data, `${safeFilename(note.value.title)}.md`);
  } catch (e) {
    exportError.value = e.response?.data?.message || 'Cannot export Markdown.';
  } finally {
    exportingMarkdown.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'notes' }">{{ t('notes.back') }}</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <SkeletonBlock v-if="loading" :rows="2" />

    <template v-else-if="note">
      <header class="page-header">
        <div>
          <h1>{{ note.title }}</h1>
          <p>{{ note.topicTitle }} / {{ note.difficulty }} / {{ t('notes.updated') }} {{ new Date(note.updatedAt).toLocaleString() }}</p>
          <div v-if="note.tags?.length" class="tag-strip">
            <RouterLink
              v-for="tag in note.tags"
              :key="tag.id"
              class="tag-pill"
              :to="{ name: 'notes', query: { tagId: tag.id } }"
            >
              {{ tag.name }}
            </RouterLink>
          </div>
        </div>
        <div class="topic-actions">
          <button class="secondary" :disabled="exportingMarkdown" @click="downloadMarkdown">{{ t('notes.exportMarkdown') }}</button>
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">{{ t('common.edit') }}</button>
          <button class="danger" @click="remove">{{ t('common.delete') }}</button>
        </div>
      </header>
      <p v-if="exportError" class="error">{{ exportError }}</p>

      <section v-if="note.summary || note.sourceUrl" class="panel detail-grid">
        <div v-if="note.summary">
          <span class="field-label">{{ t('notes.summary') }}</span>
          <MarkdownViewer :value="note.summary" />
        </div>
        <div v-if="note.sourceUrl">
          <span class="field-label">{{ t('notes.source') }}</span>
          <p><a :href="note.sourceUrl" target="_blank" rel="noreferrer">{{ note.sourceUrl }}</a></p>
        </div>
      </section>

      <article class="panel note-detail-body">
        <MarkdownViewer :value="note.content" fallback="No content." />
      </article>

      <section class="panel note-questions">
        <div class="section-header">
          <div>
            <h2>{{ t('notes.questions') }}</h2>
            <p>{{ t('notes.questionsSubtitle') }}</p>
          </div>
          <RouterLink :to="{ name: 'review-today' }">{{ t('notes.reviewToday') }}</RouterLink>
        </div>

        <p v-if="questionError" class="error">{{ questionError }}</p>

        <form class="question-form" @submit.prevent="addQuestion">
          <label class="wide">
            {{ t('notes.question') }}
            <MarkdownEditor v-model="questionForm.questionText" height="150px" />
          </label>
          <label class="wide">
            {{ t('notes.answer') }}
            <MarkdownEditor v-model="questionForm.answer" height="180px" />
          </label>
          <label>
            {{ t('notes.hint') }}
            <input v-model="questionForm.hint" />
          </label>
          <label>
            {{ t('notes.difficulty') }}
            <select v-model="questionForm.difficulty">
              <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
            </select>
          </label>
          <div class="form-actions">
            <button>{{ t('common.createQuestion') }}</button>
          </div>
        </form>

        <p v-if="questionsLoading">{{ t('notes.loadingQuestions') }}</p>
        <section v-else-if="!questions.length" class="empty-state compact">
          <p>{{ t('notes.noQuestions') }}</p>
        </section>
        <section v-else class="question-list compact">
          <article v-for="question in questions" :key="question.id" class="question-card">
            <div class="question-card-header">
              <div>
                <MarkdownViewer class="question-title-preview" :value="question.questionText" />
                <p>{{ t('notes.nextReview') }} {{ new Date(`${question.nextReviewDate}T00:00:00`).toLocaleDateString() }} / {{ t('notes.reviewedTimes', { count: question.reviewCount }) }}</p>
              </div>
              <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ question.difficulty }}</span>
            </div>
            <p v-if="question.hint" class="question-hint"><span class="field-label">{{ t('notes.hint') }}</span>{{ question.hint }}</p>
            <button class="secondary" @click="toggleAnswer(question.id)">
              {{ revealed.has(question.id) ? t('review.hideAnswer') : t('review.showAnswer') }}
            </button>
            <div v-if="revealed.has(question.id)" class="question-answer">
              <MarkdownViewer :value="question.answer" />
            </div>
            <div class="review-actions">
              <button class="danger" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'AGAIN')">Again</button>
              <button class="secondary" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'HARD')">Hard</button>
              <button :disabled="savingQuestionId === question.id" @click="submitReview(question, 'GOOD')">Good</button>
              <button class="success" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'EASY')">Easy</button>
              <button class="danger ghost" @click="removeQuestion(question)">{{ t('common.delete') }}</button>
            </div>
          </article>
        </section>
      </section>
    </template>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete?.type === 'question' ? t('notes.deleteQuestionConfirm') : (pendingDelete ? t('notes.deleteConfirm', { title: pendingDelete.item.title }) : '')"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>
