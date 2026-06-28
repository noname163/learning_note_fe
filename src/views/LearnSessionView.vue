<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import { errorMessage } from '../api';
import { listNotes } from '../services/noteService';
import { listTopics } from '../services/topicService';
import {
  answerLearnSession,
  archiveLearnSessionItem,
  editLearnSessionAnswer,
  finishLearnSession,
  getLearnSession,
  navigateLearnSession,
  pauseLearnSession,
  resumeLearnSession,
  saveLearnSessionDraft,
  skipLearnSessionItem,
  startLearnSession,
  updateQuestion,
} from '../services/questionService';

const route = useRoute();
const router = useRouter();
const session = ref(null);
const topics = ref([]);
const notes = ref([]);
const selectedAnswers = ref({});
const userAnswers = ref({});
const reviewResults = ref({});
const revealed = ref(new Set());
const editingAnswers = ref(new Set());
const loading = ref(true);
const saving = ref(false);
const draftStatus = ref('');
const error = ref('');
const modalOpen = ref(false);
const editingQuestion = ref(null);
let draftTimer = null;
let hydrating = false;

const allItems = computed(() => session.value?.items || []);
const currentItem = computed(() => allItems.value.find((item) => item.position === session.value?.currentPosition) || allItems.value[0] || null);
const canGoPrevious = computed(() => Boolean(session.value && session.value.currentPosition > 1));
const canGoNext = computed(() => Boolean(session.value && session.value.currentPosition < session.value.totalQuestions));
const hasUnfinished = computed(() => allItems.value.some((item) => ['PENDING', 'DRAFT', 'SKIPPED'].includes(item.status)));
const progress = computed(() => {
  if (!session.value?.totalQuestions) return 0;
  return Math.round(((session.value.answeredQuestions + session.value.skippedQuestions) / session.value.totalQuestions) * 100);
});

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function hydrateSessionState() {
  hydrating = true;
  for (const item of allItems.value) {
    selectedAnswers.value[item.id] = item.selectedAnswer || '';
    userAnswers.value[item.id] = item.userAnswer || item.answerDraft || '';
    reviewResults.value[item.id] = item.reviewResult || '';
    if (item.question.questionType === 'FLASHCARD' && item.status === 'ANSWERED') {
      const next = new Set(revealed.value);
      next.add(item.id);
      revealed.value = next;
    }
  }
  queueMicrotask(() => {
    hydrating = false;
  });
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
    hydrateSessionState();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load session.');
  } finally {
    loading.value = false;
  }
}

function payload(item) {
  return {
    selectedAnswer: selectedAnswers.value[item.id] || null,
    userAnswer: userAnswers.value[item.id] || null,
    reviewResult: reviewResults.value[item.id] || null,
  };
}

function canSubmit(item) {
  if (!item) return false;
  if (item.question.questionType === 'MULTIPLE_CHOICE') return Boolean(selectedAnswers.value[item.id]);
  if (item.question.questionType === 'FLASHCARD') return revealed.value.has(item.id) && Boolean(reviewResults.value[item.id]);
  return Boolean(reviewResults.value[item.id]);
}

function canEdit(item) {
  return item?.status === 'ANSWERED' && editingAnswers.value.has(item.id);
}

function setRating(item, rating) {
  reviewResults.value = { ...reviewResults.value, [item.id]: rating };
}

function toggleAnswer(item) {
  const next = new Set(revealed.value);
  if (next.has(item.id)) next.delete(item.id);
  else next.add(item.id);
  revealed.value = next;
}

async function saveDraftNow(item = currentItem.value) {
  if (!item || item.status === 'ANSWERED' || item.status === 'ARCHIVED') return;
  try {
    draftStatus.value = 'Saving...';
    session.value = (await saveLearnSessionDraft(session.value.id, item.id, payload(item))).data;
    hydrateSessionState();
    draftStatus.value = 'Saved';
  } catch (e) {
    draftStatus.value = 'Failed to save';
  }
}

function scheduleDraftSave() {
  if (hydrating || loading.value || !currentItem.value) return;
  if (currentItem.value.status === 'ANSWERED' || currentItem.value.status === 'ARCHIVED') return;
  window.clearTimeout(draftTimer);
  draftTimer = window.setTimeout(() => saveDraftNow(currentItem.value), 900);
}

async function navigate(request) {
  if (draftTimer) {
    window.clearTimeout(draftTimer);
    draftTimer = null;
  }
  await saveDraftNow(currentItem.value);
  try {
    saving.value = true;
    session.value = (await navigateLearnSession(session.value.id, request)).data;
    hydrateSessionState();
  } catch (e) {
    error.value = errorMessage(e, 'Cannot navigate session.');
  } finally {
    saving.value = false;
  }
}

async function continueQuestion() {
  if (canGoNext.value) await navigate({ direction: 'NEXT' });
  else await router.push({ name: 'learn-session-summary', params: { sessionId: session.value.id } });
}

async function returnQuestion() {
  if (canGoPrevious.value) await navigate({ direction: 'PREVIOUS' });
}

async function jumpToPosition(position) {
  await navigate({ position: Number(position) });
}

async function goFirstUnanswered() {
  await navigate({ direction: 'FIRST_UNANSWERED' });
}

async function submitAnswer(item) {
  try {
    saving.value = true;
    error.value = '';
    const action = item.status === 'ANSWERED'
      ? editLearnSessionAnswer(session.value.id, item.id, payload(item))
      : answerLearnSession(session.value.id, item.id, payload(item));
    session.value = (await action).data;
    const nextEditing = new Set(editingAnswers.value);
    nextEditing.delete(item.id);
    editingAnswers.value = nextEditing;
    hydrateSessionState();
    if (canGoNext.value) await navigate({ direction: 'NEXT' });
  } catch (e) {
    error.value = errorMessage(e, item.status === 'ANSWERED' ? 'Cannot save answer changes.' : 'Cannot submit answer.');
  } finally {
    saving.value = false;
  }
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
  if (hasUnfinished.value && !window.confirm('Session still has unanswered or draft questions. Finish anyway?')) return;
  if (draftTimer) {
    window.clearTimeout(draftTimer);
    draftTimer = null;
  }
  await saveDraftNow(currentItem.value);
  try {
    saving.value = true;
    session.value = (await finishLearnSession(session.value.id)).data;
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
    hydrateSessionState();
  } catch (e) {
    error.value = errorMessage(e, fallback);
  } finally {
    saving.value = false;
  }
}

function editAnswer(item) {
  const next = new Set(editingAnswers.value);
  next.add(item.id);
  editingAnswers.value = next;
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

function navSymbol(item) {
  if (item.position === session.value?.currentPosition) return '•';
  if (item.status === 'ANSWERED') return '✓';
  if (item.status === 'DRAFT') return '!';
  if (item.status === 'SKIPPED') return '↷';
  if (item.status === 'ARCHIVED') return '-';
  return '*';
}

watch([selectedAnswers, userAnswers, reviewResults], scheduleDraftSave, { deep: true });

onMounted(load);
onBeforeUnmount(() => window.clearTimeout(draftTimer));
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

      <section class="panel session-navigator">
        <div class="session-jump">
          <label>
            Jump
            <select :value="session.currentPosition" @change="jumpToPosition($event.target.value)">
              <option v-for="item in allItems" :key="item.id" :value="item.position">Question {{ item.position }} - {{ item.status }}</option>
            </select>
          </label>
          <button class="secondary" :disabled="!hasUnfinished" @click="goFirstUnanswered">First unanswered</button>
          <span>{{ draftStatus }}</span>
        </div>
        <div class="navigator-grid">
          <button
            v-for="item in allItems"
            :key="item.id"
            type="button"
            :class="['navigator-cell', item.status.toLowerCase(), { current: item.position === session.currentPosition }]"
            @click="jumpToPosition(item.position)"
          >
            <b>{{ item.position }}</b>
            <span>{{ navSymbol(item) }}</span>
          </button>
        </div>
      </section>

      <article v-if="!currentItem" class="empty-state">
        <h2>No questions</h2>
        <p>Finish the session to view your summary.</p>
        <button @click="finish">View summary</button>
      </article>

      <article v-else class="question-card session-question">
        <div class="question-card-header">
          <div>
            <p>Question {{ currentItem.position }} of {{ session.totalQuestions }} · {{ currentItem.status }}</p>
            <MarkdownViewer class="question-title-preview" :value="prompt(currentItem.question)" />
            <p>{{ currentItem.question.topicTitle }} / {{ currentItem.question.questionType.replace('_', ' ') }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${currentItem.question.difficulty.toLowerCase()}`]">{{ currentItem.question.difficulty }}</span>
        </div>

        <div class="session-navigation">
          <button class="secondary" :disabled="saving || !canGoPrevious" @click="returnQuestion">Previous</button>
          <span>{{ session.currentPosition }} / {{ session.totalQuestions }}</span>
          <button class="secondary" :disabled="saving" @click="continueQuestion">{{ canGoNext ? 'Continue' : 'Summary preview' }}</button>
        </div>

        <template v-if="currentItem.question.questionType === 'MULTIPLE_CHOICE'">
          <div class="choice-list">
            <label v-for="option in currentItem.question.options" :key="option" :class="{ selected: selectedAnswers[currentItem.id] === option }">
              <input
                v-model="selectedAnswers[currentItem.id]"
                type="radio"
                :name="`learn-${currentItem.id}`"
                :value="option"
                :disabled="currentItem.status === 'ANSWERED' && !canEdit(currentItem)"
              />
              <span>{{ option }}</span>
            </label>
          </div>
          <div v-if="currentItem.status === 'ANSWERED' && !canEdit(currentItem)" class="question-answer">
            <p :class="currentItem.isCorrect ? 'correct-text' : 'wrong-text'">{{ currentItem.isCorrect ? 'Correct' : 'Incorrect' }}</p>
            <MarkdownViewer v-if="currentItem.question.explanation" :value="currentItem.question.explanation" />
          </div>
        </template>

        <template v-else-if="currentItem.question.questionType === 'ESSAY'">
          <textarea
            v-model="userAnswers[currentItem.id]"
            rows="6"
            placeholder="Write your answer before self-rating."
            :disabled="currentItem.status === 'ANSWERED' && !canEdit(currentItem)"
          ></textarea>
          <details class="question-answer">
            <summary>Show sample answer</summary>
            <MarkdownViewer :value="currentItem.question.sampleAnswer || currentItem.question.answer" />
          </details>
        </template>

        <template v-else>
          <button class="secondary" @click="toggleAnswer(currentItem)">{{ revealed.has(currentItem.id) ? 'Hide answer' : 'Show answer' }}</button>
          <MarkdownViewer v-if="revealed.has(currentItem.id)" class="question-answer" :value="currentItem.question.backText || currentItem.question.answer" />
        </template>

        <div class="rating-picker">
          <button v-for="rating in ['AGAIN', 'HARD', 'GOOD', 'EASY']" :key="rating" type="button" :class="{ secondary: reviewResults[currentItem.id] !== rating }" :disabled="currentItem.status === 'ANSWERED' && !canEdit(currentItem)" @click="setRating(currentItem, rating)">
            {{ rating.charAt(0) + rating.slice(1).toLowerCase() }}
          </button>
        </div>

        <div class="review-actions">
          <button v-if="currentItem.status !== 'ANSWERED'" class="secondary" :disabled="saving || currentItem.status === 'ARCHIVED'" @click="saveDraftNow(currentItem)">Save Draft</button>
          <button v-if="currentItem.status === 'ANSWERED' && !canEdit(currentItem)" class="secondary" :disabled="saving" @click="editAnswer(currentItem)">Edit Answer</button>
          <button v-else :disabled="saving || !canSubmit(currentItem) || currentItem.status === 'ARCHIVED'" @click="submitAnswer(currentItem)">
            {{ currentItem.status === 'ANSWERED' ? 'Save Changes' : currentItem.status === 'SKIPPED' ? 'Answer Now' : 'Submit Answer' }}
          </button>
          <button class="secondary" :disabled="saving || currentItem.status === 'ANSWERED' || currentItem.status === 'ARCHIVED'" @click="skipCurrent">Skip</button>
          <button class="secondary" @click="openEdit(currentItem.question)">Edit Question</button>
          <button class="danger" :disabled="saving || currentItem.status === 'ARCHIVED'" @click="archiveCurrent">Archive</button>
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
