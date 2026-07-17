<script setup>
defineProps({
  rows: { type: Number, default: 3 },
  label: { type: String, default: 'Loading content' },
});
</script>

<template>
  <div class="skeleton-list" role="status" aria-live="polite">
    <span class="sr-only">{{ label }}</span>
    <div aria-hidden="true">
      <div v-for="row in rows" :key="row" class="skeleton-row"></div>
    </div>
  </div>
</template>
