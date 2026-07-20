<script setup>
import { useI18n } from '../i18n';
import { computed, onMounted, ref, watch } from 'vue';
import { applyTemplate, availableTemplates, duplicateTemplate, markTemplateUsed } from '../services/templateService';
import MarkdownViewer from './MarkdownViewer.vue';

const props = defineProps({
  open: Boolean,
  editorContext: { type: String, required: true },
  contentType: { type: String, default: 'MARKDOWN' },
  hasContent: Boolean,
});
const { t } = useI18n();
const emit = defineEmits(['close', 'apply']);

const items = ref([]);
const selected = ref(null);
const query = ref('');
const tab = ref('RECOMMENDED');
const mode = ref('INSERT_AT_CURSOR');
const loading = ref(false);
const error = ref('');

const shown = computed(() => {
  const keyword = query.value.trim().toLowerCase();
  return items.value.filter((item) => {
    const matchesTab = tab.value === 'RECOMMENDED'
      ? item.isDefault || item.editorContext === props.editorContext
      : tab.value === 'MY'
        ? item.scope === 'USER'
        : tab.value === 'SYSTEM'
          ? item.scope === 'SYSTEM'
          : tab.value === 'RECENT'
            ? !!item.lastUsedAt
            : item.editorContext === 'GENERIC';
    const matchesSearch = !keyword || item.name.toLowerCase().includes(keyword) || (item.description || '').toLowerCase().includes(keyword);
    return matchesTab && matchesSearch;
  });
});

async function load() {
  if (!props.open) return;
  loading.value = true;
  error.value = '';
  try {
    const { data } = await availableTemplates(props.editorContext, props.contentType);
    items.value = data.templates || [];
    selected.value = items.value[0] || null;
  } catch {
    error.value = t('templates.cannotLoadTemplates');
  } finally {
    loading.value = false;
  }
}

async function applySelected() {
  if (!selected.value) return;
  if (mode.value === 'REPLACE' && props.hasContent && !window.confirm(t('templates.replaceConfirm'))) return;
    const { data } = await applyTemplate(selected.value.id);
    emit('apply', { template: { ...selected.value, editorType: data.editorType || selected.value.editorType }, content: data.content, mode: mode.value });
  await markTemplateUsed(selected.value.id);
  emit('close');
}

async function duplicateSelected() {
  if (!selected.value) return;
  await duplicateTemplate(selected.value.id);
  await load();
}

watch(() => props.open, load);
onMounted(load);
</script>

<template>
  <Teleport to="body">
  <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
    <section class="template-selector content-template-selector" role="dialog" aria-modal="true" :aria-label="t('templates.title')" @keydown.esc="$emit('close')">
      <header class="section-header">
        <div>
          <h2>{{ t('templates.title') }}</h2>
          <p>{{ t('templates.subtitle') }}</p>
        </div>
        <button type="button" class="secondary" @click="$emit('close')">{{ t('common.close') }}</button>
      </header>

      <div class="template-toolbar">
        <input v-model="query" :placeholder="t('templates.search')">
        <div class="tabs">
          <button type="button" :class="tab === 'RECOMMENDED' ? '' : 'secondary'" @click="tab = 'RECOMMENDED'">{{ t('templates.recommended') }}</button>
          <button type="button" :class="tab === 'MY' ? '' : 'secondary'" @click="tab = 'MY'">{{ t('templates.myTemplates') }}</button>
          <button type="button" :class="tab === 'SYSTEM' ? '' : 'secondary'" @click="tab = 'SYSTEM'">{{ t('templates.system') }}</button>
          <button type="button" :class="tab === 'RECENT' ? '' : 'secondary'" @click="tab = 'RECENT'">{{ t('templates.recentlyUsed') }}</button>
          <button type="button" :class="tab === 'GENERIC' ? '' : 'secondary'" @click="tab = 'GENERIC'">{{ t('templates.generic') }}</button>
        </div>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="loading">{{ t('common.loading') }}</p>
      <div v-else class="content-template-layout">
        <aside class="content-template-list">
          <button
            v-for="item in shown"
            :key="item.id"
            type="button"
            class="template-list-item"
            :class="{ selected: selected?.id === item.id }"
            @click="selected = item"
          >
            <span>{{ item.name }}</span>
            <small>{{ item.scope }} · {{ item.editorContext }}</small>
          </button>
          <p v-if="!shown.length">{{ t('templates.noTemplatesFound') }}</p>
        </aside>

        <section class="content-template-preview">
          <template v-if="selected">
            <div class="template-card-head">
              <div>
                <h3>{{ selected.name }}</h3>
                <p>{{ selected.description || t('templates.noDescription') }}</p>
              </div>
              <span class="template-scope">{{ selected.scope }}</span>
            </div>
            <MarkdownViewer :value="selected.content" :editor-type="selected.editorType || 'MARKDOWN'" :fallback="t('common.emptyContent')" />
            <div class="apply-mode-row">
              <label><input v-model="mode" type="radio" value="INSERT_AT_CURSOR"> {{ t('templates.insertAtCursor') }}</label>
              <label><input v-model="mode" type="radio" value="APPEND"> {{ t('templates.append') }}</label>
              <label><input v-model="mode" type="radio" value="REPLACE"> {{ t('templates.replace') }}</label>
            </div>
            <div class="form-actions sticky-actions">
              <button type="button" class="secondary" @click="duplicateSelected">{{ t('common.duplicate') }}</button>
              <button type="button" @click="applySelected">{{ t('templates.useTemplate') }}</button>
            </div>
          </template>
        </section>
      </div>
    </section>
  </div>
  </Teleport>
</template>
