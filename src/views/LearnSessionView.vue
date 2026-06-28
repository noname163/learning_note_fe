<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import { errorMessage } from '../api';
import { listNotes } from '../services/noteService';
import { listTopics } from '../services/topicService';
import {
  answerLearnSession,
  archiveLearnSessionItem,
  finishLearnSession,
  getLearnSession,
  pauseLearnSession,
  resumeLearnSession,
  skipLearnSessionItem,
  startLearnSession,
  updateQuestion,
} from '../services/questionService';

const route = useRoute();
const router = useRouter();
const session = ref(null);
const topics = ref([]);
const notes = ref([]);
const currentIndex = ref(0);
const selectedAnswers = ref({});
const submittedAnswers = ref({});
const userAnswers = ref({});
const revealed = ref(new Set());
const loading = ref(true);
const saving = ref(false);
const error = ref('');
const modalOpen = ref(false);
const editingQuestion = ref(null);

const pendingItems = computed(() => session.value?.items?.filter((item) => item.status === 'PENDING') || []);
const currentItem = computed(() => pendingItems.value[Math.min(currentIndex.value, Math.max(0, pendingItems.value.length - 1))] || null);
const canGoPrevious = computed(() => currentIndex.value > 0);
const canGoNext = computed(() => currentIndex.value < pendingItems.value.length - 1);
const progress = computed(() => {
  if (!session.value?.totalQuestions) return 0;
  return Math.round(((session.value.answeredQuestions + session.value.skippedQuestions) / session.value.totalQuestions) * 100);
});

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function canSubmit(item) {
  if (!item) return false;
  const question = item.question;
  if (question.questionType === 'MULTIPLE_CHOICE') return Boolean(submittedAnswers.value[item.id]);
  if (question.questionType === 'FLASHCARD') return revealed.value.has(item.id);
  return true;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const [sessionResponse, topicResponse, noteResponse] = await Promise.all([
      getLearnSession(route.params.sessionId),
      listTopics({ size: 200 }),
      listNotes({ size: 500 }),
    ]);
    session.value = sessionResponse.data;
    topics.value = topicResponse.data.content || topicResponse.data;
    notes.value = noteResponse.data.content || noteResponse.data;
    if (session.value.status === 'CREATED') session.value = (await startLearnSession(session.value.id)).data;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load session.');
  } finally {
    loading.value = false;
  }
}

function submitMultipleChoice(item) {
  const selected = selectedAnswers.value[item.id];
  if (!selected) {
    error.value = 'Select an answer first.';
    return;
  }
  submittedAnswers.value = { ...submittedAnswers.value, [item.id]: selected };
}

function toggleAnswer(item) {
  const next = new Set(revealed.value);
  if (next.has(item.id)) next.delete(item.id);
  else next.add(item.id);
  revealed.value = next;
}

function returnQuestion() {
  if (!canGoPrevious.value) return;
  currentIndex.value -= 1;
}

function continueQuestion() {
  if (!canGoNext.value) return;
  currentIndex.value += 1;
}

async function rate(item, reviewResult) {
  const question = item.question;
  const payload = { reviewResult };
  if (question.questionType === 'MULTIPLE_CHOICE') payload.selectedAnswer = submittedAnswers.value[item.id];
  if (question.questionType === 'ESSAY') payload.userAnswer = userAnswers.value[item.id] || null;
  await mutate(() => answerLearnSession(session.value.id, item.id, payload), 'Cannot save answer.');
}

async function skipCurrent() {
  if (!currentItem.value) return;
  await mutate(() => skipLearnSessionItem(session.value.id, currentItem.value.id), 'Cannot skip question.');
}

async function archiveCurrent() {
  if (!currentItem.value) return;
  await mutate(() => archiveLearnSessionItem(session.value.id, currentItem.value.id), 'Cannot archive question.');
}

async function pause() {
  await mutate(() => pauseLearnSession(session.value.id), 'Cannot pause session.');
}

async function resume() {
  await mutate(() => resumeLearnSession(session.value.id), 'Cannot resume session.');
}

async function finish() {
  try {
    saving.value = true;
    const response = await finishLearnSession(session.value.id);
    session.value = response.data;
    await router.push({ name: 'learn-session-summary', params: { sessionId: session.value.id } });
  } catch (e) {
    error.value = errorMessage(e, 'Cannot finish session.');
  } finally {
    saving.value = false;
  }
}

async function mutate(action, fallback) {
  try {
    saving.value = true;
    error.value = '';
    session.value = (await action()).data;
    if (currentIndex.value >= pendingItems.value.length) currentIndex.value = Math.max(0, pendingItems.value.length - 1);
  } catch (e) {
    error.value = errorMessage(e, fallback);
  } finally {
    saving.value = false;
  }
}

function openEdit(question) {
  editingQuestion.value = question;
  modalOpen.value = true;
}

async function saveQuestion(payload) {
  try {
    await updateQuestion(editingQuestion.value.id, payload);
    modalOpen.value = false;
    await load();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot save question.');
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>Learn session</h1>
        <p v-if="session">{{ session.mode.replace('_', ' ') }} · {{ session.status }}</p>
      </div>
      <div class="review-actions">
        <button v-if="session?.status === 'PAUSED'" class="secondary" :disabled="saving" @click="resume">Resume</button>
        <button v-else class="secondary" :disabled="saving || session?.status === 'FINISHED'" @click="pause">Pause</button>
        <button :disabled="saving || !session" @click="finish">Finish</button>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <section v-else-if="session" class="learn-session-layout">
      <div class="session-progress">
        <div>
          <strong>{{ session.answeredQuestions + session.skippedQuestions }} / {{ session.totalQuestions }}</strong>
          <span>{{ session.remainingQuestions }} remaining</span>
        </div>
        <div class="progress-track"><div class="progress-fill" :style="{ width: `${progress}%` }"></div></div>
      </div>

      <article v-if="!currentItem" class="empty-state">
        <h2>No pending questions</h2>
        <p>Finish the session to view your summary.</p>
        <button @click="finish">View summary</button>
      </article>

      <article v-else class="question-card session-question">
        <div class="question-card-header">
          <div>
            <p>Question {{ currentItem.position }} of {{ session.totalQuestions }}</p>
            <MarkdownViewer class="question-title-preview" :value="prompt(currentItem.question)" />
            <p>{{ currentItem.question.topicTitle }} / {{ currentItem.question.questionType.replace('_', ' ') }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${currentItem.question.difficulty.toLowerCase()}`]">{{ currentItem.question.difficulty }}</span>
        </div>

        <div class="session-navigation">
          <button class="secondary" :disabled="saving || !canGoPrevious" @click="returnQuestion">Return</button>
          <span>{{ currentIndex + 1 }} / {{ pendingItems.length }} pending</span>
          <button class="secondary" :disabled="saving || !canGoNext" @click="continueQuestion">Continue</button>
        </div>

        <template v-if="currentItem.question.questionType === 'MULTIPLE_CHOICE'">
          <div class="choice-list">
            <label v-for="option in currentItem.question.options" :key="option" :class="{ selected: selectedAnswers[currentItem.id] === option }">
              <input v-model="selectedAnswers[currentItem.id]" type="radio" :name="`learn-${currentItem.id}`" :value="option" :disabled="Boolean(submittedAnswers[currentItem.id])" />
              <span>{{ option }}</span>
            </label>
          </div>
          <button v-if="!submittedAnswers[currentItem.id]" class="secondary" @click="submitMultipleChoice(currentItem)">Submit answer</button>
          <div v-else class="question-answer">
            <p :class="submittedAnswers[currentItem.id] === currentItem.question.correctAnswer ? 'correct-text' : 'wrong-text'">
              {{ submittedAnswers[currentItem.id] === currentItem.question.correctAnswer ? 'Correct' : 'Incorrect' }}
            </p>
            <MarkdownViewer v-if="currentItem.question.explanation" :value="currentItem.question.explanation" />
          </div>
        </template>

        <template v-else-if="currentItem.question.questionType === 'ESSAY'">
          <textarea v-model="userAnswers[currentItem.id]" rows="6" placeholder="Write your answer before self-rating."></textarea>
          <details class="question-answer">
            <summary>Show sample answer</summary>
            <MarkdownViewer :value="currentItem.question.sampleAnswer || currentItem.question.answer" />
          </details>
        </template>

        <template v-else>
          <button class="secondary" @click="toggleAnswer(currentItem)">{{ revealed.has(currentItem.id) ? 'Hide answer' : 'Show answer' }}</button>
          <MarkdownViewer v-if="revealed.has(currentItem.id)" class="question-answer" :value="currentItem.question.backText || currentItem.question.answer" />
        </template>

        <div class="review-actions">
          <button class="danger" :disabled="saving || !canSubmit(currentItem)" @click="rate(currentItem, 'AGAIN')">Again</button>
          <button class="secondary" :disabled="saving || !canSubmit(currentItem)" @click="rate(currentItem, 'HARD')">Hard</button>
          <button :disabled="saving || !canSubmit(currentItem)" @click="rate(currentItem, 'GOOD')">Good</button>
          <button class="success" :disabled="saving || !canSubmit(currentItem)" @click="rate(currentItem, 'EASY')">Easy</button>
          <button class="secondary" :disabled="saving" @click="skipCurrent">Skip</button>
          <button class="secondary" @click="openEdit(currentItem.question)">Edit</button>
          <button class="danger" :disabled="saving" @click="archiveCurrent">Archive</button>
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
