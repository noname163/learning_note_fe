<script setup>
import { onMounted, ref } from 'vue';
import api from '../api';

const data = ref({});
const loading = ref(true);
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try { data.value = (await api.get('/api/dashboard')).data; }
  catch (e) { error.value = e.response?.data?.message || 'Không thể tải dữ liệu.'; }
  finally { loading.value = false; }
}
onMounted(load);
</script>

<template>
  <main class="content">
    <header><div><h1>Dashboard</h1><p>Tổng quan ghi chú học tập của bạn.</p></div></header>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">Đang tải…</p>
    <template v-else>
      <div class="stats">
        <article><b>{{ data.topics }}</b><span>Chủ đề</span></article>
        <article><b>{{ data.notes }}</b><span>Ghi chú</span></article>
        <article><b>{{ data.dueReviews }}</b><span>Cần ôn</span></article>
        <article><b>{{ data.completedSkills }}</b><span>Kỹ năng hoàn thành</span></article>
      </div>
      <h2>Ghi chú mới</h2>
      <p v-if="!data.recentNotes?.length">Chưa có ghi chú.</p>
      <ul v-else><li v-for="note in data.recentNotes" :key="note.id">{{ note.title }}</li></ul>
    </template>
  </main>
</template>
