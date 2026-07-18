<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { answerTestItem, getTest, startTest, submitTest } from '../services/testService';

const route = useRoute();
const router = useRouter();
const { t, formatNumber } = useI18n();
const test = ref(null);
const loading = ref(true);
const error = ref('');
const selectedAnswers = ref({});
const userAnswers = ref({});
const selfRatings = ref({});
const revealed = ref(new Set());

const essayRatings = [
  { value: 'AGAIN', labelKey: 'rating.missedMost' },
  { value: 'HARD', labelKey: 'rating.gotSome' },
  { value: 'GOOD', labelKey: 'rating.gotMost' },
  { value: 'EASY', labelKey: 'rating.coveredAll' },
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
      if (item.selectedAnswers?.length) selectedAnswers.value[item.id] = [...item.selectedAnswers];
      else if (item.selectedAnswer) selectedAnswers.value[item.id] = [item.selectedAnswer];
      if (item.userAnswer) userAnswers.value[item.id] = item.userAnswer;
      if (item.selfRating) selfRatings.value[item.id] = item.selfRating;
    }
  } catch (e) {
    error.value = errorMessage(e, t('test.cannotLoad'));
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

function updateEssayAnswer(itemId, value) {
  userAnswers.value = { ...userAnswers.value, [itemId]: value };
}

function canSave(item) {
  const type = item.question.questionType;
  if (type === 'MULTIPLE_CHOICE') return Boolean(selectedAnswers.value[item.id]?.length);
  if (type === 'FLASHCARD') return Boolean(selfRatings.value[item.id]) && revealed.value.has(item.id);
  return Boolean(selfRatings.value[item.id]);
}

function isSelected(item, option) {
  return (selectedAnswers.value[item.id] || []).includes(option);
}

function chooseOption(item, option) {
  if (item.question.choiceMode === 'MULTIPLE') {
    const current = new Set(selectedAnswers.value[item.id] || []);
    if (current.has(option)) current.delete(option);
    else current.add(option);
    selectedAnswers.value = { ...selectedAnswers.value, [item.id]: [...current] };
  } else {
    selectedAnswers.value = { ...selectedAnswers.value, [item.id]: [option] };
  }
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
    if (item.question.questionType === 'MULTIPLE_CHOICE') {
      const answers = selectedAnswers.value[item.id] || [];
      payload.selectedAnswer = answers[0] || null;
      payload.selectedAnswers = answers;
    }
    if (item.question.questionType === 'ESSAY') payload.userAnswer = (userAnswers.value[item.id] ?? '') || null;
    if (item.question.questionType !== 'MULTIPLE_CHOICE') payload.selfRating = selfRatings.value[item.id];
    const response = await answerTestItem(test.value.id, item.id, payload);
    const index = test.value.items.findIndex((current) => current.id === item.id);
    test.value.items[index] = response.data;
  } catch (e) {
    error.value = errorMessage(e, t('test.cannotSaveAnswer'));
  }
}

async function finish() {
  error.value = '';
  try {
    await submitTest(test.value.id);
    router.push({ name: 'test-result', params: { id: test.value.id } });
  } catch (e) {
    error.value = errorMessage(e, t('test.cannotSubmit'));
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
          <p>{{ test.topicTitle }} / {{ t(`enum.testMode.${test.testMode}`) }} / {{ t('test.progress', { answered: formatNumber(answeredCount), total: formatNumber(test.totalQuestions) }) }}</p>
        </div>
        <button :disabled="answeredCount === 0" @click="finish">{{ t('test.submit') }}</button>
      </header>

      <section class="question-list">
        <article v-for="item in activeItems" :key="item.id" class="question-card">
          <div class="question-card-header">
            <div>
              <MarkdownViewer class="question-title-preview" :value="prompt(item.question)" />
              <p>{{ t(`enum.questionType.${item.question.questionType}`) }} / {{ t(`enum.difficulty.${item.question.difficulty}`) }}</p>
            </div>
            <span v-if="item.reviewedAt" class="status-badge status-done">{{ t('test.answered') }}</span>
          </div>

          <p v-if="test.allowHint && item.question.hint" class="question-hint">{{ item.question.hint }}</p>

          <template v-if="item.question.questionType === 'MULTIPLE_CHOICE'">
            <p class="question-hint">{{ item.question.choiceMode === 'MULTIPLE' ? t('questions.instructions.selectAll') : t('questions.instructions.selectOne') }}</p>
            <div class="choice-list">
              <label v-for="option in item.question.options" :key="option" :class="{ selected: isSelected(item, option) }">
                <input
                  :checked="isSelected(item, option)"
                  :type="item.question.choiceMode === 'MULTIPLE' ? 'checkbox' : 'radio'"
                  :name="`test-${item.id}`"
                  :value="option"
                  @change="chooseOption(item, option)"
                />
                <span>{{ option }}</span>
              </label>
            </div>
            <div v-if="canShowAnswers && item.reviewedAt" class="question-answer">
              <p :class="item.isCorrect ? 'correct-text' : 'wrong-text'">{{ item.isCorrect ? t('question.correct') : t('question.incorrect') }}</p>
              <MarkdownViewer v-if="item.question.explanation" :value="item.question.explanation" />
            </div>
          </template>

          <template v-else-if="item.question.questionType === 'ESSAY'">
            <textarea :value="userAnswers[item.id] || ''" rows="5" :placeholder="t('test.writeAnswer')" @input="updateEssayAnswer(item.id, $event.target.value)"></textarea>
            <div class="review-actions">
              <label v-for="rating in essayRatings" :key="rating.value" class="check-row">
                <input v-model="selfRatings[item.id]" type="radio" :name="`rating-${item.id}`" :value="rating.value" />
                {{ t(rating.labelKey) }}
              </label>
            </div>
            <section v-if="canShowAnswers && item.reviewedAt && hasAnswerGuide(item.question)" class="answer-guide question-answer">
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
          </template>

          <template v-else>
            <button class="secondary" @click="toggleAnswer(item.id)">{{ revealed.has(item.id) ? t('review.hideAnswer') : t('review.showAnswer') }}</button>
            <MarkdownViewer v-if="revealed.has(item.id) || (canShowAnswers && item.reviewedAt)" class="question-answer" :value="item.question.backText || item.question.answer" />
            <div class="review-actions">
              <label v-for="rating in ['AGAIN', 'HARD', 'GOOD', 'EASY']" :key="rating" class="check-row">
                <input v-model="selfRatings[item.id]" type="radio" :name="`rating-${item.id}`" :value="rating" />
                {{ t(`rating.${rating.toLowerCase()}`) }}
              </label>
            </div>
          </template>

          <div class="review-actions">
            <button class="secondary" :disabled="!canSave(item)" @click="saveAnswer(item)">{{ item.reviewedAt ? t('test.updateAnswer') : t('test.saveAnswer') }}</button>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>
