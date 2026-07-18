<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import Pagination from '../components/Pagination.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import { errorMessage, pageItems, pageNumber } from '../api';
import { useI18n } from '../i18n';
import { listTags } from '../services/tagService';
import { listTopics } from '../services/topicService';
import { deleteNote, DIFFICULTIES, listNotes } from '../services/noteService';

const route = useRoute();
const router = useRouter();
const { t, formatDateTime } = useI18n();
const notes = ref([]);
const topics = ref([]);
const tags = ref([]);
const page = ref(0);
const totalPages = ref(0);
const loading = ref(false);
const error = ref('');
const pendingDelete = ref(null);
const deleting = ref(false);
const filters = reactive({ q: '', topicId: '', tagId: route.query.tagId || '', difficulty: '' });

async function load(nextPage = page.value) {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listNotes({
      page: nextPage,
      size: 10,
      q: filters.q,
      topicId: filters.topicId,
      tagId: filters.tagId,
      difficulty: filters.difficulty,
    });
    notes.value = pageItems(data);
    page.value = pageNumber(data);
    totalPages.value = data.totalPages || 0;
  } catch (e) {
    error.value = errorMessage(e, t('notes.cannotLoadList'));
  } finally {
    loading.value = false;
  }
}

async function loadTopics() {
  const { data } = await listTopics({ size: 100 });
  topics.value = pageItems(data);
}

async function loadTags() {
  const { data } = await listTags({ size: 100 });
  tags.value = pageItems(data);
}

async function remove(note) {
  pendingDelete.value = note;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteNote(pendingDelete.value.id);
    pendingDelete.value = null;
    await load(page.value);
  } catch (e) {
    error.value = errorMessage(e, 'Cannot delete note.');
  } finally {
    deleting.value = false;
  }
}

function quickNote() {
  router.push({ name: 'note-new', query: filters.topicId ? { topicId: filters.topicId } : {} });
}

function applyFilters() {
  load(0);
}

onMounted(async () => {
  await Promise.all([loadTopics(), loadTags(), load(0)]);
});
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('notes.title') }}</h1>
        <p>{{ t('notes.listSubtitle') }}</p>
      </div>
      <button @click="quickNote">{{ t('notes.quick') }}</button>
    </header>

    <section class="panel filters note-filters">
      <input v-model="filters.q" :placeholder="t('notes.search')" @keyup.enter="applyFilters" />
      <select v-model="filters.topicId">
        <option value="">{{ t('notes.allTopics') }}</option>
        <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
      </select>
      <select v-model="filters.difficulty">
        <option value="">{{ t('notes.allDifficulty') }}</option>
        <option v-for="difficulty in DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
      </select>
      <select v-model="filters.tagId">
        <option value="">{{ t('notes.allTags') }}</option>
        <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
      </select>
      <button @click="applyFilters">{{ t('common.filter') }}</button>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <SkeletonBlock v-if="loading" :rows="3" />

    <EmptyState
      v-else-if="notes.length === 0"
      :title="t('notes.noNotes')"
      :description="t('notes.noNotesDescription')"
    >
      <button @click="quickNote">{{ t('notes.quick') }}</button>
    </EmptyState>

    <section v-else class="note-list">
      <article v-for="note in notes" :key="note.id" class="note-card">
        <div>
          <RouterLink :to="{ name: 'note-detail', params: { id: note.id } }">
            <h2>{{ note.title }}</h2>
          </RouterLink>
          <MarkdownViewer class="markdown-compact note-card-preview" :value="note.summary || note.content" :fallback="t('notes.noSummary')" />
          <div class="topic-meta">
            <span>{{ note.topicTitle }}</span>
            <span class="difficulty" :class="`difficulty-${note.difficulty.toLowerCase()}`">{{ t(`enum.difficulty.${note.difficulty}`) }}</span>
            <span>{{ formatDateTime(note.updatedAt) }}</span>
          </div>
          <div v-if="note.tags?.length" class="tag-strip">
            <button
              v-for="tag in note.tags"
              :key="tag.id"
              class="tag-pill tag-filter"
              @click="filters.tagId = tag.id; applyFilters()"
            >
              {{ tag.name }}
            </button>
          </div>
        </div>
        <div class="topic-actions">
          <button class="danger" @click="remove(note)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">{{ t('common.edit') }}</button>
        </div>
      </article>

      <Pagination :page="page" :total-pages="totalPages" @change="load" />
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete ? t('notes.deleteConfirm', { title: pendingDelete.title }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>
