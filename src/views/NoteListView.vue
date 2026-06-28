<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import Pagination from '../components/Pagination.vue';
import { useI18n } from '../i18n';
import { listTags } from '../services/tagService';
import { listTopics } from '../services/topicService';
import { deleteNote, DIFFICULTIES, listNotes } from '../services/noteService';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const notes = ref([]);
const topics = ref([]);
const tags = ref([]);
const page = ref(0);
const totalPages = ref(0);
const loading = ref(false);
const error = ref('');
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
    notes.value = data.content || [];
    page.value = data.number || 0;
    totalPages.value = data.totalPages || 0;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load notes.';
  } finally {
    loading.value = false;
  }
}

async function loadTopics() {
  const { data } = await listTopics({ size: 100 });
  topics.value = data.content || [];
}

async function loadTags() {
  const { data } = await listTags({ size: 100 });
  tags.value = data.content || [];
}

async function remove(note) {
  if (!confirm(t('notes.deleteConfirm', { title: note.title }))) return;
  await deleteNote(note.id);
  await load(page.value);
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
        <option v-for="difficulty in DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
      </select>
      <select v-model="filters.tagId">
        <option value="">{{ t('notes.allTags') }}</option>
        <option v-for="tag in tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
      </select>
      <button @click="applyFilters">{{ t('common.filter') }}</button>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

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
            <span class="difficulty" :class="`difficulty-${note.difficulty.toLowerCase()}`">{{ note.difficulty }}</span>
            <span>{{ new Date(note.updatedAt).toLocaleString() }}</span>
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
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">{{ t('common.edit') }}</button>
          <button class="danger" @click="remove(note)">{{ t('common.delete') }}</button>
        </div>
      </article>

      <Pagination :page="page" :total-pages="totalPages" @change="load" />
    </section>
  </main>
</template>
