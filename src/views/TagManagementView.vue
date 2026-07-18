<script setup>
import { onMounted, reactive, ref } from 'vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import { useI18n } from '../i18n';
import { errorMessage, pageItems } from '../api';
import { createTag, deleteTag, listTags, updateTag } from '../services/tagService';

const tags = ref([]);
const loading = ref(false);
const submitting = ref(false);
const error = ref('');
const filters = reactive({ q: '' });
const form = reactive({ id: null, name: '' });
const pendingDelete = ref(null);
const deleting = ref(false);
const { t, formatDateTime } = useI18n();

function resetForm() {
  form.id = null;
  form.name = '';
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listTags({ q: filters.q, size: 100 });
    tags.value = pageItems(data);
  } catch (e) {
    error.value = errorMessage(e, t('tags.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

async function save() {
  submitting.value = true;
  error.value = '';
  try {
    const payload = { name: form.name };
    if (form.id) await updateTag(form.id, payload);
    else await createTag(payload);
    resetForm();
    await load();
  } catch (e) {
    error.value = e.response?.data?.errors?.name || e.response?.data?.message || t('tags.cannotSave');
  } finally {
    submitting.value = false;
  }
}

function edit(tag) {
  form.id = tag.id;
  form.name = tag.name;
}

async function remove(tag) {
  pendingDelete.value = tag;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteTag(pendingDelete.value.id);
    if (form.id === pendingDelete.value.id) resetForm();
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('tags.cannotDelete'));
  } finally {
    deleting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>{{ t('tags.title') }}</h1>
        <p>{{ t('tags.subtitle') }}</p>
      </div>
    </header>

    <section class="panel tag-management">
      <form class="tag-form" @submit.prevent="save">
        <label>
          {{ form.id ? t('common.editTag') : t('common.newTag') }}
          <input v-model="form.name" required maxlength="60" :placeholder="t('tags.namePlaceholder')" />
        </label>
        <div class="form-actions">
          <button v-if="form.id" type="button" class="secondary" @click="resetForm">{{ t('common.cancel') }}</button>
          <button :disabled="submitting">{{ submitting ? t('common.saving') : t('common.saveTag') }}</button>
        </div>
      </form>
    </section>

    <section class="panel filters tag-filters">
      <input v-model="filters.q" :placeholder="t('tags.search')" @keyup.enter="load" />
      <button @click="load">{{ t('common.filter') }}</button>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <EmptyState v-else-if="tags.length === 0" :title="t('tags.noTags')" :description="t('tags.noTagsDescription')" />

    <section v-else class="tag-list">
      <article v-for="tag in tags" :key="tag.id" class="tag-row">
        <div>
          <span class="tag-pill">{{ tag.name }}</span>
          <small>{{ t('common.updated') }} {{ formatDateTime(tag.updatedAt) }}</small>
        </div>
        <div class="topic-actions">
          <button class="danger" @click="remove(tag)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="edit(tag)">{{ t('common.edit') }}</button>
        </div>
      </article>
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete ? t('tags.deleteConfirm', { name: pendingDelete.name }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>
