<script setup>
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import StatusBadge from '../components/StatusBadge.vue';
import TopicForm from '../components/TopicForm.vue';
import { deleteTopic, getTopic, updateTopic } from '../services/topicService';

const route = useRoute();
const router = useRouter();
const topic = ref(null);
const loading = ref(true);
const editing = ref(false);
const submitting = ref(false);
const error = ref('');

async function load() {
  loading.value = true;
  error.value = '';
  try {
    topic.value = (await getTopic(route.params.id)).data;
  } catch (e) {
    error.value = e.response?.data?.message || 'Không thể tải topic.';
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
    error.value = e.response?.data?.errors?.title || e.response?.data?.message || 'Không thể cập nhật topic.';
  } finally {
    submitting.value = false;
  }
}

async function remove() {
  if (!confirm(`Xóa topic "${topic.value.title}"?`)) return;
  await deleteTopic(topic.value.id);
  router.replace({ name: 'topics' });
}

onMounted(load);
</script>

<template>
  <main class="content">
    <p><RouterLink :to="{ name: 'topics' }">← Quay lại danh sách</RouterLink></p>
    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Đang tải...</p>

    <template v-else-if="topic">
      <header class="page-header">
        <div>
          <h1>{{ topic.title }}</h1>
          <p>Topic #{{ topic.id }}</p>
        </div>
        <div class="topic-actions">
          <button class="secondary" @click="editing = !editing">{{ editing ? 'Đóng form' : 'Sửa' }}</button>
          <button class="danger" @click="remove">Xóa</button>
        </div>
      </header>

      <section v-if="editing" class="panel">
        <h2>Cập nhật topic</h2>
        <TopicForm :initial-value="topic" :submitting="submitting" @submit="save" @cancel="editing = false" />
      </section>

      <section v-else class="panel detail-grid">
        <div>
          <span class="field-label">Mô tả</span>
          <MarkdownViewer :value="topic.description" fallback="Không có mô tả." />
        </div>
        <div>
          <span class="field-label">Priority</span>
          <p><span class="priority" :class="`priority-${topic.priority.toLowerCase()}`">{{ topic.priority }}</span></p>
        </div>
        <div>
          <span class="field-label">Status</span>
          <p><StatusBadge :status="topic.status" /></p>
        </div>
        <div>
          <span class="field-label">Ngày mục tiêu</span>
          <p>{{ topic.targetDate || 'Chưa đặt' }}</p>
        </div>
        <div>
          <span class="field-label">Tạo lúc</span>
          <p>{{ new Date(topic.createdAt).toLocaleString() }}</p>
        </div>
        <div>
          <span class="field-label">Cập nhật lúc</span>
          <p>{{ new Date(topic.updatedAt).toLocaleString() }}</p>
        </div>
      </section>
    </template>
  </main>
</template>
