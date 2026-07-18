<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import QuestionFormModal from '../components/QuestionFormModal.vue';
import QuestionImportModal from '../components/QuestionImportModal.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import StatusBadge from '../components/StatusBadge.vue';
import TopicForm from '../components/TopicForm.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import { deleteTopic, getTopic, updateTopic } from '../services/topicService';
import { archiveQuestion, createQuestion, listQuestions, updateQuestion } from '../services/questionService';

const route = useRoute();
const router = useRouter();
const { t, formatDate, formatDateTime, formatNumber } = useI18n();
const topic = ref(null);
const loading = ref(true);
const editing = ref(false);
const submitting = ref(false);
const error = ref('');
const confirmDelete = ref(false);
const deleting = ref(false);
const activeTab = ref('overview');
const questions = ref([]);
const questionError = ref('');
const questionModalOpen = ref(false);
const importModalOpen = ref(false);
const editingQuestion = ref(null);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    topic.value = (await getTopic(route.params.id)).data;
    await loadQuestions();
  } catch (e) {
    error.value = errorMessage(e, t('topics.cannotLoadOne'));
  } finally {
    loading.value = false;
  }
}

async function save(payload) {
  submitting.value = true;
  error.value = '';
  try {
    topic.value = (await updateTopic(topic.value.id, payload)).data;
    editing.value = false;
  } catch (e) {
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || t('topics.cannotUpdate');
  } finally {
    submitting.value = false;
  }
}

async function remove() {
  confirmDelete.value = true;
}

async function loadQuestions() {
  questionError.value = '';
  try {
    questions.value = (await listQuestions({ topicId: route.params.id, topicScoped: true })).data;
  } catch (e) {
    questionError.value = errorMessage(e, t('topics.cannotLoadQuestions'));
  }
}

function prompt(question) {
  return question.questionType === 'FLASHCARD' ? question.frontText || question.questionText : question.questionText;
}

function createTopicQuestion() {
  editingQuestion.value = null;
  questionModalOpen.value = true;
}

function editTopicQuestion(question) {
  editingQuestion.value = question;
  questionModalOpen.value = true;
}

async function saveTopicQuestion(payload) {
  questionError.value = '';
  try {
    if (editingQuestion.value) await updateQuestion(editingQuestion.value.id, payload);
    else await createQuestion({ ...payload, topicId: topic.value.id, sourceType: 'TOPIC', noteId: null });
    questionModalOpen.value = false;
    await loadQuestions();
  } catch (e) {
    questionError.value = errorMessage(e, t('topics.cannotSaveQuestion'));
  }
}

async function archiveTopicQuestion(question) {
  try {
    await archiveQuestion(question.id);
    await loadQuestions();
  } catch (e) {
    questionError.value = errorMessage(e, t('topics.cannotArchiveQuestion'));
  }
}

async function afterQuestionImport() {
  await loadQuestions();
}

async function confirmRemove() {
  deleting.value = true;
  try {
    await deleteTopic(topic.value.id);
    router.replace({ name: 'topics' });
  } catch (e) {
    error.value = errorMessage(e, t('topics.cannotDelete'));
  } finally {
    deleting.value = false;
    confirmDelete.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'topics' }">{{ t('topics.back') }}</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <SkeletonBlock v-if="loading" :rows="2" />

    <template v-else-if="topic">
      <header class="page-header">
        <div>
          <h1>{{ topic.title }}</h1>
          <p>{{ t('topics.idLabel', { id: topic.id }) }}</p>
        </div>
        <div class="topic-actions">
          <button class="danger" @click="remove">{{ t('common.delete') }}</button>
          <button class="secondary" @click="editing = !editing">{{ editing ? t('common.closeForm') : t('common.edit') }}</button>
        </div>
      </header>

      <section v-if="editing" class="panel">
        <h2>{{ t('topics.update') }}</h2>
        <TopicForm :initial-value="topic" :submitting="submitting" @submit="save" @cancel="editing = false" />
      </section>

      <nav class="tabs">
        <button v-for="tab in ['overview', 'notes', 'questions', 'learn', 'progress']" :key="tab" :class="{ secondary: activeTab !== tab }" @click="activeTab = tab">{{ t(`topics.tabs.${tab}`) }}</button>
      </nav>

      <section v-if="!editing && activeTab === 'overview'" class="panel detail-grid">
        <div>
          <span class="field-label">{{ t('topics.description') }}</span>
          <MarkdownViewer :value="topic.description" :fallback="t('topics.noDescription') " />
        </div>
        <div>
          <span class="field-label">{{ t('topics.priority') }}</span>
          <p><span class="priority" :class="`priority-${topic.priority.toLowerCase()}`">{{ t(`enum.topicPriority.${topic.priority}`) }}</span></p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.status') }}</span>
          <p><StatusBadge :status="topic.status" /></p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.targetDate') }}</span>
          <p>{{ topic.targetDate ? formatDate(`${topic.targetDate}T00:00:00`) : t('topics.notSet') }}</p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.createdAt') }}</span>
          <p>{{ formatDateTime(topic.createdAt) }}</p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.updatedAt') }}</span>
          <p>{{ formatDateTime(topic.updatedAt) }}</p>
        </div>
      </section>

      <section v-if="activeTab === 'questions'" class="panel">
        <div class="section-header">
          <div>
            <h2>{{ t('notes.questions') }}</h2>
            <p>{{ t('topics.questionsInTopic', { count: formatNumber(questions.length) }) }}</p>
          </div>
          <div class="topic-actions">
            <button class="secondary" @click="importModalOpen = true">{{ t('question.importQuestions') }}</button>
            <button @click="createTopicQuestion">{{ t('common.createQuestion') }}</button>
          </div>
        </div>
        <p v-if="questionError" class="error">{{ questionError }}</p>
        <section v-if="!questions.length" class="empty-state compact">
          <p>{{ t('topics.noQuestionsInTopic') }}</p>
        </section>
        <section v-else class="question-list compact">
          <article v-for="question in questions" :key="question.id" class="question-card">
            <div class="question-card-header">
              <div>
                <MarkdownViewer class="question-title-preview" :value="prompt(question)" />
                <p>{{ t(`enum.questionType.${question.questionType}`) }} / {{ t(`enum.reviewStatus.${question.reviewStatus}`) }}</p>
              </div>
              <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ t(`enum.difficulty.${question.difficulty}`) }}</span>
            </div>
            <div class="review-actions">
              <button class="secondary" @click="editTopicQuestion(question)">{{ t('common.edit') }}</button>
              <button class="danger" @click="archiveTopicQuestion(question)">{{ t('common.archive') }}</button>
            </div>
          </article>
        </section>
      </section>

      <section v-if="activeTab === 'notes'" class="panel">
        <RouterLink :to="{ name: 'notes', query: { topicId: topic.id } }">{{ t('topics.openNotesForTopic') }}</RouterLink>
      </section>

      <section v-if="activeTab === 'learn'" class="panel">
        <div class="section-header">
          <div>
            <h2>{{ t('topics.learnThisTopic') }}</h2>
            <p>{{ t('topics.learnThisTopicDescription') }}</p>
          </div>
          <div class="topic-actions">
            <RouterLink class="button-link secondary-link" :to="{ name: 'learn', query: { topicId: topic.id } }">{{ t('review.title') }}</RouterLink>
            <RouterLink class="button-link" :to="{ name: 'learn', query: { topicId: topic.id, tab: 'PRACTICE' } }">{{ t('learn.practice') }}</RouterLink>
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'progress'" class="panel">
        <p>{{ t('topics.progressQuestionSummary', { count: formatNumber(questions.length) }) }}</p>
      </section>
    </template>

    <ConfirmDialog
      :open="confirmDelete"
      :title="t('common.delete')"
      :message="topic ? t('topics.deleteConfirm', { title: topic.title }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="confirmDelete = false"
      @confirm="confirmRemove"
    />
    <QuestionFormModal
      :open="questionModalOpen"
      :initial-value="editingQuestion"
      :topic-id="topic?.id"
      :require-topic-select="false"
      @cancel="questionModalOpen = false"
      @submit="saveTopicQuestion"
    />
    <QuestionImportModal
      :open="importModalOpen"
      :topic-id="topic?.id"
      :topic-scoped="true"
      @close="importModalOpen = false"
      @imported="afterQuestionImport"
    />
  </main>
</template>

