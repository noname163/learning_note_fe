<script setup>
import MarkdownViewer from './MarkdownViewer.vue';

defineProps({ template: Object, open: Boolean });
defineEmits(['close', 'use']);
</script>

<template>
  <div v-if="open && template" class="modal-backdrop" @click.self="$emit('close')">
    <section class="template-modal">
      <header class="section-header">
        <div>
          <h2>{{ template.name }}</h2>
          <p>{{ template.description }}</p>
        </div>
        <button class="secondary" @click="$emit('close')">Close</button>
      </header>
      <div class="template-preview-pane">
        <span class="field-label">{{ template.editorContext }} · {{ template.contentType }}</span>
        <MarkdownViewer :value="template.content" fallback="Empty content" />
      </div>
      <div class="form-actions">
        <button @click="$emit('use', template)">Use template</button>
      </div>
    </section>
  </div>
</template>
