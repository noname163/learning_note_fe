<script setup>
const props = defineProps({
  page: { type: Number, required: true },
  totalPages: { type: Number, required: true },
});

const emit = defineEmits(['change']);
</script>

<template>
  <nav v-if="totalPages > 1" class="pagination" aria-label="Phân trang">
    <button :disabled="page <= 0" @click="emit('change', page - 1)">Trước</button>
    <span>Trang {{ page + 1 }} / {{ totalPages }}</span>
    <button :disabled="page >= totalPages - 1" @click="emit('change', page + 1)">Sau</button>
  </nav>
</template>
