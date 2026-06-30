<script setup>
defineProps({
  selected: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['choose']);

const ratings = [
  { value: 'AGAIN', label: 'I forgot', tone: 'danger' },
  { value: 'HARD', label: 'Partially correct', tone: 'secondary' },
  { value: 'GOOD', label: 'Mostly correct', tone: '' },
  { value: 'EASY', label: 'Fully correct', tone: 'success' },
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
