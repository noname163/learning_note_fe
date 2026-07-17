<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { answerTestItem, getTest, startTest, submitTest } from '../services/testService';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const test = ref(null);
const loading = ref(true);
const error = ref('');
const selectedAnswers = ref({});
const userAnswers = ref({});
const selfRatings = ref({});
const revealed = ref(new Set());

const essayRatings = [
  { value: 'AGAIN', label: 'I missed most key points' },
  { value: 'HARD', label: 'I got some key points' },
  { value: 'GOOD', label: 'I got most key points' },
  { value: 'EASY', label: 'I covered all key points' },
];

const activeItems = computed(() => test.value?.items || []);
const answeredCount = computed(() => activeItems.value.filter((item) => item.reviewedAt).length);
const canShowAnswers = computed(() => test.value?.testMode === 'PRACTICE_TEST' || test.value?.status === 'SUBMITTED');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    test.value = (await getTest(route.params.id)).data;
    if (test.value.status === 'CREATED') test.value = (await startTest(test.value.id)).data;
    for (const item of test.value.items) {
      if (item.selectedAnswer) selectedAnswers.value[item.id] = item.selectedAnswer;
      if (item.userAnswer) userAnswers.value[item.id] = item.userAnswer;
      if (item.selfRating) selfRatings.value[item.id] = item.selfRating;
    }
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load test.');
  } finally {
    loading.value = false;
  }
}

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function toggleAnswer(itemId) {
  const next = new Set(revealed.value);
  if (next.has(itemId)) next.delete(itemId);
  else next.add(itemId);
  revealed.value = next;
}

function canSave(item) {
  const type = item.question.questionType;
  if (type === 'MULTIPLE_CHOICE') return Boolean(selectedAnswers.value[item.id]);
  if (type === 'FLASHCARD') return Boolean(selfRatings.value[item.id]) && revealed.value.has(item.id);
  return Boolean(selfRatings.value[item.id]);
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

async function saveAnswer(item) {
  error.value = '';
  try {
    const payload = {};
    if (item.question.questionType === 'MULTIPLE_CHOICE') payload.selectedAnswer = selectedAnswers.value[item.id];
    if (item.question.questionType === 'ESSAY') payload.userAnswer = userAnswers.value[item.id] || null;
    if (item.question.questionType !== 'MULTIPLE_CHOICE') payload.selfRating = selfRatings.value[item.id];
    const response = await answerTestItem(test.value.id, item.id, payload);
    const index = test.value.items.findIndex((current) => current.id === item.id);
    test.value.items[index] = response.data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot save answer.');
  }
}

async function finish() {
  error.value = '';
  try {
    await submitTest(test.value.id);
    router.push({ name: 'test-result', params: { id: test.value.id } });
  } catch (e) {
    error.value = errorMessage(e, 'Cannot submit test.');
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>
    <template v-else-if="test">
      <header class="page-header">
        <div>
          <h1>{{ test.title }}</h1>
          <p>{{ test.topicTitle }} / {{ test.testMode.replace('_', ' ') }} / {{ answeredCount }} of {{ test.totalQuestions }} answered</p>
        </div>
        <button :disabled="answeredCount === 0" @click="finish">Submit test</button>
      </header>

      <section class="question-list">
        <article v-for="item in activeItems" :key="item.id" class="question-card">
          <div class="question-card-header">
            <div>
              <MarkdownViewer class="question-title-preview" :value="prompt(item.question)" />
              <p>{{ item.question.questionType.replace('_', ' ') }} / {{ item.question.difficulty }}</p>
            </div>
            <span v-if="item.reviewedAt" class="status-badge status-done">Answered</span>
          </div>

          <p v-if="test.allowHint && item.question.hint" class="question-hint">{{ item.question.hint }}</p>

          <template v-if="item.question.questionType === 'MULTIPLE_CHOICE'">
            <div class="choice-list">
              <label v-for="option in item.question.options" :key="option" :class="{ selected: selectedAnswers[item.id] === option }">
                <input v-model="selectedAnswers[item.id]" type="radio" :name="`test-${item.id}`" :value="option" />
                <span>{{ option }}</span>
              </label>
            </div>
            <div v-if="canShowAnswers && item.reviewedAt" class="question-answer">
              <p :class="item.isCorrect ? 'correct-text' : 'wrong-text'">{{ item.isCorrect ? 'Correct' : 'Incorrect' }}</p>
              <MarkdownViewer v-if="item.question.explanation" :value="item.question.explanation" />
            </div>
          </template>

          <template v-else-if="item.question.questionType === 'ESSAY'">
            <textarea v-model="userAnswers[item.id]" rows="5" placeholder="Write your answer."></textarea>
            <div class="review-actions">
              <label v-for="rating in essayRatings" :key="rating.value" class="check-row">
                <input v-model="selfRatings[item.id]" type="radio" :name="`rating-${item.id}`" :value="rating.value" />
                {{ rating.label }}
              </label>
            </div>
            <section v-if="canShowAnswers && item.reviewedAt && hasAnswerGuide(item.question)" class="answer-guide question-answer">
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
          </template>

          <template v-else>
            <button class="secondary" @click="toggleAnswer(item.id)">{{ revealed.has(item.id) ? 'Hide answer' : 'Show answer' }}</button>
            <MarkdownViewer v-if="revealed.has(item.id) || (canShowAnswers && item.reviewedAt)" class="question-answer" :value="item.question.backText || item.question.answer" />
            <div class="review-actions">
              <label v-for="rating in ['AGAIN', 'HARD', 'GOOD', 'EASY']" :key="rating" class="check-row">
                <input v-model="selfRatings[item.id]" type="radio" :name="`rating-${item.id}`" :value="rating" />
                {{ rating }}
              </label>
            </div>
          </template>

          <div class="review-actions">
            <button class="secondary" :disabled="!canSave(item)" @click="saveAnswer(item)">{{ item.reviewedAt ? 'Update answer' : 'Save answer' }}</button>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>
