<script setup>
import { reactive, watch } from 'vue';
import MarkdownEditor from './MarkdownEditor.vue';
import { PRIORITIES, STATUSES } from '../services/topicService';

const props = defineProps({
  initialValue: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
});

const emit = defineEmits(['submit', 'cancel']);

const form = reactive({
  title: '',
  description: '',
  priority: 'MEDIUM',
  status: 'NOT_STARTED',
  targetDate: '',
});

watch(
  () => props.initialValue,
  (value) => {
    form.title = value?.title || '';
    form.description = value?.description || '';
    form.priority = value?.priority || 'MEDIUM';
    form.status = value?.status || 'NOT_STARTED';
    form.targetDate = value?.targetDate || '';
  },
  { immediate: true }
);

function submit() {
  emit('submit', {
    title: form.title.trim(),
    description: form.description || null,
    priority: form.priority,
    status: form.status,
    targetDate: form.targetDate || null,
  });
}
</script>

<template>
  <form class="topic-form" @submit.prevent="submit">
    <label>
      Tiêu đề
      <input v-model="form.title" maxlength="150" required placeholder="Ví dụ: Spring Security" />
    </label>

    <label>
      Mô tả
      <MarkdownEditor v-model="form.description" height="180px" placeholder="Mục tiêu, tài liệu, phạm vi học..." />
    </label>

    <div class="form-grid">
      <label>
        Ưu tiên
        <select v-model="form.priority" required>
          <option v-for="priority in PRIORITIES" :key="priority" :value="priority">{{ priority }}</option>
        </select>
      </label>

      <label>
        Trạng thái
        <select v-model="form.status" required>
          <option v-for="status in STATUSES" :key="status" :value="status">{{ status }}</option>
        </select>
      </label>

      <label>
        Ngày mục tiêu
        <input v-model="form.targetDate" type="date" />
      </label>
    </div>

    <div class="form-actions">
      <button type="button" class="secondary" @click="emit('cancel')">Hủy</button>
      <button :disabled="submitting || !form.title.trim()" type="submit">
        {{ submitting ? 'Đang lưu...' : 'Lưu topic' }}
      </button>
    </div>
  </form>
</template>
