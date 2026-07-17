<script setup>
import { useI18n } from '../i18n';
defineProps({ template: { type: Object, required: true }, selected: Boolean });
const { t } = useI18n();
defineEmits(['select', 'preview', 'edit', 'duplicate', 'archive', 'restore', 'default', 'unset-default', 'delete']);
</script>

<template>
  <article class="template-card" :class="{ selected }" @click="$emit('select', template)">
    <div class="template-card-head">
      <span class="template-scope">{{ t(`templates.scopes.${template.scope}`) }}</span>
      <span v-if="template.isDefault" class="default-badge">{{ t('common.default') }}</span>
    </div>
    <h3>{{ template.name }}</h3>
    <p>{{ template.description || t('templates.noDescription') }}</p>
    <div class="template-meta">
      <span>{{ t(`templates.editorContexts.${template.editorContext}`) }}</span>
      <span>{{ t('templates.uses', { count: template.usageCount }) }}</span>
    </div>
    <div class="template-actions" @click.stop>
      <button class="secondary" @click="$emit('preview', template)">{{ t('common.preview') }}</button>
      <button class="secondary" @click="$emit('duplicate', template)">{{ t('common.duplicate') }}</button>
      <template v-if="template.scope === 'USER'">
        <button class="secondary" @click="$emit('edit', template)">{{ t('common.edit') }}</button>
        <button v-if="!template.isDefault && template.status === 'ACTIVE'" class="secondary" @click="$emit('default', template)">{{ t('templates.setDefault') }}</button>
        <button v-if="template.isDefault" class="secondary" @click="$emit('unset-default', template)">{{ t('templates.unsetDefault') }}</button>
        <button v-if="template.status === 'ACTIVE'" class="danger" @click="$emit('archive', template)">{{ t('common.archive') }}</button>
        <button v-else class="success" @click="$emit('restore', template)">{{ t('common.restore') }}</button>
        <button class="danger" @click="$emit('delete', template)">{{ t('common.delete') }}</button>
      </template>
    </div>
  </article>
</template>
