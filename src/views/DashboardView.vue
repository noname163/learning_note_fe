<script setup>
import { onMounted, ref } from 'vue';
import api from '../api';
import { useI18n } from '../i18n';

const data = ref({});
const loading = ref(true);
const error = ref('');
const { t } = useI18n();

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
        <h1>{{ t('dashboard.title') }}</h1>
        <p>{{ t('dashboard.subtitle') }}</p>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">{{ t('common.loading') }}</p>
    <template v-else>
      <div class="stats">
        <article><b>{{ data.topics }}</b><span>{{ t('dashboard.topics') }}</span></article>
        <article><b>{{ data.notes }}</b><span>{{ t('dashboard.notes') }}</span></article>
        <article><b>{{ data.dueReviews }}</b><span>{{ t('dashboard.dueReviews') }}</span></article>
        <article><b>{{ data.completedSkills }}</b><span>{{ t('dashboard.completedSkills') }}</span></article>
        <article><b>{{ data.todayStudyMinutes || 0 }}</b><span>{{ t('dashboard.todayMinutes') }}</span></article>
        <article><b>{{ data.weekStudyMinutes || 0 }}</b><span>{{ t('dashboard.weekMinutes') }}</span></article>
      </div>

      <h2>{{ t('dashboard.recentNotes') }}</h2>
      <p v-if="!data.recentNotes?.length">{{ t('dashboard.noNotes') }}</p>
      <ul v-else>
        <li v-for="note in data.recentNotes" :key="note.id">{{ note.title }}</li>
      </ul>
    </template>
  </main>
</template>
