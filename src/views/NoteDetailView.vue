<script setup>
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { deleteNote, getNote } from '../services/noteService';

const route = useRoute();
const router = useRouter();
const note = ref(null);
const loading = ref(true);
const error = ref('');

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

const html = computed(() => {
  if (!note.value?.content) return '';
  return escapeHtml(note.value.content).split(/\n{2,}/).map((block) => {
    if (block.startsWith('### ')) return `<h3>${block.slice(4)}</h3>`;
    if (block.startsWith('## ')) return `<h2>${block.slice(3)}</h2>`;
    if (block.startsWith('# ')) return `<h1>${block.slice(2)}</h1>`;
    return `<p>${block.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\n/g, '<br>')}</p>`;
  }).join('');
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    note.value = (await getNote(route.params.id)).data;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load note.';
  } finally {
    loading.value = false;
  }
}

async function remove() {
  if (!confirm(`Delete note "${note.value.title}"?`)) return;
  await deleteNote(note.value.id);
  router.replace({ name: 'notes' });
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'notes' }">Back to notes</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <template v-else-if="note">
      <header class="page-header">
        <div>
          <h1>{{ note.title }}</h1>
          <p>{{ note.topicTitle }} / {{ note.difficulty }} / Updated {{ new Date(note.updatedAt).toLocaleString() }}</p>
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
          <button class="secondary" @click="router.push({ name: 'note-edit', params: { id: note.id } })">Edit</button>
          <button class="danger" @click="remove">Delete</button>
        </div>
      </header>

      <section v-if="note.summary || note.sourceUrl" class="panel detail-grid">
        <div v-if="note.summary">
          <span class="field-label">Summary</span>
          <p>{{ note.summary }}</p>
        </div>
        <div v-if="note.sourceUrl">
          <span class="field-label">Source</span>
          <p><a :href="note.sourceUrl" target="_blank" rel="noreferrer">{{ note.sourceUrl }}</a></p>
        </div>
      </section>

      <article class="panel markdown-preview note-detail-body" v-html="html"></article>
    </template>
  </main>
</template>
