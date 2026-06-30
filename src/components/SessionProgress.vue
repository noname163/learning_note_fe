<script setup>
defineProps({
  completed: { type: Number, required: true },
  total: { type: Number, required: true },
  remaining: { type: Number, required: true },
  progress: { type: Number, required: true },
});
</script>

<template>
  <div class="session-progress">
    <div>
      <strong>{{ completed }} / {{ total }}</strong>
      <span>{{ remaining }} remaining</span>
    </div>
    <div class="progress-track"><div class="progress-fill" :style="{ width: `${progress}%` }"></div></div>
  </div>
</template>
