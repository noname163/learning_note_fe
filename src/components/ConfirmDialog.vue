<script setup>
defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, required: true },
  message: { type: String, required: true },
  confirmLabel: { type: String, default: 'Delete' },
  cancelLabel: { type: String, default: 'Cancel' },
  busy: { type: Boolean, default: false },
});

const emit = defineEmits(['confirm', 'cancel']);
</script>

<template>
  <Teleport to="body">
    <div v-if="open" class="modal-backdrop" @click.self="emit('cancel')">
      <section class="confirm-dialog" role="alertdialog" aria-modal="true" :aria-label="title">
        <h2>{{ title }}</h2>
        <p>{{ message }}</p>
        <div class="form-actions">
          <button class="danger" :disabled="busy" @click="emit('confirm')">{{ confirmLabel }}</button>
          <button class="secondary" :disabled="busy" @click="emit('cancel')">{{ cancelLabel }}</button>
        </div>
      </section>
    </div>
  </Teleport>
</template>
