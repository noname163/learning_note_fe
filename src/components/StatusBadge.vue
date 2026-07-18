<script setup>
const props = defineProps({
  status: { type: String, required: true },
});

const labels = {
  NOT_STARTED: 'Chưa bắt đầu',
  LEARNING: 'Đang học',
  REVIEWING: 'Đang ôn',
  DONE: 'Hoàn thành',
};
</script>

<template>
  <span class="status-badge" :class="`status-${props.status.toLowerCase().replace('_', '-')}`">
    {{ t(`enum.topicStatus.${props.status}`) }}
  </span>
</template>
