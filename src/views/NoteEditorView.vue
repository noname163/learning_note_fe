<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import TagInput from '../components/TagInput.vue';
import TemplateSelectorModal from '../components/TemplateSelectorModal.vue';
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
const showTemplates = ref(false);
const form = reactive({
  topicId: '',
  title: '',
  content: NOTE_TEMPLATE,
  summary: '',
  difficulty: 'MEDIUM',
  sourceUrl: '',
  tags: [],
  templateId: null,
});

function applyTemplate(result) {
  form.templateId = result.templateId;
  form.title = result.title || '';
  form.content = result.content || '';
  const defaults = result.defaultValues || {};
  form.difficulty = defaults.difficulty || 'MEDIUM';
  form.tags = defaults.tags || [];
  form.summary = defaults.summary || '';
  form.sourceUrl = defaults.sourceUrl || '';
}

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
      summary: data.summary || '',
      difficulty: data.difficulty || 'MEDIUM',
      sourceUrl: data.sourceUrl || '',
      tags: (data.tags || []).map((tag) => tag.name),
    });
  } catch (e) {
    error.value = errorMessage(e, 'Cannot load note editor.');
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
      templateId: form.templateId,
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
      <div v-if="isNew" class="template-choice"><button class="secondary" @click="showTemplates=true">Choose template</button><span v-if="form.templateId">Template selected · fields remain editable</span></div>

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
            <option v-for="difficulty in DIFFICULTIES" :key="difficulty" :value="difficulty">{{ difficulty }}</option>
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
        <label class="wide">
          {{ t('notes.summary') }}
          <MarkdownEditor v-model="form.summary" height="180px" :placeholder="t('notes.summaryPlaceholder')" />
        </label>
      </section>

      <section class="panel markdown-editor">
        <label>{{ t('notes.content') }}</label>
        <MarkdownEditor v-model="form.content" height="560px" />
      </section>
      <TemplateSelectorModal :open="showTemplates" template-type="NOTE" @close="showTemplates=false" @apply="applyTemplate" />
    </template>
  </main>
</template>
