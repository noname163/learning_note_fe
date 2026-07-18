<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import { createLearnSession, getLearnSessionSummary } from '../services/questionService';

const route = useRoute();
const { t, formatNumber, formatPercent, formatUnit } = useI18n();
const summary = ref(null);
const error = ref('');
const loading = ref(true);

const minutes = computed(() => Math.max(0, Math.round((summary.value?.timeSpentSeconds || 0) / 60)));

async function load() {
  loading.value = true;
  try {
    summary.value = (await getLearnSessionSummary(route.params.sessionId)).data;
  } catch (e) {
    error.value = errorMessage(e, t('learnSummary.cannotLoad'));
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
        <h1>{{ t('learnSummary.title') }}</h1>
        <p v-if="summary">{{ t('learnSummary.questionsMinutes', { questions: formatNumber(summary.totalQuestions), minutes: formatUnit(minutes, 'minute') }) }}</p>
      </div>
      <RouterLink class="button-link" :to="{ name: 'learn' }">{{ t('learnSummary.backToLearn') }}</RouterLink>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <section v-else-if="summary" class="summary-layout">
      <div class="summary-grid">
        <article class="panel"><strong>{{ summary.answeredQuestions }}</strong><span>{{ t('learnSummary.answered') }}</span></article>
        <article class="panel"><strong>{{ summary.skippedQuestions }}</strong><span>{{ t('learnSummary.skipped') }}</span></article>
        <article class="panel"><strong>{{ summary.correctQuestions }}</strong><span>{{ t('learnSummary.correctQuestions') }}</span></article>
        <article class="panel"><strong>{{ summary.wrongQuestions }}</strong><span>{{ t('learnSummary.wrongQuestions') }}</span></article>
        <article class="panel"><strong>{{ formatPercent(summary.accuracy) }}</strong><span>{{ t('dashboard.accuracy') }}</span></article>
      </div>

      <article class="panel">
        <h2>{{ t('learnSummary.reviewRatings') }}</h2>
        <div class="rating-row">
          <span>{{ t('rating.again') }} {{ formatNumber(summary.reviewCounts.AGAIN || 0) }}</span>
          <span>{{ t('rating.hard') }} {{ formatNumber(summary.reviewCounts.HARD || 0) }}</span>
          <span>{{ t('rating.good') }} {{ formatNumber(summary.reviewCounts.GOOD || 0) }}</span>
          <span>{{ t('rating.easy') }} {{ formatNumber(summary.reviewCounts.EASY || 0) }}</span>
        </div>
      </article>

      <article class="panel" v-if="summary.weakTopics.length">
        <h2>{{ t('learnSummary.weakTopics') }}</h2>
        <p>{{ summary.weakTopics.join(', ') }}</p>
      </article>

      <article class="panel">
        <div class="question-card-header">
          <h2>{{ t('learnSummary.questionsNeedReview') }}</h2>
          <div class="review-actions">
            <button class="secondary" :disabled="!summary.questionsNeedReview.length" @click="practiceWrong">{{ t('learnSummary.reviewWrongQuestions') }}</button>
            <button :disabled="!summary.questionsNeedReview.length" @click="practiceSameTopic">{{ t('learnSummary.practiceSameTopic') }}</button>
          </div>
        </div>
        <div class="question-list compact">
          <article v-for="question in summary.questionsNeedReview" :key="question.id" class="question-card">
            <MarkdownViewer class="question-title-preview" :value="question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText" />
            <p>{{ question.topicTitle }} / {{ t(`enum.questionType.${question.questionType}`) }}</p>
          </article>
        </div>
      </article>
    </section>
  </main>
</template>

