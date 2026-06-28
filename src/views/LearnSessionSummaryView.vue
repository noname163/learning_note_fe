<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { errorMessage } from '../api';
import { createLearnSession, getLearnSessionSummary } from '../services/questionService';

const route = useRoute();
const summary = ref(null);
const error = ref('');
const loading = ref(true);

const minutes = computed(() => Math.max(0, Math.round((summary.value?.timeSpentSeconds || 0) / 60)));

async function load() {
  loading.value = true;
  try {
    summary.value = (await getLearnSessionSummary(route.params.sessionId)).data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load summary.');
  } finally {
    loading.value = false;
  }
}

async function practiceWrong() {
  const ids = summary.value.questionsNeedReview.map((question) => question.id);
  if (!ids.length) return;
  const response = await createLearnSession({ mode: 'SELECTED_QUESTIONS', questionIds: ids, applySpacedRepetition: true });
  window.location.href = `/learn/session/${response.data.id}`;
}

async function practiceSameTopic() {
  const topicId = summary.value.questionsNeedReview[0]?.topicId;
  if (!topicId) return;
  const response = await createLearnSession({ mode: 'PRACTICE', topicId, numberOfQuestions: 10, order: 'RANDOM', applySpacedRepetition: false });
  window.location.href = `/learn/session/${response.data.id}`;
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>Session summary</h1>
        <p v-if="summary">{{ summary.totalQuestions }} questions · {{ minutes }} min</p>
      </div>
      <RouterLink class="button-link" :to="{ name: 'learn' }">Back to Learn</RouterLink>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <section v-else-if="summary" class="summary-layout">
      <div class="summary-grid">
        <article class="panel"><strong>{{ summary.answeredQuestions }}</strong><span>Answered</span></article>
        <article class="panel"><strong>{{ summary.skippedQuestions }}</strong><span>Skipped</span></article>
        <article class="panel"><strong>{{ summary.correctQuestions }}</strong><span>Correct</span></article>
        <article class="panel"><strong>{{ summary.wrongQuestions }}</strong><span>Wrong</span></article>
        <article class="panel"><strong>{{ summary.accuracy }}%</strong><span>Accuracy</span></article>
      </div>

      <article class="panel">
        <h2>Review ratings</h2>
        <div class="rating-row">
          <span>Again {{ summary.reviewCounts.AGAIN || 0 }}</span>
          <span>Hard {{ summary.reviewCounts.HARD || 0 }}</span>
          <span>Good {{ summary.reviewCounts.GOOD || 0 }}</span>
          <span>Easy {{ summary.reviewCounts.EASY || 0 }}</span>
        </div>
      </article>

      <article class="panel" v-if="summary.weakTopics.length">
        <h2>Weak topics</h2>
        <p>{{ summary.weakTopics.join(', ') }}</p>
      </article>

      <article class="panel">
        <div class="question-card-header">
          <h2>Questions need review</h2>
          <div class="review-actions">
            <button class="secondary" :disabled="!summary.questionsNeedReview.length" @click="practiceWrong">Review wrong questions</button>
            <button :disabled="!summary.questionsNeedReview.length" @click="practiceSameTopic">Practice same topic</button>
          </div>
        </div>
        <div class="question-list compact">
          <article v-for="question in summary.questionsNeedReview" :key="question.id" class="question-card">
            <MarkdownViewer class="question-title-preview" :value="question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText" />
            <p>{{ question.topicTitle }} / {{ question.questionType.replace('_', ' ') }}</p>
          </article>
        </div>
      </article>
    </section>
  </main>
</template>
