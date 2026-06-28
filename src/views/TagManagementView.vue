<script setup>
import { onMounted, reactive, ref } from 'vue';
import EmptyState from '../components/EmptyState.vue';
import { createTag, deleteTag, listTags, updateTag } from '../services/tagService';

const tags = ref([]);
const loading = ref(false);
const submitting = ref(false);
const error = ref('');
const filters = reactive({ q: '' });
const form = reactive({ id: null, name: '' });

function resetForm() {
  form.id = null;
  form.name = '';
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listTags({ q: filters.q, size: 100 });
    tags.value = data.content || [];
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load tags.';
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
    error.value = e.response?.data?.errors?.name || e.response?.data?.message || 'Cannot save tag.';
  } finally {
    submitting.value = false;
  }
}

function edit(tag) {
  form.id = tag.id;
  form.name = tag.name;
}

async function remove(tag) {
  if (!confirm(`Delete tag "${tag.name}"?`)) return;
  await deleteTag(tag.id);
  if (form.id === tag.id) resetForm();
  await load();
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>Tags</h1>
        <p>Manage your personal note tags.</p>
      </div>
    </header>

    <section class="panel tag-management">
      <form class="tag-form" @submit.prevent="save">
        <label>
          {{ form.id ? 'Edit tag' : 'New tag' }}
          <input v-model="form.name" required maxlength="60" placeholder="tag name" />
        </label>
        <div class="form-actions">
          <button v-if="form.id" type="button" class="secondary" @click="resetForm">Cancel</button>
          <button :disabled="submitting">{{ submitting ? 'Saving...' : 'Save tag' }}</button>
        </div>
      </form>
    </section>

    <section class="panel filters tag-filters">
      <input v-model="filters.q" placeholder="Search tags..." @keyup.enter="load" />
      <button @click="load">Filter</button>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <EmptyState v-else-if="tags.length === 0" title="No tags yet" description="Create a tag or add tags while writing notes." />

    <section v-else class="tag-list">
      <article v-for="tag in tags" :key="tag.id" class="tag-row">
        <div>
          <span class="tag-pill">{{ tag.name }}</span>
          <small>Updated {{ new Date(tag.updatedAt).toLocaleString() }}</small>
        </div>
        <div class="topic-actions">
          <button class="secondary" @click="edit(tag)">Edit</button>
          <button class="danger" @click="remove(tag)">Delete</button>
        </div>
      </article>
    </section>
  </main>
</template>
