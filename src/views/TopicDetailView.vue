<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import SkeletonBlock from '../components/SkeletonBlock.vue';
import StatusBadge from '../components/StatusBadge.vue';
import TopicForm from '../components/TopicForm.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import { deleteTopic, getTopic, updateTopic } from '../services/topicService';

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

async function load() {
  loading.value = true;
  error.value = '';
  try {
    topic.value = (await getTopic(route.params.id)).data;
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
          <button class="secondary" @click="editing = !editing">{{ editing ? t('common.closeForm') : t('common.edit') }}</button>
          <button class="danger" @click="remove">{{ t('common.delete') }}</button>
        </div>
      </header>

      <section v-if="editing" class="panel">
        <h2>{{ t('topics.update') }}</h2>
        <TopicForm :initial-value="topic" :submitting="submitting" @submit="save" @cancel="editing = false" />
      </section>

      <section v-else class="panel detail-grid">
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
  </main>
</template>
