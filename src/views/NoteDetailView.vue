<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownField from '../components/MarkdownField.vue';
import { useI18n } from '../i18n';
import { deleteNote, getNote } from '../services/noteService';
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
const revealed = ref(new Set());
const savingQuestionId = ref(null);
const questionForm = ref({
  questionText: '',
  answer: '',
  hint: '',
  difficulty: 'MEDIUM',
});

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

const html = computed(() => {
  if (!note.value?.content) return '';
  return escapeHtml(note.value.content).split(/\n{2,}/).map((block) => {
    if (block.startsWith('### ')) return `<h3>${block.slice(4)}</h3>`;
    if (block.startsWith('## ')) return `<h2>${block.slice(3)}</h2>`;
    if (block.startsWith('# ')) return `<h1>${block.slice(2)}</h1>`;
    return `<p>${block.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>')}</p>`;
  }).join('');
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    note.value = (await getNote(route.params.id)).data;
    await loadQuestions();
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load note.';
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
    questionError.value = e.response?.data?.message || 'Cannot load questions.';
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
  if (!confirm(t('notes.deleteQuestionConfirm'))) return;
  await deleteQuestion(question.id);
  questions.value = questions.value.filter((item) => item.id !== question.id);
}

async function remove() {
  if (!confirm(t('notes.deleteConfirm', { title: note.value.title }))) return;
  await deleteNote(note.value.id);
  router.replace({ name: 'notes' });
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'notes' }">{{ t('notes.back') }}</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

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
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">{{ t('common.edit') }}</button>
          <button class="danger" @click="remove">{{ t('common.delete') }}</button>
        </div>
      </header>

      <section v-if="note.summary || note.sourceUrl" class="panel detail-grid">
        <div v-if="note.summary">
          <span class="field-label">{{ t('notes.summary') }}</span>
          <p>{{ note.summary }}</p>
        </div>
        <div v-if="note.sourceUrl">
          <span class="field-label">{{ t('notes.source') }}</span>
          <p><a :href="note.sourceUrl" target="_blank" rel="noreferrer">{{ note.sourceUrl }}</a></p>
        </div>
      </section>

      <article class="panel markdown-preview note-detail-body" v-html="html"></article>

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
            <MarkdownField v-model="questionForm.questionText" height="150px" />
          </label>
          <label class="wide">
            {{ t('notes.answer') }}
            <MarkdownField v-model="questionForm.answer" height="180px" />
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
                <h3>{{ question.questionText }}</h3>
                <p>{{ t('notes.nextReview') }} {{ new Date(`${question.nextReviewDate}T00:00:00`).toLocaleDateString() }} / {{ t('notes.reviewedTimes', { count: question.reviewCount }) }}</p>
              </div>
              <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ question.difficulty }}</span>
            </div>
            <p v-if="question.hint" class="question-hint"><span class="field-label">{{ t('notes.hint') }}</span>{{ question.hint }}</p>
            <button class="secondary" @click="toggleAnswer(question.id)">
              {{ revealed.has(question.id) ? t('review.hideAnswer') : t('review.showAnswer') }}
            </button>
            <p v-if="revealed.has(question.id)" class="question-answer">{{ question.answer }}</p>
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
  </main>
</template>
