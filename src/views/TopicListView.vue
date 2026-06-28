<script setup>
import { onMounted, reactive, ref } from 'vue';
import { useRouter } from 'vue-router';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import Pagination from '../components/Pagination.vue';
import StatusBadge from '../components/StatusBadge.vue';
import TopicForm from '../components/TopicForm.vue';
import { createTopic, deleteTopic, listTopics, PRIORITIES, STATUSES } from '../services/topicService';

const router = useRouter();
const topics = ref([]);
const page = ref(0);
const totalPages = ref(0);
const loading = ref(false);
const submitting = ref(false);
const error = ref('');
const showCreate = ref(false);
const filters = reactive({ q: '', priority: '', status: '' });

async function load(nextPage = page.value) {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listTopics({
      page: nextPage,
      size: 10,
      q: filters.q || undefined,
      priority: filters.priority || undefined,
      status: filters.status || undefined,
    });
    topics.value = data.content || [];
    page.value = data.number || 0;
    totalPages.value = data.totalPages || 0;
  } catch (e) {
    error.value = e.response?.data?.message || 'Không thể tải danh sách topic.';
  } finally {
    loading.value = false;
  }
}

async function create(payload) {
  submitting.value = true;
  error.value = '';
  try {
    await createTopic(payload);
    showCreate.value = false;
    await load(0);
  } catch (e) {
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || 'Không thể tạo topic.';
  } finally {
    submitting.value = false;
  }
}

async function remove(topic) {
  if (!confirm(`Xóa topic "${topic.title}"?`)) return;
  await deleteTopic(topic.id);
  await load(page.value);
}

function applyFilters() {
  load(0);
}

onMounted(() => load(0));
</script>

<template>
  <main class="content">
    <header class="page-header">
      <div>
        <h1>Learning Topics</h1>
        <p>Quản lý các chủ đề học tập, ưu tiên, trạng thái và ngày mục tiêu.</p>
      </div>
      <button @click="showCreate = true">Tạo topic</button>
    </header>

    <section class="panel filters" @submit.prevent>
      <input v-model="filters.q" placeholder="Tìm theo tiêu đề..." @keyup.enter="applyFilters" />
      <select v-model="filters.priority">
        <option value="">Tất cả priority</option>
        <option v-for="priority in PRIORITIES" :key="priority" :value="priority">{{ priority }}</option>
      </select>
      <select v-model="filters.status">
        <option value="">Tất cả status</option>
        <option v-for="status in STATUSES" :key="status" :value="status">{{ status }}</option>
      </select>
      <button @click="applyFilters">Lọc</button>
    </section>

    <section v-if="showCreate" class="panel">
      <h2>Tạo topic mới</h2>
      <TopicForm :submitting="submitting" @submit="create" @cancel="showCreate = false" />
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Đang tải...</p>

    <EmptyState
      v-else-if="topics.length === 0"
      title="Chưa có topic"
      description="Tạo topic đầu tiên để bắt đầu tổ chức lộ trình học."
    >
      <button @click="showCreate = true">Tạo topic</button>
    </EmptyState>

    <section v-else class="topic-list">
      <article v-for="topic in topics" :key="topic.id" class="topic-card">
        <div>
          <RouterLink :to="{ name: 'topic-detail', params: { id: topic.id } }">
            <h2>{{ topic.title }}</h2>
          </RouterLink>
          <MarkdownViewer class="markdown-compact" :value="topic.description" fallback="Không có mô tả." />
          <div class="topic-meta">
            <span class="priority" :class="`priority-${topic.priority.toLowerCase()}`">{{ topic.priority }}</span>
            <StatusBadge :status="topic.status" />
            <span v-if="topic.targetDate">Mục tiêu: {{ topic.targetDate }}</span>
          </div>
        </div>
        <div class="topic-actions">
          <button class="secondary" @click="router.push({ name: 'topic-detail', params: { id: topic.id } })">Xem</button>
          <button class="danger" @click="remove(topic)">Xóa</button>
        </div>
      </article>

      <Pagination :page="page" :total-pages="totalPages" @change="load" />
    </section>
  </main>
</template>
