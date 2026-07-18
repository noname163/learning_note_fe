<script setup>
import { computed, onMounted, ref } from 'vue';
import { useI18n } from '../i18n';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import { archiveQuestion, reviewQuestion, reviewTodayQuestions, updateQuestion } from '../services/questionService';

const { t } = useI18n();
const questions = ref([]);
const revealed = ref(new Set());
const selectedAnswers = ref({});
const submittedAnswers = ref({});
const userAnswers = ref({});
const loading = ref(true);
const error = ref('');
const savingId = ref(null);
const modalOpen = ref(false);
const editingQuestion = ref(null);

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
    error.value = e.response?.data?.message || t('review.cannotLoad');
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
    await reviewQuestion(question.id, rating, reviewPayload(question));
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

function submitMultipleChoice(question) {
  const selected = selectedAnswers.value[question.id];
  if (!selected) {
    error.value = t('validation.selectAnswerFirst');
    return;
  }
  submittedAnswers.value = { ...submittedAnswers.value, [question.id]: selected };
}

function isCorrect(question) {
  return submittedAnswers.value[question.id] === question.correctAnswer;
}

function canRate(question) {
  if (question.questionType === 'MULTIPLE_CHOICE') return Boolean(submittedAnswers.value[question.id]);
  if (question.questionType === 'FLASHCARD') return revealed.value.has(question.id);
  return true;
}

function reviewPayload(question) {
  if (question.questionType === 'MULTIPLE_CHOICE') {
    const selectedAnswer = submittedAnswers.value[question.id];
    return { selectedAnswer, isCorrect: selectedAnswer === question.correctAnswer };
  }
  if (question.questionType === 'ESSAY') {
    return { userAnswer: userAnswers.value[question.id] || null };
  }
  return {};
}

function questionPrompt(question) {
  if (question.questionType === 'FLASHCARD') return question.frontText || question.questionText;
  return question.questionText;
}

function hasAnswerGuide(question) {
  return Boolean(
    question.sampleAnswer
      || question.answer
      || question.keyPoints?.length
      || question.commonMistakes?.length
      || question.relatedTopics?.length
      || question.interviewTips?.length
  );
}

function openEdit(question) {
  editingQuestion.value = question;
  modalOpen.value = true;
}

async function saveQuestion(payload) {
  error.value = '';
  try {
    const updated = (await updateQuestion(editingQuestion.value.id, payload)).data;
    questions.value = questions.value.map((item) => (item.id === updated.id ? updated : item));
    modalOpen.value = false;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot save question.';
  }
}

async function archiveCurrent(question) {
  try {
    await archiveQuestion(question.id);
    questions.value = questions.value.filter((item) => item.id !== question.id);
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot archive question.';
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
            <MarkdownViewer class="question-title-preview" :value="questionPrompt(question)" />
            <p>{{ t(`enum.questionType.${question.questionType}`) }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${question.difficulty}`) }}</span>
        </div>

        <p v-if="question.hint" class="question-hint"><span class="field-label">{{ t('notes.hint') }}</span>{{ question.hint }}</p>

        <template v-if="question.questionType === 'MULTIPLE_CHOICE'">
          <div class="choice-list">
            <label v-for="option in question.options" :key="option" :class="{ selected: selectedAnswers[question.id] === option }">
              <input v-model="selectedAnswers[question.id]" type="radio" :name="`question-${question.id}`" :value="option" :disabled="Boolean(submittedAnswers[question.id])" />
              <span>{{ option }}</span>
            </label>
          </div>
          <button v-if="!submittedAnswers[question.id]" class="secondary" @click="submitMultipleChoice(question)">Submit answer</button>
          <div v-else class="question-answer">
            <p :class="isCorrect(question) ? 'correct-text' : 'wrong-text'">{{ isCorrect(question) ? t('question.correct') : t('question.incorrect') }}</p>
            <p><b>{{ t('question.correctAnswer') }}:</b> {{ question.correctAnswer }}</p>
            <MarkdownViewer v-if="question.explanation" :value="question.explanation" />
          </div>
        </template>

        <template v-else-if="question.questionType === 'ESSAY'">
          <textarea v-model="userAnswers[question.id]" rows="5" :placeholder="t('learn.writeAnswerBeforeRating')"></textarea>
          <button class="secondary" @click="toggleAnswer(question.id)">
            {{ revealed.has(question.id) ? t('review.hideAnswer') : t('question.showAnswerGuide') }}
          </button>
          <section v-if="revealed.has(question.id) && hasAnswerGuide(question)" class="answer-guide question-answer">
            <div v-if="question.sampleAnswer || question.answer">
              <h3>{{ t('question.sampleAnswer') }}</h3>
              <MarkdownViewer :value="question.sampleAnswer || question.answer" />
            </div>
            <div v-if="question.keyPoints?.length">
              <h3>{{ t('question.keyPoints') }}</h3>
              <ul>
                <li v-for="point in question.keyPoints" :key="point">{{ point }}</li>
              </ul>
            </div>
            <div v-if="question.commonMistakes?.length">
              <h3>{{ t('question.commonMistakes') }}</h3>
              <ul>
                <li v-for="mistake in question.commonMistakes" :key="mistake">{{ mistake }}</li>
              </ul>
            </div>
            <div v-if="question.relatedTopics?.length">
              <h3>{{ t('question.relatedTopics') }}</h3>
              <ul>
                <li v-for="topic in question.relatedTopics" :key="topic">{{ topic }}</li>
              </ul>
            </div>
            <div v-if="question.interviewTips?.length">
              <h3>{{ t('question.interviewTips') }}</h3>
              <ul>
                <li v-for="tip in question.interviewTips" :key="tip">{{ tip }}</li>
              </ul>
            </div>
          </section>
        </template>

        <template v-else>
          <button class="secondary" @click="toggleAnswer(question.id)">
            {{ revealed.has(question.id) ? t('review.hideAnswer') : t('review.showAnswer') }}
          </button>
          <div v-if="revealed.has(question.id)" class="question-answer">
            <MarkdownViewer :value="question.backText" />
          </div>
        </template>

        <div class="review-actions">
          <button class="danger" :disabled="savingId === question.id || !canRate(question)" @click="submitReview(question, 'AGAIN')">{{ t('rating.again') }}</button>
          <button class="secondary" :disabled="savingId === question.id || !canRate(question)" @click="submitReview(question, 'HARD')">{{ t('rating.hard') }}</button>
          <button :disabled="savingId === question.id || !canRate(question)" @click="submitReview(question, 'GOOD')">{{ t('rating.good') }}</button>
          <button class="success" :disabled="savingId === question.id || !canRate(question)" @click="submitReview(question, 'EASY')">{{ t('rating.easy') }}</button>
          <button class="secondary" @click="openEdit(question)">{{ t('common.edit') }}</button>
          <button class="danger ghost" @click="archiveCurrent(question)">{{ t('common.archive') }}</button>
          <RouterLink v-if="question.referenceNoteId" :to="{ name: 'note-detail', params: { id: question.referenceNoteId } }">Source note</RouterLink>
          <RouterLink :to="{ name: 'topic-detail', params: { id: question.topicId } }">{{ t('notes.topic') }}</RouterLink>
        </div>
      </article>
    </section>
    <QuestionFormModal
      :open="modalOpen"
      :initial-value="editingQuestion"
      @cancel="modalOpen = false"
      @submit="saveQuestion"
    />
  </main>
</template>
