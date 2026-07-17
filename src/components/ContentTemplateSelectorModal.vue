<script setup>
import { computed, onMounted, ref, watch } from 'vue';
import { applyTemplate, availableTemplates, duplicateTemplate, markTemplateUsed } from '../services/templateService';
import MarkdownViewer from './MarkdownViewer.vue';

const props = defineProps({
  open: Boolean,
  editorContext: { type: String, required: true },
  contentType: { type: String, default: 'MARKDOWN' },
  hasContent: Boolean,
});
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
    error.value = 'Cannot load templates.';
  } finally {
    loading.value = false;
  }
}

async function applySelected() {
  if (!selected.value) return;
  if (mode.value === 'REPLACE' && props.hasContent && !window.confirm('This editor already contains content.\nReplacing it will remove the current content.')) return;
  const { data } = await applyTemplate(selected.value.id);
  emit('apply', { template: selected.value, content: data.content, mode: mode.value });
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
  <div v-if="open" class="modal-backdrop" @click.self="$emit('close')">
    <section class="template-selector content-template-selector">
      <header class="section-header">
        <div>
          <h2>Templates</h2>
          <p>Preview a reusable snippet and insert it into this editor.</p>
        </div>
        <button class="secondary" @click="$emit('close')">Close</button>
      </header>

      <div class="template-toolbar">
        <input v-model="query" placeholder="Search templates">
        <div class="tabs">
          <button :class="tab === 'RECOMMENDED' ? '' : 'secondary'" @click="tab = 'RECOMMENDED'">Recommended</button>
          <button :class="tab === 'MY' ? '' : 'secondary'" @click="tab = 'MY'">My Templates</button>
          <button :class="tab === 'SYSTEM' ? '' : 'secondary'" @click="tab = 'SYSTEM'">System</button>
          <button :class="tab === 'RECENT' ? '' : 'secondary'" @click="tab = 'RECENT'">Recently Used</button>
          <button :class="tab === 'GENERIC' ? '' : 'secondary'" @click="tab = 'GENERIC'">Generic</button>
        </div>
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="loading">Loading...</p>
      <div v-else class="content-template-layout">
        <aside class="content-template-list">
          <button
            v-for="item in shown"
            :key="item.id"
            class="template-list-item"
            :class="{ selected: selected?.id === item.id }"
            @click="selected = item"
          >
            <span>{{ item.name }}</span>
            <small>{{ item.scope }} · {{ item.editorContext }}</small>
          </button>
          <p v-if="!shown.length">No templates found.</p>
        </aside>

        <section class="content-template-preview">
          <template v-if="selected">
            <div class="template-card-head">
              <div>
                <h3>{{ selected.name }}</h3>
                <p>{{ selected.description || 'No description' }}</p>
              </div>
              <span class="template-scope">{{ selected.scope }}</span>
            </div>
            <MarkdownViewer :value="selected.content" fallback="Empty content" />
            <div class="apply-mode-row">
              <label><input v-model="mode" type="radio" value="INSERT_AT_CURSOR"> Insert at cursor</label>
              <label><input v-model="mode" type="radio" value="APPEND"> Append</label>
              <label><input v-model="mode" type="radio" value="REPLACE"> Replace</label>
            </div>
            <div class="form-actions sticky-actions">
              <button class="secondary" @click="duplicateSelected">Duplicate</button>
              <button @click="applySelected">Use template</button>
            </div>
          </template>
        </section>
      </div>
    </section>
  </div>
</template>
