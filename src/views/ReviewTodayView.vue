<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from '../i18n';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { reviewQuestion, reviewTodayQuestions } from '../services/questionService';

const { t } = useI18n();
const questions = ref([]);
const revealed = ref(new Set());
const loading = ref(true);
const error = ref('');
const savingId = ref(null);

const hardFirstQuestions = computed(() => {
  const weight = { HARD: 0, MEDIUM: 1, EASY: 2 };
  return [...questions.value].sort((a, b) => {
    const byDifficulty = weight[a.difficulty] - weight[b.difficulty];
    if (byDifficulty !== 0) return byDifficulty;
    return new Date(a.nextReviewDate) - new Date(b.nextReviewDate);
  });
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    questions.value = (await reviewTodayQuestions()).data;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load review questions.';
  } finally {
    loading.value = false;
  }
}

function toggleAnswer(id) {
  const next = new Set(revealed.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  revealed.value = next;
}

async function submitReview(question, rating) {
  savingId.value = question.id;
  error.value = '';
  try {
    await reviewQuestion(question.id, rating);
    questions.value = questions.value.filter((item) => item.id !== question.id);
    const next = new Set(revealed.value);
    next.delete(question.id);
    revealed.value = next;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot review question.';
  } finally {
    savingId.value = null;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('review.title') }}</h1>
        <p>{{ t('review.subtitle', { count: hardFirstQuestions.length }) }}</p>
      </div>
      <button class="secondary" @click="load">{{ t('common.refresh') }}</button>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <section v-else-if="!hardFirstQuestions.length" class="empty-state">
      <h2>{{ t('review.noDue') }}</h2>
      <p>{{ t('review.emptyDescription') }}</p>
    </section>

    <section v-else class="question-list">
      <article v-for="question in hardFirstQuestions" :key="question.id" class="question-card">
        <div class="question-card-header">
          <div>
            <RouterLink :to="{ name: 'note-detail', params: { id: question.noteId } }">{{ question.noteTitle }}</RouterLink>
            <MarkdownViewer class="question-title-preview" :value="question.questionText" />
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
          <button class="danger" :disabled="savingId === question.id" @click="submitReview(question, 'AGAIN')">Again</button>
          <button class="secondary" :disabled="savingId === question.id" @click="submitReview(question, 'HARD')">Hard</button>
          <button :disabled="savingId === question.id" @click="submitReview(question, 'GOOD')">Good</button>
          <button class="success" :disabled="savingId === question.id" @click="submitReview(question, 'EASY')">Easy</button>
        </div>
      </article>
    </section>
  </main>
</template>
