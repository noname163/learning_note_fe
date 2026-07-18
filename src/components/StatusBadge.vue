<script setup>
import { useI18n } from '../i18n';

const props = defineProps({
  status: { type: String, required: true },
});

const { t } = useI18n();
</script>

<template>
  <span class="status-badge" :class="`status-${props.status.toLowerCase().replace('_', '-')}`">
    {{ t(`enum.topicStatus.${props.status}`) }}
  </span>
</template>
