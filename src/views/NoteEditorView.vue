<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import AppContentEditor from '../components/editors/AppContentEditor.vue';
import TagInput from '../components/TagInput.vue';
import { errorMessage, pageItems } from '../api';
import { useI18n } from '../i18n';
import { listTags } from '../services/tagService';
import { listTopics } from '../services/topicService';
import { createNote, DIFFICULTIES, getNote, NOTE_TEMPLATE, updateNote } from '../services/noteService';

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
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
  contentEditorType: 'MARKDOWN',
  summary: '',
  summaryEditorType: 'MARKDOWN',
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
    topics.value = pageItems(topicResponse.data);
    tags.value = pageItems(tagResponse.data);
    if (isNew.value) {
      form.topicId = route.query.topicId || topics.value[0]?.id || '';
      return;
    }
    const { data } = await getNote(route.params.id);
    Object.assign(form, {
      topicId: data.topicId,
      title: data.title,
      content: data.content || '',
      contentEditorType: data.contentEditorType || 'MARKDOWN',
      summary: data.summary || '',
      summaryEditorType: data.summaryEditorType || 'MARKDOWN',
      difficulty: data.difficulty || 'MEDIUM',
      sourceUrl: data.sourceUrl || '',
      tags: (data.tags || []).map((tag) => tag.name),
    });
  } catch (e) {
    error.value = errorMessage(e, t('notes.cannotLoadEditor'));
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
      contentEditorType: form.contentEditorType,
      summary: form.summary,
      summaryEditorType: form.summaryEditorType,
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
    <p><RouterLink :to="{ name: 'notes' }">{{ t('notes.back') }}</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <template v-else>
      <header class="page-header">
        <div>
          <h1>{{ isNew ? t('notes.new') : t('notes.edit') }}</h1>
          <p>{{ t('notes.subtitle') }}</p>
        </div>
        <button :disabled="submitting" @click="save">{{ submitting ? t('common.saving') : t('common.saveNote') }}</button>
      </header>

      <section class="panel note-form">
        <label>
          {{ t('notes.topic') }}
          <select v-model="form.topicId" required>
            <option value="" disabled>{{ t('notes.selectTopic') }}</option>
            <option v-for="topic in topics" :key="topic.id" :value="topic.id">{{ topic.title }}</option>
          </select>
        </label>
        <label>
          {{ t('notes.noteTitle') }}
          <input v-model="form.title" required maxlength="200" :placeholder="t('notes.noteTitle')" />
        </label>
        <label>
          {{ t('notes.difficulty') }}
          <select v-model="form.difficulty">
            <option v-for="difficulty in DIFFICULTIES" :key="difficulty" :value="difficulty">{{ t(`enum.difficulty.${difficulty}`) }}</option>
          </select>
        </label>
        <label>
          {{ t('notes.sourceUrl') }}
          <input v-model="form.sourceUrl" placeholder="https://..." />
        </label>
        <label class="wide">
          {{ t('app.tags') }}
          <TagInput v-model="form.tags" :suggestions="tags" />
        </label>
        <div class="wide">
          <span class="field-label">{{ t('notes.summary') }}</span>
          <AppContentEditor v-model="form.summary" v-model:editor-type="form.summaryEditorType" height="180px" :placeholder="t('notes.summaryPlaceholder')" editor-context="NOTE_SUMMARY" allow-editor-type-selection />
        </div>
      </section>

      <section class="panel markdown-editor">
        <label>{{ t('notes.content') }}</label>
        <AppContentEditor v-model="form.content" v-model:editor-type="form.contentEditorType" height="560px" editor-context="NOTE_CONTENT" templates-enabled allow-editor-type-selection />
      </section>
    </template>
  </main>
</template>
