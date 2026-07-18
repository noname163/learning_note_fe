<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MemoryRatingButtons from '../components/MemoryRatingButtons.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import SelfAssessmentButtons from '../components/SelfAssessmentButtons.vue';
import SessionNavigation from '../components/SessionNavigation.vue';
import SessionProgress from '../components/SessionProgress.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import {
  answerLearnSession,
  editLearnSessionAnswer,
  finishLearnSession,
  getLearnSession,
  navigateLearnSession,
  pauseLearnSession,
  resumeLearnSession,
  saveLearnSessionDraft,
  skipLearnSessionItem,
  startLearnSession,
} from '../services/questionService';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const session = ref(null);
const selectedAnswers = ref({});
const userAnswers = ref({});
const reviewResults = ref({});
const revealed = ref(new Set());
const editingAnswers = ref(new Set());
const loading = ref(true);
const saving = ref(false);
const draftStatus = ref('');
const error = ref('');
let draftTimer = null;
let hydrating = false;

const essayRatings = [
  { value: 'AGAIN', label: t('rating.missedMost'), tone: 'danger' },
  { value: 'HARD', label: t('rating.gotSome'), tone: 'secondary' },
  { value: 'GOOD', label: t('rating.gotMost'), tone: '' },
  { value: 'EASY', label: t('rating.coveredAll'), tone: 'success' },
];

const allItems = computed(() => session.value?.items || []);
const currentItem = computed(() => allItems.value.find((item) => item.position === session.value?.currentPosition) || allItems.value[0] || null);
const canGoPrevious = computed(() => Boolean(session.value && session.value.currentPosition > 1));
const canGoNext = computed(() => Boolean(session.value && session.value.currentPosition < session.value.totalQuestions));
const hasUnfinished = computed(() => allItems.value.some((item) => ['PENDING', 'DRAFT', 'SKIPPED'].includes(item.status)));
const canContinueCurrent = computed(() => {
  if (!currentItem.value) return false;
  if (currentItem.value.status === 'SKIPPED') return true;
  if (currentItem.value.question.questionType === 'ESSAY' && currentItem.value.status === 'DRAFT') return true;
  return currentItem.value.status === 'ANSWERED';
});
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
    selectedAnswers.value[item.id] = item.selectedAnswers?.length ? [...item.selectedAnswers] : item.selectedAnswer ? [item.selectedAnswer] : [];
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
    const sessionResponse = await getLearnSession(route.params.sessionId);
    session.value = sessionResponse.data;
    if (session.value.status === 'CREATED') session.value = (await startLearnSession(session.value.id)).data;
    hydrateSessionState();
  } catch (e) {
    error.value = errorMessage(e, t('learnSession.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

function payload(item) {
  const answers = selectedAnswers.value[item.id] || [];
  return {
    selectedAnswer: answers[0] || null,
    selectedAnswers: answers,
    userAnswer: userAnswers.value[item.id] || null,
    reviewResult: reviewResults.value[item.id] || null,
  };
}

function canSubmit(item) {
  if (!item) return false;
  if (item.question.questionType === 'MULTIPLE_CHOICE') return Boolean(selectedAnswers.value[item.id]?.length);
  if (item.question.questionType === 'FLASHCARD') return revealed.value.has(item.id) && Boolean(reviewResults.value[item.id]);
  return Boolean(reviewResults.value[item.id]);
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

function canEdit(item) {
  return item?.status === 'ANSWERED' && editingAnswers.value.has(item.id);
}

async function chooseRating(item, rating) {
  if (item.status === 'ANSWERED' && !canEdit(item)) return;
  reviewResults.value = { ...reviewResults.value, [item.id]: rating };
  await submitAnswer(item);
}

function toggleAnswer(item) {
  const next = new Set(revealed.value);
  if (next.has(item.id)) next.delete(item.id);
  else next.add(item.id);
  revealed.value = next;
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

async function saveDraftNow(item = currentItem.value) {
  if (!item || item.status === 'ANSWERED' || item.status === 'ARCHIVED') return;
  try {
    draftStatus.value = t('common.saving');
    session.value = (await saveLearnSessionDraft(session.value.id, item.id, payload(item))).data;
    hydrateSessionState();
    draftStatus.value = t('learnSession.saved');
  } catch {
    draftStatus.value = t('learnSession.failedToSave');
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
    error.value = errorMessage(e, t('learnSession.cannotNavigate'));
  } finally {
    saving.value = false;
  }
}

async function continueQuestion() {
  if (!canContinueCurrent.value) return;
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
  if (!canSubmit(item)) return;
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
  } catch (e) {
    error.value = errorMessage(e, item.status === 'ANSWERED' ? t('learnSession.cannotSaveChanges') : t('learnSession.cannotSubmitAnswer'));
  } finally {
    saving.value = false;
  }
}

async function skipCurrent() {
  if (!currentItem.value) return;
  await mutate(() => skipLearnSessionItem(session.value.id, currentItem.value.id), t('learnSession.cannotSkipQuestion'));
}

async function pause() {
  await mutate(() => pauseLearnSession(session.value.id), t('learnSession.cannotPause'));
}

async function resume() {
  await mutate(() => resumeLearnSession(session.value.id), t('learnSession.cannotResume'));
}

async function finish() {
  if (hasUnfinished.value && !window.confirm(t('learnSession.finishConfirm'))) return;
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
    error.value = errorMessage(e, t('learnSession.cannotFinish'));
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
        <h1>{{ t('learnSession.title') }}</h1>
        <p v-if="session">{{ session.mode.replace('_', ' ') }} · {{ session.status }}</p>
      </div>
      <div class="review-actions">
        <button v-if="session?.status === 'PAUSED'" class="secondary" :disabled="saving" @click="resume">{{ t('common.resume') }}</button>
        <button v-else class="secondary" :disabled="saving || session?.status === 'FINISHED'" @click="pause">{{ t('common.pause') }}</button>
        <button :disabled="saving || !session" @click="finish">{{ t('common.finish') }}</button>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <section v-else-if="session" class="learn-session-layout">
      <SessionProgress
        :completed="session.answeredQuestions + session.skippedQuestions"
        :total="session.totalQuestions"
        :remaining="session.remainingQuestions"
        :progress="progress"
      />

      <section class="panel session-navigator">
        <div class="session-jump">
          <label>
            {{ t('learnSession.jump') }}
            <select :value="session.currentPosition" @change="jumpToPosition($event.target.value)">
              <option v-for="item in allItems" :key="item.id" :value="item.position">{{ t('learnSession.questionStatusOption', { position: item.position, status: t(`enum.sessionItemStatus.${item.status}`) }) }}</option>
            </select>
          </label>
          <button class="secondary" :disabled="!hasUnfinished" @click="goFirstUnanswered">{{ t('learnSession.firstUnanswered') }}</button>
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
        <h2>{{ t('question.noQuestions') }}</h2>
        <p>{{ t('learnSession.noQuestionsDescription') }}</p>
        <button @click="finish">{{ t('learnSession.viewSummary') }}</button>
      </article>

      <article v-else class="question-card session-question">
        <div class="question-card-header">
          <div>
            <p>Question {{ currentItem.position }} of {{ session.totalQuestions }}</p>
            <MarkdownViewer class="question-title-preview" :value="prompt(currentItem.question)" />
            <p>{{ currentItem.question.topicTitle }} / {{ t(`enum.questionType.${currentItem.question.questionType}`) }}</p>
          </div>
          <span :class="['difficulty', `difficulty-${currentItem.question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${currentItem.question.difficulty}`) }}</span>
        </div>

        <SessionNavigation
          :can-go-previous="canGoPrevious"
          :can-continue="canContinueCurrent"
          :can-go-next="canGoNext"
          :saving="saving"
          :current-position="session.currentPosition"
          :total-questions="session.totalQuestions"
          @previous="returnQuestion"
          @continue="continueQuestion"
        />

        <template v-if="currentItem.question.questionType === 'MULTIPLE_CHOICE'">
          <p class="question-hint">{{ currentItem.question.choiceMode === 'MULTIPLE' ? t('questions.instructions.selectAll') : t('questions.instructions.selectOne') }}</p>
          <div class="choice-list">
            <label v-for="option in currentItem.question.options" :key="option" :class="{ selected: isSelected(currentItem, option) }">
              <input
                :checked="isSelected(currentItem, option)"
                :type="currentItem.question.choiceMode === 'MULTIPLE' ? 'checkbox' : 'radio'"
                :name="`learn-${currentItem.id}`"
                :value="option"
                :disabled="currentItem.status === 'ANSWERED' && !canEdit(currentItem)"
                @change="chooseOption(currentItem, option)"
              />
              <span>{{ option }}</span>
            </label>
          </div>
          <div v-if="currentItem.status === 'ANSWERED' && !canEdit(currentItem)" class="question-answer">
            <p :class="currentItem.isCorrect ? 'correct-text' : 'wrong-text'">{{ currentItem.isCorrect ? t('question.correct') : t('question.incorrect') }}</p>
            <p v-if="currentItem.question.correctAnswers?.length"><strong>{{ t('question.correctAnswer') }}:</strong> {{ currentItem.question.correctAnswers.join(', ') }}</p>
            <MarkdownViewer v-if="currentItem.question.explanation" :value="currentItem.question.explanation" />
          </div>
          <button v-else-if="currentItem.status !== 'ANSWERED'" class="secondary" :disabled="saving || !canSubmit(currentItem)" @click="submitAnswer(currentItem)">{{ t('question.submitAnswer') }}</button>
        </template>

        <template v-else-if="currentItem.question.questionType === 'ESSAY'">
          <textarea
            v-model="userAnswers[currentItem.id]"
            rows="6"
            :placeholder="t('learn.writeAnswerBeforeRating')"
            :disabled="currentItem.status === 'ANSWERED' && !canEdit(currentItem)"
          ></textarea>
          <button
            v-if="!revealed.has(currentItem.id)"
            class="secondary"
            type="button"
            :disabled="!hasAnswerGuide(currentItem.question)"
            @click="toggleAnswer(currentItem)"
          >
            {{ t('question.showAnswerGuide') }}
          </button>
          <section v-if="revealed.has(currentItem.id)" class="answer-guide question-answer">
            <div v-if="currentItem.question.sampleAnswer || currentItem.question.answer">
              <h3>{{ t('question.sampleAnswer') }}</h3>
              <MarkdownViewer :value="currentItem.question.sampleAnswer || currentItem.question.answer" />
            </div>
            <div v-if="currentItem.question.keyPoints?.length">
              <h3>{{ t('question.keyPoints') }}</h3>
              <ul>
                <li v-for="point in currentItem.question.keyPoints" :key="point">{{ point }}</li>
              </ul>
            </div>
            <div v-if="currentItem.question.commonMistakes?.length">
              <h3>{{ t('question.commonMistakes') }}</h3>
              <ul>
                <li v-for="mistake in currentItem.question.commonMistakes" :key="mistake">{{ mistake }}</li>
              </ul>
            </div>
            <div v-if="currentItem.question.relatedTopics?.length">
              <h3>{{ t('question.relatedTopics') }}</h3>
              <ul>
                <li v-for="topic in currentItem.question.relatedTopics" :key="topic">{{ topic }}</li>
              </ul>
            </div>
            <div v-if="currentItem.question.interviewTips?.length">
              <h3>{{ t('question.interviewTips') }}</h3>
              <ul>
                <li v-for="tip in currentItem.question.interviewTips" :key="tip">{{ tip }}</li>
              </ul>
            </div>
          </section>
          <SelfAssessmentButtons
            v-if="revealed.has(currentItem.id) || currentItem.status === 'ANSWERED'"
            :selected="reviewResults[currentItem.id]"
            :disabled="saving || (currentItem.status === 'ANSWERED' && !canEdit(currentItem))"
            :ratings="essayRatings"
            @choose="chooseRating(currentItem, $event)"
          />
        </template>

        <template v-else>
          <button class="secondary" @click="toggleAnswer(currentItem)">{{ revealed.has(currentItem.id) ? t('review.hideAnswer') : t('review.showAnswer') }}</button>
          <MarkdownViewer v-if="revealed.has(currentItem.id)" class="question-answer" :value="currentItem.question.backText || currentItem.question.answer" />
          <MemoryRatingButtons
            v-if="revealed.has(currentItem.id)"
            :selected="reviewResults[currentItem.id]"
            :disabled="saving || (currentItem.status === 'ANSWERED' && !canEdit(currentItem))"
            @choose="chooseRating(currentItem, $event)"
          />
        </template>

        <div class="review-actions">
          <button v-if="currentItem.question.questionType === 'ESSAY' && currentItem.status !== 'ANSWERED'" class="secondary" :disabled="saving || currentItem.status === 'ARCHIVED'" @click="saveDraftNow(currentItem)">{{ t('learnSession.saveDraft') }}</button>
          <button v-if="currentItem.status === 'ANSWERED' && !canEdit(currentItem)" class="secondary" :disabled="saving" @click="editAnswer(currentItem)">{{ t('learnSession.editAnswer') }}</button>
          <button v-else-if="currentItem.status === 'ANSWERED' && canEdit(currentItem)" :disabled="saving || !canSubmit(currentItem) || currentItem.status === 'ARCHIVED'" @click="submitAnswer(currentItem)">
            {{ currentItem.status === 'ANSWERED' ? t('learnSession.saveChanges') : currentItem.status === 'SKIPPED' ? t('learnSession.answerNow') : t('question.submitAnswer') }}
          </button>
          <button class="secondary" :disabled="saving || currentItem.status === 'ANSWERED' || currentItem.status === 'ARCHIVED'" @click="skipCurrent">{{ t('common.skip') }}</button>
        </div>
      </article>
    </section>
  </main>
</template>
