<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import { errorMessage } from '../api';
import { listNotes } from '../services/noteService';
import { listTopics } from '../services/topicService';
import {
  QUESTION_DIFFICULTIES,
  QUESTION_TYPES,
  answerLearnSession,
  archiveQuestion,
  cancelLearnSession,
  createLearnSession,
  createQuestion,
  getActiveLearnSession,
  listQuestions,
  reviewTodayQuestions,
  updateQuestion,
} from '../services/questionService';
import { useI18n } from '../i18n';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const activeTab = ref('DUE');
const topics = ref([]);
const notes = ref([]);
const dueQuestions = ref([]);
const bankQuestions = ref([]);
const activeSession = ref(null);
const session = ref(null);
const revealed = ref(new Set());
const selectedAnswers = ref({});
const submittedAnswers = ref({});
const userAnswers = ref({});
const error = ref('');
const loading = ref(true);
const modalOpen = ref(false);
const editingQuestion = ref(null);
const practice = ref({ topicId: '', referenceNoteId: '', questionType: '', difficulty: '', numberOfQuestions: 10, order: 'RANDOM', applySpacedRepetition: false });
const dueFilters = ref({ topicId: '', questionType: '', difficulty: '', onlyHard: false, randomOrder: false });

const dueFiltered = computed(() => {
  let items = [...dueQuestions.value];
  if (dueFilters.value.topicId) items = items.filter((q) => String(q.topicId) === String(dueFilters.value.topicId));
  if (dueFilters.value.questionType) items = items.filter((q) => q.questionType === dueFilters.value.questionType);
  if (dueFilters.value.difficulty) items = items.filter((q) => q.difficulty === dueFilters.value.difficulty);
  if (dueFilters.value.onlyHard) items = items.filter((q) => q.difficulty === 'HARD');
  if (dueFilters.value.randomOrder) items.sort(() => Math.random() - 0.5);
  return items;
});

const currentItems = computed(() => session.value?.items?.filter((item) => item.status === 'PENDING') || []);

async function loadLookups() {
  const [topicResponse, noteResponse] = await Promise.all([listTopics({ size: 200 }), listNotes({ size: 500 })]);
  topics.value = topicResponse.data.content || topicResponse.data;
  notes.value = noteResponse.data.content || noteResponse.data;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [activeResponse, dueResponse, bankResponse] = await Promise.all([
      getActiveLearnSession(),
      reviewTodayQuestions(),
      listQuestions({ reviewStatus: 'ACTIVE' }),
    ]);
    activeSession.value = activeResponse.data || null;
    dueQuestions.value = dueResponse.data;
    bankQuestions.value = bankResponse.data.slice(0, 20);
  } catch (e) {
    error.value = errorMessage(e, t('learn.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function toggleAnswer(id) {
  const next = new Set(revealed.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  revealed.value = next;
}

async function startDue() {
  const questionIds = dueFiltered.value.map((question) => question.id);
  if (!questionIds.length) return;
  await startSession({ mode: 'SELECTED_QUESTIONS', questionIds, applySpacedRepetition: true });
}

async function startPractice() {
  await startSession({
    mode: 'PRACTICE',
    topicId: Number(practice.value.topicId),
    referenceNoteId: practice.value.referenceNoteId ? Number(practice.value.referenceNoteId) : null,
    questionType: practice.value.questionType || null,
    difficulty: practice.value.difficulty || null,
    numberOfQuestions: Number(practice.value.numberOfQuestions) || 10,
    order: practice.value.order,
    applySpacedRepetition: practice.value.applySpacedRepetition,
  });
}

async function startSession(payload) {
  error.value = '';
  try {
    const created = (await createLearnSession(payload)).data;
    await router.push({ name: 'learn-session', params: { sessionId: created.id } });
    revealed.value = new Set();
    selectedAnswers.value = {};
    submittedAnswers.value = {};
    userAnswers.value = {};
  } catch (e) {
    error.value = errorMessage(e, t('learn.cannotStartSession'));
  }
}

async function continueSession() {
  if (!activeSession.value) return;
  await router.push({ name: 'learn-session', params: { sessionId: activeSession.value.id } });
}

async function cancelActiveSession() {
  if (!activeSession.value) return;
  try {
    await cancelLearnSession(activeSession.value.id);
    activeSession.value = null;
  } catch (e) {
    error.value = errorMessage(e, t('learn.cannotCancelSession'));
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

function canRate(question) {
  if (question.questionType === 'MULTIPLE_CHOICE') return Boolean(submittedAnswers.value[question.id]);
  if (question.questionType === 'FLASHCARD') return revealed.value.has(question.id);
  return true;
}

async function rate(item, rating) {
  const question = item.question;
  const payload = { rating };
  if (question.questionType === 'MULTIPLE_CHOICE') {
    const selectedAnswer = submittedAnswers.value[question.id];
    payload.selectedAnswer = selectedAnswer;
    payload.isCorrect = selectedAnswer === question.correctAnswer;
  }
  if (question.questionType === 'ESSAY') payload.userAnswer = userAnswers.value[question.id] || null;
  try {
    const response = await answerLearnSession(session.value.id, item.id, payload);
    session.value = response.data;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('learn.cannotSaveAnswer'));
  }
}

function openCreate() {
  editingQuestion.value = null;
  modalOpen.value = true;
}

function openEdit(question) {
  editingQuestion.value = question;
  modalOpen.value = true;
}

async function saveQuestion(payload) {
  try {
    if (editingQuestion.value) await updateQuestion(editingQuestion.value.id, payload);
    else await createQuestion({ ...payload, noteId: null });
    modalOpen.value = false;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('learn.cannotSaveQuestion'));
  }
}

async function archive(question) {
  await archiveQuestion(question.id);
  await load();
}

onMounted(async () => {
  if (route.query.tab === 'QUESTION_BANK') activeTab.value = 'BANK';
  if (route.query.tab === 'PRACTICE') activeTab.value = 'PRACTICE';
  if (route.query.topicId) {
    practice.value.topicId = String(route.query.topicId);
    dueFilters.value.topicId = String(route.query.topicId);
  }
  await loadLookups();
  await load();
});
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('learn.title') }}</h1>
        <p>{{ t('learn.subtitle') }}</p>
      </div>
      <button @click="openCreate">{{ t('common.createQuestion') }}</button>
    </header>
    <p v-if="error" class="error">{{ error }}</p>
    <nav class="tabs">
      <button :class="{ secondary: activeTab !== 'DUE' }" @click="activeTab = 'DUE'">{{ t('review.title') }}</button>
      <button :class="{ secondary: activeTab !== 'PRACTICE' }" @click="activeTab = 'PRACTICE'">{{ t('learn.practice') }}</button>
      <button :class="{ secondary: activeTab !== 'BANK' }" @click="activeTab = 'BANK'">{{ t('question.questionBank') }}</button>
    </nav>

    <p v-if="loading">{{ t('common.loading') }}</p>
    <section v-else-if="activeTab === 'DUE'" class="learn-stack">
      <article v-if="activeSession" class="panel active-session-panel">
        <div>
          <h2>{{ t('learn.continueSession') }}</h2>
          <p>{{ activeSession.mode.replace('_', ' ') }} · {{ activeSession.answeredQuestions + activeSession.skippedQuestions }} / {{ activeSession.totalQuestions }} done · {{ activeSession.status }}</p>
        </div>
        <div class="review-actions">
          <button @click="continueSession">{{ t('common.continue') }}</button>
          <button class="danger" @click="cancelActiveSession">{{ t('common.cancel') }}</button>
        </div>
      </article>
      <form class="filters learn-filters" @submit.prevent="startDue">
        <select v-model="dueFilters.topicId">
          <option value="">{{ t('notes.allTopics') }}</option>
          <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
        </select>
        <select v-model="dueFilters.questionType">
          <option value="">{{ t('question.allTypes') }}</option>
          <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ t(`enum.questionType.${type}`) }}</option>
        </select>
        <select v-model="dueFilters.difficulty">
          <option value="">{{ t('question.allDifficulty') }}</option>
          <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
        </select>
        <label class="check-row"><input v-model="dueFilters.onlyHard" type="checkbox" /> {{ t('learn.onlyHard') }}</label>
        <label class="check-row"><input v-model="dueFilters.randomOrder" type="checkbox" /> {{ t('learn.random') }}</label>
        <button :disabled="!dueFiltered.length">{{ t('learn.startCount', { count: dueFiltered.length }) }}</button>
      </form>
    </section>

    <section v-else-if="activeTab === 'PRACTICE'" class="panel">
      <form class="question-form" @submit.prevent="startPractice">
        <label>
          {{ t('notes.topic') }}
          <select v-model="practice.topicId" required>
            <option value="">{{ t('question.selectTopic') }}</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
          </select>
        </label>
        <label>
          {{ t('learn.referenceNote') }}
          <select v-model="practice.referenceNoteId">
            <option value="">{{ t('learn.anyNote') }}</option>
            <option v-for="note in notes.filter((n) => !practice.topicId || String(n.topicId) === String(practice.topicId))" :key="note.id" :value="note.id">{{ note.title }}</option>
          </select>
        </label>
        <label>
          {{ t('learn.type') }}
          <select v-model="practice.questionType">
            <option value="">{{ t('learn.anyType') }}</option>
            <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ t(`enum.questionType.${type}`) }}</option>
          </select>
        </label>
        <label>
          {{ t('test.difficulty') }}
          <select v-model="practice.difficulty">
            <option value="">{{ t('learn.anyDifficulty') }}</option>
            <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
          </select>
        </label>
        <label>
          {{ t('learn.count') }}
          <input v-model.number="practice.numberOfQuestions" type="number" min="1" max="100" />
        </label>
        <label>
          {{ t('learn.order') }}
          <select v-model="practice.order">
            <option value="RANDOM">{{ t('enum.order.RANDOM') }}</option>
            <option value="NEWEST">{{ t('enum.order.NEWEST') }}</option>
            <option value="HARDEST">{{ t('enum.order.HARDEST') }}</option>
            <option value="LEAST_REVIEWED">{{ t('enum.order.LEAST_REVIEWED') }}</option>
          </select>
        </label>
        <label class="check-row"><input v-model="practice.applySpacedRepetition" type="checkbox" /> {{ t('learn.applySpacedRepetition') }}</label>
        <button>{{ t('learn.startPractice') }}</button>
      </form>
    </section>

    <section v-else-if="activeTab === 'BANK'" class="question-list compact">
      <article class="panel active-session-panel">
        <div>
          <h2>{{ t('question.questionBank') }}</h2>
          <p>{{ t('question.searchCreateEditArchive') }}</p>
        </div>
        <RouterLink class="button-link" :to="{ name: 'learn-question-bank' }">{{ t('learn.openFullBank') }}</RouterLink>
      </article>
      <article v-for="question in bankQuestions" :key="question.id" class="question-card">
        <div class="question-card-header">
          <div>
            <MarkdownViewer class="question-title-preview" :value="prompt(question)" />
            <p>{{ question.topicTitle }} / {{ t(`enum.questionType.${question.questionType}`) }} / {{ t(`enum.reviewStatus.${question.reviewStatus}`) }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${question.difficulty}`) }}</span>
        </div>
        <div class="review-actions">
          <button class="secondary" @click="openEdit(question)">{{ t('common.edit') }}</button>
          <button class="danger" @click="archive(question)">{{ t('common.archive') }}</button>
        </div>
      </article>
    </section>

    <section v-else-if="activeTab === 'SESSION'" class="question-list">
      <article v-if="!currentItems.length" class="empty-state">
        <h2>{{ t('learn.sessionComplete') }}</h2>
        <p>{{ t('learn.answeredCount', { completed: session.completedQuestions, total: session.totalQuestions }) }}</p>
      </article>
      <article v-for="item in currentItems" :key="item.id" class="question-card">
        <div class="question-card-header">
          <div>
            <MarkdownViewer class="question-title-preview" :value="prompt(item.question)" />
            <p>{{ item.question.topicTitle }} / {{ t(`enum.questionType.${item.question.questionType}`) }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${item.question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${item.question.difficulty}`) }}</span>
        </div>
        <template v-if="item.question.questionType === 'MULTIPLE_CHOICE'">
          <div class="choice-list">
            <label v-for="option in item.question.options" :key="option" :class="{ selected: selectedAnswers[item.question.id] === option }">
              <input v-model="selectedAnswers[item.question.id]" type="radio" :name="`learn-${item.question.id}`" :value="option" :disabled="Boolean(submittedAnswers[item.question.id])" />
              <span>{{ option }}</span>
            </label>
          </div>
          <button v-if="!submittedAnswers[item.question.id]" class="secondary" @click="submitMultipleChoice(item.question)">{{ t('question.submitAnswer') }}</button>
          <div v-else class="question-answer">
            <p :class="submittedAnswers[item.question.id] === item.question.correctAnswer ? 'correct-text' : 'wrong-text'">{{ submittedAnswers[item.question.id] === item.question.correctAnswer ? t('question.correct') : t('question.incorrect') }}</p>
            <MarkdownViewer v-if="item.question.explanation" :value="item.question.explanation" />
          </div>
        </template>
        <template v-else-if="item.question.questionType === 'ESSAY'">
          <textarea v-model="userAnswers[item.question.id]" rows="5" :placeholder="t('learn.writeAnswerBeforeRating')"></textarea>
          <MarkdownViewer v-if="item.question.sampleAnswer" class="question-answer" :value="item.question.sampleAnswer" />
        </template>
        <template v-else>
          <button class="secondary" @click="toggleAnswer(item.question.id)">{{ revealed.has(item.question.id) ? t('review.hideAnswer') : t('review.showAnswer') }}</button>
          <MarkdownViewer v-if="revealed.has(item.question.id)" class="question-answer" :value="item.question.backText" />
        </template>
        <div class="review-actions">
          <button class="danger" :disabled="!canRate(item.question)" @click="rate(item, 'AGAIN')">{{ t('rating.again') }}</button>
          <button class="secondary" :disabled="!canRate(item.question)" @click="rate(item, 'HARD')">{{ t('rating.hard') }}</button>
          <button :disabled="!canRate(item.question)" @click="rate(item, 'GOOD')">{{ t('rating.good') }}</button>
          <button class="success" :disabled="!canRate(item.question)" @click="rate(item, 'EASY')">{{ t('rating.easy') }}</button>
          <button class="secondary" @click="openEdit(item.question)">{{ t('common.edit') }}</button>
        </div>
      </article>
    </section>

    <QuestionFormModal
      :open="modalOpen"
      :initial-value="editingQuestion"
      :topics="topics"
      :notes="notes"
      :require-topic-select="true"
      @cancel="modalOpen = false"
      @submit="saveQuestion"
    />
  </main>
</template>
