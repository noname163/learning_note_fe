<script setup>
import { useI18n } from '../i18n';

defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
});

const emit = defineEmits(['change']);
const { t } = useI18n();
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" :aria-label="t('common.page')">
    <button :disabled="page <= 0" @click="emit('change', page - 1)">{{ t('common.previous') }}</button>
    <span>{{ t('common.page') }} {{ page + 1 }} / {{ totalPages }}</span>
    <button :disabled="page >= totalPages - 1" @click="emit('change', page + 1)">{{ t('common.next') }}</button>
  </nav>
</template>
