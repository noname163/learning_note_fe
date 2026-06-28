<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import TagInput from '../components/TagInput.vue';
import { listTags } from '../services/tagService';
import { listTopics } from '../services/topicService';
import { createNote, DIFFICULTIES, getNote, NOTE_TEMPLATE, updateNote } from '../services/noteService';

const route = useRoute();
const router = useRouter();
const isNew = computed(() => route.name === 'note-new');
const topics = ref([]);
const tags = ref([]);
const loading = ref(false);
const submitting = ref(false);
const error = ref('');
const form = reactive({
  topicId: '',
  title: '',
  content: NOTE_TEMPLATE,
  summary: '',
  difficulty: 'MEDIUM',
  sourceUrl: '',
  tags: [],
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const topicResponse = await listTopics({ size: 100 });
    const tagResponse = await listTags({ size: 100 });
    topics.value = topicResponse.data.content || [];
    tags.value = tagResponse.data.content || [];
    if (isNew.value) {
      form.topicId = route.query.topicId || topics.value[0]?.id || '';
      return;
    }
    const { data } = await getNote(route.params.id);
    Object.assign(form, {
      topicId: data.topicId,
      title: data.title,
      content: data.content || '',
      summary: data.summary || '',
      difficulty: data.difficulty || 'MEDIUM',
      sourceUrl: data.sourceUrl || '',
      tags: (data.tags || []).map((tag) => tag.name),
    });
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load note editor.';
  } finally {
    loading.value = false;
  }
}

async function save() {
  submitting.value = true;
  error.value = '';
  try {
    const payload = {
      topicId: Number(form.topicId),
      title: form.title,
      content: form.content,
      summary: form.summary,
      difficulty: form.difficulty,
      sourceUrl: form.sourceUrl,
      tags: form.tags,
    };
    const { data } = isNew.value ? await createNote(payload) : await updateNote(route.params.id, payload);
    router.replace({ name: 'note-detail', params: { id: data.id } });
  } catch (e) {
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || 'Cannot save note.';
  } finally {
    submitting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'notes' }">Back to notes</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <template v-else>
      <header class="page-header">
        <div>
          <h1>{{ isNew ? 'New note' : 'Edit note' }}</h1>
          <p>Write in Markdown and review the preview before saving.</p>
        </div>
        <button :disabled="submitting" @click="save">{{ submitting ? 'Saving...' : 'Save note' }}</button>
      </header>

      <section class="panel note-form">
        <label>
          Topic
          <select v-model="form.topicId" required>
            <option value="" disabled>Select topic</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
          </select>
        </label>
        <label>
          Title
          <input v-model="form.title" required maxlength="200" placeholder="Note title" />
        </label>
        <label>
          Difficulty
          <select v-model="form.difficulty">
            <option v-for="difficulty in DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
          </select>
        </label>
        <label>
          Source URL
          <input v-model="form.sourceUrl" placeholder="https://..." />
        </label>
        <label class="wide">
          Tags
          <TagInput v-model="form.tags" :suggestions="tags" />
        </label>
        <label class="wide">
          Summary
          <MarkdownEditor v-model="form.summary" height="180px" placeholder="Short recap" />
        </label>
      </section>

      <section class="panel markdown-editor">
        <label>
          Markdown
          <MarkdownEditor v-model="form.content" height="560px" />
        </label>
      </section>
    </template>
  </main>
</template>
