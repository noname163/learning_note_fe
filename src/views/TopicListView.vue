<script setup>
import { onMounted, reactive, ref } from 'vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import { useRouter } from 'vue-router';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import Pagination from '../components/Pagination.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import { errorMessage, pageItems, pageNumber } from '../api';
import StatusBadge from '../components/StatusBadge.vue';
import TopicForm from '../components/TopicForm.vue';
import TemplateSelectorModal from '../components/TemplateSelectorModal.vue';
import { useI18n } from '../i18n';
import { createTopic, deleteTopic, listTopics, PRIORITIES, STATUSES } from '../services/topicService';
import { createNote } from '../services/noteService';

const router = useRouter();
const { t } = useI18n();
const topics = ref([]);
const page = ref(0);
const totalPages = ref(0);
const loading = ref(false);
const submitting = ref(false);
const error = ref('');
const showCreate = ref(false);
const showTemplates = ref(false);
const topicPrefill = ref(null);
const pendingDelete = ref(null);
const deleting = ref(false);
const filters = reactive({ q: '', priority: '', status: '' });

async function load(nextPage = page.value) {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listTopics({
      page: nextPage,
      size: 10,
      q: filters.q || undefined,
      priority: filters.priority || undefined,
      status: filters.status || undefined,
    });
    topics.value = pageItems(data);
    page.value = pageNumber(data);
    totalPages.value = data.totalPages || 0;
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load topics.');
  } finally {
    loading.value = false;
  }
}

async function create(payload) {
  submitting.value = true;
  error.value = '';
  try {
    const { suggestedNotes = [], ...topicPayload } = payload;
    const { data: createdTopic } = await createTopic(topicPayload);
    await Promise.all(suggestedNotes.map((title) => createNote({ topicId: createdTopic.id, title, content: '', summary: '', difficulty: 'MEDIUM', sourceUrl: '', tags: [] })));
    showCreate.value = false;
    await load(0);
  } catch (e) {
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || 'Cannot create topic.';
  } finally {
    submitting.value = false;
  }
}

async function remove(topic) {
  pendingDelete.value = topic;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteTopic(pendingDelete.value.id);
    pendingDelete.value = null;
    await load(page.value);
  } catch (e) {
    error.value = errorMessage(e, 'Cannot delete topic.');
  } finally {
    deleting.value = false;
  }
}

function applyFilters() {
  load(0);
}

function applyTemplate(result) {
  const defaults = result.defaultValues || {};
  topicPrefill.value = { templateId: result.templateId, title: result.title || '', description: result.content || '', priority: defaults.priority || 'MEDIUM', status: defaults.status || 'NOT_STARTED', suggestedSubtopics: defaults.suggestedSubtopics || [] };
  showCreate.value = true;
}

onMounted(() => load(0));
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('topics.title') }}</h1>
        <p>{{ t('topics.subtitle') }}</p>
      </div>
      <button @click="showTemplates = true">{{ t('topics.create') }}</button>
    </header>

    <section class="panel filters" @submit.prevent>
      <input v-model="filters.q" :placeholder="t('topics.search')" @keyup.enter="applyFilters" />
      <select v-model="filters.priority">
        <option value="">{{ t('topics.allPriority') }}</option>
        <option v-for="priority in PRIORITIES" :key="priority" :value="priority">{{ priority }}</option>
      </select>
      <select v-model="filters.status">
        <option value="">{{ t('topics.allStatus') }}</option>
        <option v-for="status in STATUSES" :key="status" :value="status">{{ status }}</option>
      </select>
      <button @click="applyFilters">{{ t('common.filter') }}</button>
    </section>

    <section v-if="showCreate" class="panel">
      <h2>{{ t('topics.createNew') }}</h2>
      <TopicForm :initial-value="topicPrefill" :submitting="submitting" @submit="create" @cancel="showCreate = false" />
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <SkeletonBlock v-if="loading" :rows="3" />

    <EmptyState
      v-else-if="topics.length === 0"
      :title="t('topics.noTopics')"
      :description="t('topics.noTopicsDescription')"
    >
      <button @click="showTemplates = true">{{ t('topics.create') }}</button>
    </EmptyState>

    <section v-else class="topic-list">
      <article v-for="topic in topics" :key="topic.id" class="topic-card">
        <div>
          <RouterLink :to="{ name: 'topic-detail', params: { id: topic.id } }">
            <h2>{{ topic.title }}</h2>
          </RouterLink>
          <MarkdownViewer class="markdown-compact" :value="topic.description" :fallback="t('topics.noDescription')" />
          <div class="topic-meta">
            <span class="priority" :class="`priority-${topic.priority.toLowerCase()}`">{{ topic.priority }}</span>
            <StatusBadge :status="topic.status" />
            <span v-if="topic.targetDate">{{ t('topics.target') }}: {{ topic.targetDate }}</span>
          </div>
        </div>
        <div class="topic-actions">
          <button class="danger" @click="remove(topic)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="router.push({ name: 'topic-detail', params: { id: topic.id } })">{{ t('common.view') }}</button>
        </div>
      </article>

      <Pagination :page="page" :total-pages="totalPages" @change="load" />
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete ? t('topics.deleteConfirm', { title: pendingDelete.title }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
    <TemplateSelectorModal :open="showTemplates" template-type="TOPIC" @close="showTemplates=false" @apply="applyTemplate" />
  </main>
</template>
