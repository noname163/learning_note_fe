<script setup>
defineProps({
  canGoPrevious: { type: Boolean, default: false },
  canContinue: { type: Boolean, default: false },
  canGoNext: { type: Boolean, default: false },
  saving: { type: Boolean, default: false },
  currentPosition: { type: Number, required: true },
  totalQuestions: { type: Number, required: true },
});

const emit = defineEmits(['previous', 'continue']);
</script>

<template>
  <div class="session-navigation">
    <button class="secondary" :disabled="saving || !canGoPrevious" @click="emit('previous')">Previous</button>
    <span>{{ currentPosition }} / {{ totalQuestions }}</span>
    <button class="secondary" :disabled="saving || !canContinue" @click="emit('continue')">
      {{ canGoNext ? 'Continue' : 'Summary preview' }}
    </button>
  </div>
</template>
