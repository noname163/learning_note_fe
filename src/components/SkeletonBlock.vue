<script setup>
defineProps({
  rows: { type: Number, default: 3 },
});
</script>

<template>
  <div class="skeleton-list" aria-hidden="true">
    <div v-for="row in rows" :key="row" class="skeleton-row"></div>
  </div>
</template>
