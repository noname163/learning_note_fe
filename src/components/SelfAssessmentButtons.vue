<script setup>
import { computed } from 'vue';
import { useI18n } from '../i18n';
defineProps({
  selected: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
  ratings: { type: Array, default: null },
});
const emit = defineEmits(['choose']);
const { t } = useI18n();
const defaultRatings = computed(() => [
  { value: 'AGAIN', label: t('rating.missedMost'), tone: 'danger' },
  { value: 'HARD', label: t('rating.gotSome'), tone: 'secondary' },
  { value: 'GOOD', label: t('rating.gotMost'), tone: '' },
  { value: 'EASY', label: t('rating.coveredAll'), tone: 'success' },
]);
</script>
<template>
  <div class="rating-picker">
    <button
      v-for="rating in ratings || defaultRatings"
      :key="rating.value"
      type="button"
      :class="[rating.tone, { secondary: !rating.tone && selected !== rating.value }]"
      :disabled="disabled"
      @click="emit('choose', rating.value)"
    >
      {{ rating.label }}
    </button>
  </div>
</template>