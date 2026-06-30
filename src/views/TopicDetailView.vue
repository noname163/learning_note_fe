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
const { t } = useI18n();
const topic = ref(null);
const loading = ref(true);
const editing = ref(false);
const submitting = ref(false);
const error = ref('');
const confirmDelete = ref(false);
const deleting = ref(false);
const activeTab = ref('Overview');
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
    error.value = errorMessage(e, 'Cannot load topic.');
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
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || 'Cannot update topic.';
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
    questionError.value = errorMessage(e, 'Cannot load topic questions.');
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
    questionError.value = errorMessage(e, 'Cannot save question.');
  }
}

async function archiveTopicQuestion(question) {
  try {
    await archiveQuestion(question.id);
    await loadQuestions();
  } catch (e) {
    questionError.value = errorMessage(e, 'Cannot archive question.');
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
    error.value = errorMessage(e, 'Cannot delete topic.');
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
          <p>Topic #{{ topic.id }}</p>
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
        <button v-for="tab in ['Overview', 'Notes', 'Questions', 'Learn', 'Progress']" :key="tab" :class="{ secondary: activeTab !== tab }" @click="activeTab = tab">{{ tab }}</button>
      </nav>

      <section v-if="!editing && activeTab === 'Overview'" class="panel detail-grid">
        <div>
          <span class="field-label">{{ t('topics.description') }}</span>
          <MarkdownViewer :value="topic.description" :fallback="t('topics.noDescription') " />
        </div>
        <div>
          <span class="field-label">{{ t('topics.priority') }}</span>
          <p><span class="priority" :class="`priority-${topic.priority.toLowerCase()}`">{{ topic.priority }}</span></p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.status') }}</span>
          <p><StatusBadge :status="topic.status" /></p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.targetDate') }}</span>
          <p>{{ topic.targetDate || t('topics.notSet') }}</p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.createdAt') }}</span>
          <p>{{ new Date(topic.createdAt).toLocaleString() }}</p>
        </div>
        <div>
          <span class="field-label">{{ t('topics.updatedAt') }}</span>
          <p>{{ new Date(topic.updatedAt).toLocaleString() }}</p>
        </div>
      </section>

      <section v-if="activeTab === 'Questions'" class="panel">
        <div class="section-header">
          <div>
            <h2>Questions</h2>
            <p>{{ questions.length }} questions in this topic</p>
          </div>
          <div class="topic-actions">
            <button class="secondary" @click="importModalOpen = true">Import Questions</button>
            <button @click="createTopicQuestion">Create question</button>
          </div>
        </div>
        <p v-if="questionError" class="error">{{ questionError }}</p>
        <section v-if="!questions.length" class="empty-state compact">
          <p>No questions in this topic yet.</p>
        </section>
        <section v-else class="question-list compact">
          <article v-for="question in questions" :key="question.id" class="question-card">
            <div class="question-card-header">
              <div>
                <MarkdownViewer class="question-title-preview" :value="prompt(question)" />
                <p>{{ question.questionType.replace('_', ' ') }} / {{ question.reviewStatus }}</p>
              </div>
              <span :class="['difficulty', `difficulty-${question.difficulty.toLowerCase()}`]">{{ question.difficulty }}</span>
            </div>
            <div class="review-actions">
              <button class="secondary" @click="editTopicQuestion(question)">Edit</button>
              <button class="danger" @click="archiveTopicQuestion(question)">Archive</button>
            </div>
          </article>
        </section>
      </section>

      <section v-if="activeTab === 'Notes'" class="panel">
        <RouterLink :to="{ name: 'notes', query: { topicId: topic.id } }">Open notes for this topic</RouterLink>
      </section>

      <section v-if="activeTab === 'Learn'" class="panel">
        <div class="section-header">
          <div>
            <h2>Learn this topic</h2>
            <p>Start review or practice sessions scoped to this topic.</p>
          </div>
          <div class="topic-actions">
            <RouterLink class="button-link secondary-link" :to="{ name: 'learn', query: { topicId: topic.id } }">Review Today</RouterLink>
            <RouterLink class="button-link" :to="{ name: 'learn', query: { topicId: topic.id, tab: 'PRACTICE' } }">Practice</RouterLink>
          </div>
        </div>
      </section>

      <section v-if="activeTab === 'Progress'" class="panel">
        <p>{{ questions.length }} total questions. Dashboard progress metrics use active review logs.</p>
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
