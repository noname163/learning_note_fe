<script setup>
import { onMounted, ref } from 'vue';
import api from '../api';

const data = ref({});
const loading = ref(true);
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    data.value = (await api.get('/api/dashboard')).data;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load dashboard data.';
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content">
    <header>
      <div>
        <h1>Dashboard</h1>
        <p>Overview of your learning notes and study activity.</p>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">Loading...</p>
    <template v-else>
      <div class="stats">
        <article><b>{{ data.topics }}</b><span>Topics</span></article>
        <article><b>{{ data.notes }}</b><span>Notes</span></article>
        <article><b>{{ data.dueReviews }}</b><span>Due reviews</span></article>
        <article><b>{{ data.completedSkills }}</b><span>Completed skills</span></article>
        <article><b>{{ data.todayStudyMinutes || 0 }}</b><span>Minutes today</span></article>
        <article><b>{{ data.weekStudyMinutes || 0 }}</b><span>Minutes this week</span></article>
      </div>

      <h2>Recent notes</h2>
      <p v-if="!data.recentNotes?.length">No notes yet.</p>
      <ul v-else>
        <li v-for="note in data.recentNotes" :key="note.id">{{ note.title }}</li>
      </ul>
    </template>
  </main>
</template>
