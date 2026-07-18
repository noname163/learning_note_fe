<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import EmptyState from '../components/EmptyState.vue';
import { createTest, getTestResult } from '../services/testService';

const route = useRoute();
const router = useRouter();
const { t, formatNumber, formatPercent } = useI18n();
const result = ref(null);
const loading = ref(true);
const error = ref('');

const test = computed(() => result.value?.test);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    result.value = (await getTestResult(route.params.id)).data;
  } catch (e) {
    error.value = errorMessage(e, t('test.cannotLoadResult'));
  } finally {
    loading.value = false;
  }
}

async function retake() {
  const response = await createTest({
    topicId: test.value.topicId,
    title: t('test.retakeTitle', { title: test.value.title }),
    testMode: test.value.testMode,
    numberOfQuestions: test.value.totalQuestions,
    timeLimitMinutes: test.value.timeLimitMinutes,
    randomOrder: true,
    allowHint: test.value.allowHint,
  });
  router.push({ name: 'test-taking', params: { id: response.data.id } });
}

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function hasAnswerGuide(question) {
  return Boolean(
    question.sampleAnswer
      || question.answer
      || question.keyPoints?.length
      || question.commonMistakes?.length
      || question.interviewTips?.length
  );
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">{{ t('common.loading') }}</p>
    <template v-else-if="result">
      <header class="page-header">
        <div>
          <h1>{{ test.title }}</h1>
          <p>{{ t('test.resultSummary', { topic: test.topicTitle, score: formatPercent(result.finalScore), level: result.level }) }}</p>
        </div>
        <div class="review-actions">
          <RouterLink class="button-link" :to="{ name: 'learn', query: { tab: 'TEST' } }">{{ t('test.practiceSameTopic') }}</RouterLink>
          <button class="secondary" @click="retake">{{ t('test.retake') }}</button>
        </div>
      </header>

      <section class="stats dashboard-stats">
        <article><b>{{ formatPercent(result.finalScore) }}</b><span>{{ t('test.finalScore') }}</span></article>
        <article><b>{{ result.level }}</b><span>{{ t('test.level') }}</span></article>
        <article><b>{{ result.totalQuestions }}</b><span>{{ t('test.totalQuestions') }}</span></article>
        <article><b>{{ result.correctCount }}</b><span>{{ t('test.correct') }}</span></article>
        <article><b>{{ result.wrongCount }}</b><span>{{ t('test.weakOrWrong') }}</span></article>
      </section>

      <section class="dashboard-grid">
        <article class="panel">
          <h2>{{ t('test.byQuestionType') }}</h2>
          <div class="bar-chart">
            <div v-for="(score, type) in result.byQuestionType" :key="type" class="bar-row">
              <span>{{ t(`enum.questionType.${type}`) }}</span>
              <div class="bar-track"><i :style="{ width: `${score}%` }"></i></div>
              <b>{{ formatPercent(score) }}</b>
            </div>
          </div>
        </article>
        <article class="panel">
          <h2>{{ t('test.byDifficulty') }}</h2>
          <div class="bar-chart">
            <div v-for="(score, difficulty) in result.byDifficulty" :key="difficulty" class="bar-row">
              <span>{{ t(`enum.difficulty.${difficulty}`) }}</span>
              <div class="bar-track"><i :style="{ width: `${score}%` }"></i></div>
              <b>{{ formatPercent(score) }}</b>
            </div>
          </div>
        </article>
        <article class="panel">
          <h2>{{ t('test.strongAt') }}</h2>
          <EmptyState v-if="!result.strengths.length" class="compact" :title="t('test.notEnoughSignal')" :description="t('test.strongAreasDescription')" />
          <ul v-else>
            <li v-for="item in result.strengths" :key="item">{{ item.replace('_', ' ') }}</li>
          </ul>
        </article>
        <article class="panel">
          <h2>{{ t('test.needReview') }}</h2>
          <ul>
            <li v-for="item in result.suggestedReviewTopics" :key="item">{{ item }}</li>
          </ul>
        </article>
      </section>

      <section class="question-list test-result-list">
        <article v-for="item in test.items" :key="item.id" class="question-card">
          <div class="question-card-header">
            <div>
              <MarkdownViewer class="question-title-preview" :value="prompt(item.question)" />
              <p>{{ t(`enum.questionType.${item.question.questionType}`) }} / {{ t(`enum.difficulty.${item.question.difficulty}`) }} / {{ t(item.score === 1 ? 'common.pointCount' : 'common.pointsCount', { count: formatNumber(item.score ?? 0) }) }}</p>
            </div>
            <span v-if="item.isCorrect === true" class="status-badge status-done">{{ t('question.correct') }}</span>
            <span v-else-if="item.isCorrect === false" class="status-badge status-cancelled">{{ t('question.wrong') }}</span>
            <span v-else class="status-badge status-reviewing">{{ item.selfRating || t('question.rated') }}</span>
          </div>
          <p v-if="item.selectedAnswer"><b>{{ t('common.yourAnswer') }}</b> {{ item.selectedAnswer }}</p>
          <p v-if="item.userAnswer"><b>{{ t('common.yourAnswer') }}</b> {{ item.userAnswer }}</p>
          <section v-if="item.question.questionType === 'ESSAY' && hasAnswerGuide(item.question)" class="answer-guide question-answer">
            <div v-if="item.question.sampleAnswer || item.question.answer">
              <h3>{{ t('question.sampleAnswer') }}</h3>
              <MarkdownViewer :value="item.question.sampleAnswer || item.question.answer" />
            </div>
            <div v-if="item.question.keyPoints?.length">
              <h3>{{ t('question.keyPoints') }}</h3>
              <ul>
                <li v-for="point in item.question.keyPoints" :key="point">{{ point }}</li>
              </ul>
            </div>
            <div v-if="item.question.commonMistakes?.length">
              <h3>{{ t('question.commonMistakes') }}</h3>
              <ul>
                <li v-for="mistake in item.question.commonMistakes" :key="mistake">{{ mistake }}</li>
              </ul>
            </div>
            <div v-if="item.question.interviewTips?.length">
              <h3>{{ t('question.interviewTips') }}</h3>
              <ul>
                <li v-for="tip in item.question.interviewTips" :key="tip">{{ tip }}</li>
              </ul>
            </div>
          </section>
          <MarkdownViewer v-else-if="item.question.sampleAnswer" class="question-answer" :value="item.question.sampleAnswer" />
          <MarkdownViewer v-else-if="item.question.backText" class="question-answer" :value="item.question.backText" />
          <MarkdownViewer v-if="item.question.explanation" class="question-hint" :value="item.question.explanation" />
          <RouterLink v-if="item.question.referenceNoteId" class="button-link secondary-link" :to="{ name: 'note-detail', params: { id: item.question.referenceNoteId } }">{{ t('common.goToSourceNote') }}</RouterLink>
        </article>
      </section>
    </template>
  </main>
</template>
