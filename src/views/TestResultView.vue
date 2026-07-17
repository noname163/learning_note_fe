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
const { t } = useI18n();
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
    error.value = errorMessage(e, 'Cannot load test result.');
  } finally {
    loading.value = false;
  }
}

async function retake() {
  const response = await createTest({
    topicId: test.value.topicId,
    title: `${test.value.title} Retake`,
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
          <p>Topic: {{ test.topicTitle }} / Score: {{ result.finalScore }}% / Level: {{ result.level }}</p>
        </div>
        <div class="review-actions">
          <RouterLink class="button-link" :to="{ name: 'learn', query: { tab: 'TEST' } }">Practice same topic</RouterLink>
          <button class="secondary" @click="retake">Retake test</button>
        </div>
      </header>

      <section class="stats dashboard-stats">
        <article><b>{{ result.finalScore }}%</b><span>Final score</span></article>
        <article><b>{{ result.level }}</b><span>Level</span></article>
        <article><b>{{ result.totalQuestions }}</b><span>Total questions</span></article>
        <article><b>{{ result.correctCount }}</b><span>Correct</span></article>
        <article><b>{{ result.wrongCount }}</b><span>Weak or wrong</span></article>
      </section>

      <section class="dashboard-grid">
        <article class="panel">
          <h2>By question type</h2>
          <div class="bar-chart">
            <div v-for="(score, type) in result.byQuestionType" :key="type" class="bar-row">
              <span>{{ type.replace('_', ' ') }}</span>
              <div class="bar-track"><i :style="{ width: `${score}%` }"></i></div>
              <b>{{ score }}%</b>
            </div>
          </div>
        </article>
        <article class="panel">
          <h2>By difficulty</h2>
          <div class="bar-chart">
            <div v-for="(score, difficulty) in result.byDifficulty" :key="difficulty" class="bar-row">
              <span>{{ difficulty }}</span>
              <div class="bar-track"><i :style="{ width: `${score}%` }"></i></div>
              <b>{{ score }}%</b>
            </div>
          </div>
        </article>
        <article class="panel">
          <h2>You are strong at</h2>
          <EmptyState v-if="!result.strengths.length" class="compact" title="Not enough signal" description="Strong areas appear after scores reach 80%." />
          <ul v-else>
            <li v-for="item in result.strengths" :key="item">{{ item.replace('_', ' ') }}</li>
          </ul>
        </article>
        <article class="panel">
          <h2>You need to review</h2>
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
              <p>{{ item.question.questionType.replace('_', ' ') }} / {{ item.question.difficulty }} / {{ item.score ?? 0 }} point</p>
            </div>
            <span v-if="item.isCorrect === true" class="status-badge status-done">Correct</span>
            <span v-else-if="item.isCorrect === false" class="status-badge status-cancelled">Wrong</span>
            <span v-else class="status-badge status-reviewing">{{ item.selfRating || 'Rated' }}</span>
          </div>
          <p v-if="item.selectedAnswer"><b>Your answer:</b> {{ item.selectedAnswer }}</p>
          <p v-if="item.userAnswer"><b>Your answer:</b> {{ item.userAnswer }}</p>
          <section v-if="item.question.questionType === 'ESSAY' && hasAnswerGuide(item.question)" class="answer-guide question-answer">
            <div v-if="item.question.sampleAnswer || item.question.answer">
              <h3>Sample Answer</h3>
              <MarkdownViewer :value="item.question.sampleAnswer || item.question.answer" />
            </div>
            <div v-if="item.question.keyPoints?.length">
              <h3>Key Points</h3>
              <ul>
                <li v-for="point in item.question.keyPoints" :key="point">{{ point }}</li>
              </ul>
            </div>
            <div v-if="item.question.commonMistakes?.length">
              <h3>Common Mistakes</h3>
              <ul>
                <li v-for="mistake in item.question.commonMistakes" :key="mistake">{{ mistake }}</li>
              </ul>
            </div>
            <div v-if="item.question.interviewTips?.length">
              <h3>Interview Tips</h3>
              <ul>
                <li v-for="tip in item.question.interviewTips" :key="tip">{{ tip }}</li>
              </ul>
            </div>
          </section>
          <MarkdownViewer v-else-if="item.question.sampleAnswer" class="question-answer" :value="item.question.sampleAnswer" />
          <MarkdownViewer v-else-if="item.question.backText" class="question-answer" :value="item.question.backText" />
          <MarkdownViewer v-if="item.question.explanation" class="question-hint" :value="item.question.explanation" />
          <RouterLink v-if="item.question.referenceNoteId" class="button-link secondary-link" :to="{ name: 'note-detail', params: { id: item.question.referenceNoteId } }">Go to source note</RouterLink>
        </article>
      </section>
    </template>
  </main>
</template>
