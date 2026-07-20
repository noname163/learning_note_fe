<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionImportModal from '../components/QuestionImportModal.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import { deleteNote, exportNoteMarkdown, getNote } from '../services/noteService';
import { QUESTION_DIFFICULTIES, QUESTION_TYPES, createQuestion, deleteQuestion, listQuestions, reviewQuestion, updateQuestion } from '../services/questionService';

const route = useRoute();
const router = useRouter();
const { t, formatDate, formatDateTime } = useI18n();
const note = ref(null);
const questions = ref([]);
const loading = ref(true);
const questionsLoading = ref(false);
const error = ref('');
const questionError = ref('');
const exportError = ref('');
const exportingMarkdown = ref(false);
const revealed = ref(new Set());
const savingQuestionId = ref(null);
const editingQuestionId = ref(null);
const importModalOpen = ref(false);
const pendingDelete = ref(null);
const deleting = ref(false);
const emptyQuestionForm = () => ({
  questionType: 'FLASHCARD',
  questionText: '',
  answer: '',
  options: ['', ''],
  correctAnswer: '',
  sampleAnswer: '',
  explanation: '',
  gradingCriteria: [''],
  keyPoints: [''],
  commonMistakes: [''],
  relatedTopics: [''],
  interviewTips: [''],
  frontText: '',
  backText: '',
  hint: '',
  difficulty: 'MEDIUM',
});
const questionForm = ref(emptyQuestionForm());

async function load() {
  loading.value = true;
  error.value = '';
  try {
    note.value = (await getNote(route.params.id)).data;
    await loadQuestions();
  } catch (e) {
    error.value = errorMessage(e, t('notes.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

async function loadQuestions() {
  questionsLoading.value = true;
  questionError.value = '';
  try {
    questions.value = (await listQuestions({ noteId: route.params.id })).data;
  } catch (e) {
    questionError.value = errorMessage(e, t('notes.cannotLoadQuestions'));
  } finally {
    questionsLoading.value = false;
  }
}

function toggleAnswer(id) {
  const next = new Set(revealed.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  revealed.value = next;
}

async function addQuestion() {
  questionError.value = '';
  const validationError = validateQuestionForm();
  if (validationError) {
    questionError.value = validationError;
    return;
  }
  try {
    const payload = buildPayload();
    if (editingQuestionId.value) {
      const updated = (await updateQuestion(editingQuestionId.value, payload)).data;
      questions.value = questions.value.map((item) => (item.id === updated.id ? updated : item));
      editingQuestionId.value = null;
    } else {
      const created = (await createQuestion(payload)).data;
      questions.value = [created, ...questions.value];
    }
    questionForm.value = emptyQuestionForm();
  } catch (e) {
    questionError.value = e.response?.data?.message || t('notes.cannotCreateQuestion');
  }
}

async function afterQuestionImport() {
  await loadQuestions();
}

function buildPayload() {
  return {
    topicId: note.value.topicId,
    noteId: note.value.id,
    referenceNoteId: note.value.id,
    questionType: questionForm.value.questionType,
    questionText: questionForm.value.questionText,
    answer: questionForm.value.answer,
    options: cleanList(questionForm.value.options),
    correctAnswer: questionForm.value.correctAnswer,
    sampleAnswer: questionForm.value.sampleAnswer,
    explanation: questionForm.value.explanation,
    gradingCriteria: cleanList(questionForm.value.gradingCriteria),
    keyPoints: cleanList(questionForm.value.keyPoints),
    commonMistakes: cleanList(questionForm.value.commonMistakes),
    relatedTopics: cleanList(questionForm.value.relatedTopics),
    interviewTips: cleanList(questionForm.value.interviewTips),
    frontText: questionForm.value.frontText,
    backText: questionForm.value.backText,
    hint: questionForm.value.hint,
    difficulty: questionForm.value.difficulty,
  };
}

function validateQuestionForm() {
  if (questionForm.value.questionType === 'MULTIPLE_CHOICE') {
    const options = cleanList(questionForm.value.options);
    if (!questionForm.value.questionText.trim()) return t('question.textRequired');
    if (options.length < 2) return t('question.twoOptionsRequired');
    if (!questionForm.value.correctAnswer.trim()) return t('question.correctAnswerRequired');
    if (!options.includes(questionForm.value.correctAnswer.trim())) return t('question.correctAnswerMustMatchOption');
  }
  if (questionForm.value.questionType === 'ESSAY' && !questionForm.value.questionText.trim()) {
    return t('question.textRequired');
  }
  if (questionForm.value.questionType === 'FLASHCARD') {
    if (!questionForm.value.frontText.trim()) return t('question.frontTextRequired');
    if (!questionForm.value.backText.trim()) return t('question.backTextRequired');
  }
  return '';
}

function cleanList(values) {
  return values.map((value) => value.trim()).filter(Boolean);
}

function addOption() {
  questionForm.value.options.push('');
}

function removeOption(index) {
  if (questionForm.value.options.length > 2) questionForm.value.options.splice(index, 1);
}

function addListItem(field) {
  questionForm.value[field].push('');
}

function removeListItem(field, index) {
  if (questionForm.value[field].length > 1) questionForm.value[field].splice(index, 1);
}

function editQuestion(question) {
  editingQuestionId.value = question.id;
  questionForm.value = {
    questionType: question.questionType || 'FLASHCARD',
    questionText: question.questionText || '',
    answer: question.answer || '',
    options: question.options?.length ? [...question.options] : ['', ''],
    correctAnswer: question.correctAnswer || '',
    sampleAnswer: question.sampleAnswer || '',
    explanation: question.explanation || '',
    gradingCriteria: question.gradingCriteria?.length ? [...question.gradingCriteria] : [''],
    keyPoints: question.keyPoints?.length ? [...question.keyPoints] : question.gradingCriteria?.length ? [...question.gradingCriteria] : [''],
    commonMistakes: question.commonMistakes?.length ? [...question.commonMistakes] : [''],
    relatedTopics: question.relatedTopics?.length ? [...question.relatedTopics] : [''],
    interviewTips: question.interviewTips?.length ? [...question.interviewTips] : [''],
    frontText: question.frontText || '',
    backText: question.backText || '',
    hint: question.hint || '',
    difficulty: question.difficulty || 'MEDIUM',
  };
}

function cancelEditQuestion() {
  editingQuestionId.value = null;
  questionForm.value = emptyQuestionForm();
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

async function submitReview(question, rating) {
  savingQuestionId.value = question.id;
  questionError.value = '';
  try {
    const updated = (await reviewQuestion(question.id, rating)).data;
    questions.value = questions.value.map((item) => (item.id === updated.id ? updated : item));
  } catch (e) {
    questionError.value = e.response?.data?.message || t('notes.cannotReviewQuestion');
  } finally {
    savingQuestionId.value = null;
  }
}

async function removeQuestion(question) {
  pendingDelete.value = { type: 'question', item: question };
}

async function remove() {
  pendingDelete.value = { type: 'note', item: note.value };
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    if (pendingDelete.value.type === 'question') {
      await deleteQuestion(pendingDelete.value.item.id);
      questions.value = questions.value.filter((item) => item.id !== pendingDelete.value.item.id);
    } else {
      await deleteNote(pendingDelete.value.item.id);
      router.replace({ name: 'notes' });
    }
    pendingDelete.value = null;
  } catch (e) {
    error.value = errorMessage(e, t('notes.cannotDeleteItem'));
  } finally {
    deleting.value = false;
  }
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function safeFilename(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'note';
}

async function downloadMarkdown() {
  exportingMarkdown.value = true;
  exportError.value = '';
  try {
    const response = await exportNoteMarkdown(note.value.id);
    downloadBlob(response.data, `${safeFilename(note.value.title)}.md`);
  } catch (e) {
    exportError.value = e.response?.data?.message || t('notes.cannotExportMarkdown');
  } finally {
    exportingMarkdown.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'notes' }">{{ t('notes.back') }}</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <SkeletonBlock v-if="loading" :rows="2" />

    <template v-else-if="note">
      <header class="page-header">
        <div>
          <h1>{{ note.title }}</h1>
          <p>{{ note.topicTitle }} / {{ t(`enum.difficulty.${note.difficulty}`) }} / {{ t('notes.updated') }} {{ formatDateTime(note.updatedAt) }}</p>
          <div v-if="note.tags?.length" class="tag-strip">
            <RouterLink
              v-for="tag in note.tags"
              :key="tag.id"
              class="tag-pill"
              :to="{ name: 'notes', query: { tagId: tag.id } }"
            >
              {{ tag.name }}
            </RouterLink>
          </div>
        </div>
        <div class="topic-actions">
          <button class="danger" @click="remove">{{ t('common.delete') }}</button>
          <button class="secondary" :disabled="exportingMarkdown" @click="downloadMarkdown">{{ t('notes.exportMarkdown') }}</button>
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">{{ t('common.edit') }}</button>
        </div>
      </header>
      <p v-if="exportError" class="error">{{ exportError }}</p>

      <section v-if="note.summary || note.sourceUrl" class="panel detail-grid">
        <div v-if="note.summary">
          <span class="field-label">{{ t('notes.summary') }}</span>
          <MarkdownViewer :value="note.summary" :editor-type="note.summaryEditorType || 'MARKDOWN'" />
        </div>
        <div v-if="note.sourceUrl">
          <span class="field-label">{{ t('notes.source') }}</span>
          <p><a :href="note.sourceUrl" target="_blank" rel="noreferrer">{{ note.sourceUrl }}</a></p>
        </div>
      </section>

      <article class="panel note-detail-body">
        <MarkdownViewer :value="note.content" :editor-type="note.contentEditorType || 'MARKDOWN'" :fallback="t('notes.noContent')" />
      </article>

      <section class="panel note-questions">
        <div class="section-header">
          <div>
            <h2>{{ t('notes.questions') }}</h2>
            <p>{{ t('notes.questionsSubtitle') }}</p>
          </div>
          <div class="topic-actions">
            <button class="secondary" @click="importModalOpen = true">{{ t('question.importQuestions') }}</button>
            <RouterLink :to="{ name: 'review-today' }">{{ t('notes.reviewToday') }}</RouterLink>
          </div>
        </div>

        <p v-if="questionError" class="error">{{ questionError }}</p>

        <form class="question-form" @submit.prevent="addQuestion">
          <label>
            {{ t('question.type') }}
            <select v-model="questionForm.questionType">
              <option v-for="type in QUESTION_TYPES" :key="type" :value="type">{{ t(`enum.questionType.${type}`) }}</option>
            </select>
          </label>

          <template v-if="questionForm.questionType === 'MULTIPLE_CHOICE'">
            <label class="wide">
              {{ t('notes.question') }}
              <MarkdownEditor v-model="questionForm.questionText" height="130px" />
            </label>
            <div class="wide dynamic-list">
              <span class="field-label">{{ t('question.options') }}</span>
              <div v-for="(_, index) in questionForm.options" :key="index" class="inline-row">
                <button type="button" class="danger ghost" :disabled="questionForm.options.length <= 2" @click="removeOption(index)">{{ t('question.remove') }}</button>
                <input v-model="questionForm.options[index]" :placeholder="t('question.optionPlaceholder', { number: index + 1 })" />
              </div>
              <button type="button" class="secondary" @click="addOption">{{ t('question.addOption') }}</button>
            </div>
            <label>
              {{ t('question.correctAnswer') }}
              <select v-model="questionForm.correctAnswer">
                <option value="">{{ t('question.selectAnswer') }}</option>
                <option v-for="option in cleanList(questionForm.options)" :key="option" :value="option">{{ option }}</option>
              </select>
            </label>
            <label class="wide">
              {{ t('question.explanation') }}
              <MarkdownEditor v-model="questionForm.explanation" height="120px" />
            </label>
          </template>

          <template v-else-if="questionForm.questionType === 'ESSAY'">
            <label class="wide">
              {{ t('notes.question') }}
              <MarkdownEditor v-model="questionForm.questionText" height="130px" />
            </label>
            <label class="wide">
              {{ t('question.sampleAnswer') }}
              <MarkdownEditor v-model="questionForm.sampleAnswer" height="150px" />
            </label>
            <div class="wide dynamic-list">
              <span class="field-label">{{ t('question.keyPoints') }}</span>
              <div v-for="(_, index) in questionForm.keyPoints" :key="index" class="inline-row">
                <button type="button" class="danger ghost" :disabled="questionForm.keyPoints.length <= 1" @click="removeListItem('keyPoints', index)">{{ t('question.remove') }}</button>
                <input v-model="questionForm.keyPoints[index]" :placeholder="t('question.keyPointExample')" />
              </div>
              <button type="button" class="secondary" @click="addListItem('keyPoints')">{{ t('question.addKeyPoint') }}</button>
            </div>
            <div class="wide dynamic-list">
              <span class="field-label">{{ t('question.commonMistakes') }}</span>
              <div v-for="(_, index) in questionForm.commonMistakes" :key="index" class="inline-row">
                <button type="button" class="danger ghost" :disabled="questionForm.commonMistakes.length <= 1" @click="removeListItem('commonMistakes', index)">{{ t('question.remove') }}</button>
                <input v-model="questionForm.commonMistakes[index]" :placeholder="t('question.commonMistakeExample')" />
              </div>
              <button type="button" class="secondary" @click="addListItem('commonMistakes')">{{ t('question.addMistake') }}</button>
            </div>
            <div class="wide dynamic-list">
              <span class="field-label">{{ t('question.relatedTopics') }}</span>
              <div v-for="(_, index) in questionForm.relatedTopics" :key="index" class="inline-row">
                <button type="button" class="danger ghost" :disabled="questionForm.relatedTopics.length <= 1" @click="removeListItem('relatedTopics', index)">{{ t('question.remove') }}</button>
                <input v-model="questionForm.relatedTopics[index]" :placeholder="t('question.relatedTopicExample')" />
              </div>
              <button type="button" class="secondary" @click="addListItem('relatedTopics')">{{ t('question.addTopic') }}</button>
            </div>
            <div class="wide dynamic-list">
              <span class="field-label">{{ t('question.interviewTips') }}</span>
              <div v-for="(_, index) in questionForm.interviewTips" :key="index" class="inline-row">
                <button type="button" class="danger ghost" :disabled="questionForm.interviewTips.length <= 1" @click="removeListItem('interviewTips', index)">{{ t('question.remove') }}</button>
                <input v-model="questionForm.interviewTips[index]" :placeholder="t('question.interviewTipExample')" />
              </div>
              <button type="button" class="secondary" @click="addListItem('interviewTips')">{{ t('question.addTip') }}</button>
            </div>
          </template>

          <template v-else>
            <label class="wide">
              {{ t('question.frontText') }}
              <MarkdownEditor v-model="questionForm.frontText" height="130px" />
            </label>
            <label class="wide">
              {{ t('question.backText') }}
              <MarkdownEditor v-model="questionForm.backText" height="150px" />
            </label>
          </template>

          <label class="wide">
            {{ t('notes.hint') }}
            <input v-model="questionForm.hint" />
          </label>
          <label>
            {{ t('notes.difficulty') }}
            <select v-model="questionForm.difficulty">
              <option v-for="difficulty in QUESTION_DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
            </select>
          </label>
          <div class="form-actions">
            <button>{{ editingQuestionId ? t('common.save') : t('common.createQuestion') }}</button>
            <button v-if="editingQuestionId" type="button" class="secondary" @click="cancelEditQuestion">{{ t('common.cancelEdit') }}</button>
          </div>
        </form>

        <p v-if="questionsLoading">{{ t('notes.loadingQuestions') }}</p>
        <section v-else-if="!questions.length" class="empty-state compact">
          <p>{{ t('notes.noQuestions') }}</p>
        </section>
        <section v-else class="question-list compact">
          <article v-for="question in questions" :key="question.id" class="question-card">
            <div class="question-card-header">
              <div>
                <MarkdownViewer class="question-title-preview" :value="questionPrompt(question)" />
                <p>{{ t(`enum.questionType.${question.questionType}`) }} / {{ t('notes.nextReview') }} {{ formatDate(`${question.nextReviewDate}T00:00:00`) }} / {{ t('notes.reviewedTimes', { count: question.reviewCount }) }}</p>
              </div>
              <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${question.difficulty}`) }}</span>
            </div>
            <div v-if="question.questionType === 'MULTIPLE_CHOICE'" class="option-list">
              <span v-for="option in question.options" :key="option" :class="{ correct: option === question.correctAnswer }">{{ option }}</span>
            </div>
            <p v-if="question.hint" class="question-hint"><span class="field-label">{{ t('notes.hint') }}</span>{{ question.hint }}</p>
            <button class="secondary" @click="toggleAnswer(question.id)">
              {{ revealed.has(question.id) ? t('review.hideAnswer') : t('review.showAnswer') }}
            </button>
            <div v-if="revealed.has(question.id)" class="question-answer">
              <MarkdownViewer v-if="question.questionType === 'FLASHCARD'" :value="question.backText" />
              <template v-else-if="question.questionType === 'MULTIPLE_CHOICE'">
                <p><b>{{ t('question.correctAnswer') }}:</b> {{ question.correctAnswer }}</p>
                <MarkdownViewer v-if="question.explanation" :value="question.explanation" />
              </template>
              <template v-else>
                <section v-if="hasAnswerGuide(question)" class="answer-guide">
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
            </div>
            <div class="review-actions">
              <button class="danger ghost" @click="removeQuestion(question)">{{ t('common.delete') }}</button>
              <button class="danger" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'AGAIN')">{{ t('rating.again') }}</button>
              <button class="secondary" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'HARD')">{{ t('rating.hard') }}</button>
              <button :disabled="savingQuestionId === question.id" @click="submitReview(question, 'GOOD')">{{ t('rating.good') }}</button>
              <button class="success" :disabled="savingQuestionId === question.id" @click="submitReview(question, 'EASY')">{{ t('rating.easy') }}</button>
              <button class="secondary" @click="editQuestion(question)">{{ t('common.edit') }}</button>
            </div>
          </article>
        </section>
      </section>
    </template>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete?.type === 'question' ? t('notes.deleteQuestionConfirm') : (pendingDelete ? t('notes.deleteConfirm', { title: pendingDelete.item.title }) : '')"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
    <QuestionImportModal
      :open="importModalOpen"
      :topic-id="note?.topicId"
      :note-id="note?.id"
      :reference-note-id="note?.id"
      @close="importModalOpen = false"
      @imported="afterQuestionImport"
    />
  </main>
</template>
