<script setup>
import { useI18n } from '../i18n';
defineProps({
  selected: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const { t } = useI18n();
const emit = defineEmits(['choose']);

const ratings = [
  { value: 'AGAIN', label: t('rating.forgot'), tone: 'danger' },
  { value: 'HARD', label: t('rating.hardToRemember'), tone: 'secondary' },
  { value: 'GOOD', label: t('rating.remembered'), tone: '' },
  { value: 'EASY', label: t('rating.easy'), tone: 'success' },
];
</script>

<template>
  <div class="rating-picker">
    <button
      v-for="rating in ratings"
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
