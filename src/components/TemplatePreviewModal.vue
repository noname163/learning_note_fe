<script setup>
import { useI18n } from '../i18n';
import MarkdownViewer from './MarkdownViewer.vue';

const { t } = useI18n();

defineProps({ template: Object, open: Boolean });
defineEmits(['close', 'use']);
</script>

<template>
  <Teleport to="body">
  <div v-if="open && template" class="modal-backdrop" @click.self="$emit('close')">
    <section class="template-modal" role="dialog" aria-modal="true" :aria-label="template.name" @keydown.esc="$emit('close')">
      <header class="section-header">
        <div>
          <h2>{{ template.name }}</h2>
          <p>{{ template.description }}</p>
        </div>
        <button type="button" class="secondary" @click="$emit('close')">{{ t('common.close') }}</button>
      </header>
      <div class="template-preview-pane">
        <span class="field-label">{{ t(`templates.editorContexts.${template.editorContext}`) }} - {{ t(`templates.contentTypes.${template.contentType}`) }}</span>
        <MarkdownViewer :value="template.content" :fallback="t('common.emptyContent')" />
      </div>
      <div class="form-actions">
        <button type="button" @click="$emit('use', template)">{{ t('templates.useTemplate') }}</button>
      </div>
    </section>
  </div>
  </Teleport>
</template>

