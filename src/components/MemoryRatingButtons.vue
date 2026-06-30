<script setup>
defineProps({
  selected: { type: String, default: '' },
  disabled: { type: Boolean, default: false },
});

const emit = defineEmits(['choose']);

const ratings = [
  { value: 'AGAIN', label: 'Forgot', tone: 'danger' },
  { value: 'HARD', label: 'Hard to remember', tone: 'secondary' },
  { value: 'GOOD', label: 'Remembered', tone: '' },
  { value: 'EASY', label: 'Easy', tone: 'success' },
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
