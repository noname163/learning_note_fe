<script setup>
import { computed, ref } from 'vue';
import { useI18n } from '../i18n';

const props = defineProps({
  modelValue: {
    type: Array,
    default: () => [],
  },
  suggestions: {
    type: Array,
    default: () => [],
  },
});

const emit = defineEmits(['update:modelValue']);
const draft = ref('');
const { t } = useI18n();

const normalizedTags = computed(() => props.modelValue || []);
const availableSuggestions = computed(() => {
  const selected = new Set(normalizedTags.value);
  return props.suggestions
    .map((tag) => tag.name)
    .filter((name) => name && !selected.has(name))
    .slice(0, 8);
});

function normalize(value) {
  return (value || '').trim().toLowerCase();
}

function add(value = draft.value) {
  const name = normalize(value);
  if (!name || normalizedTags.value.includes(name)) {
    draft.value = '';
    return;
  }
  emit('update:modelValue', [...normalizedTags.value, name]);
  draft.value = '';
}

function remove(name) {
  emit('update:modelValue', normalizedTags.value.filter((tag) => tag !== name));
}

function handleKeydown(event) {
  if (event.key === 'Enter' || event.key === ',') {
    event.preventDefault();
    add();
  }
}
</script>

<template>
  <div class="tag-input">
    <div class="tag-input-box">
      <span v-for="tag in normalizedTags" :key="tag" class="tag-pill">
        {{ tag }}
        <button type="button" class="tag-remove" :aria-label="t('common.remove', { name: tag })" @click="remove(tag)">x</button>
      </span>
      <input
        v-model="draft"
        :placeholder="t('tags.addPlaceholder')"
        type="text"
        inputmode="text"
        enterkeyhint="done"
        autocapitalize="none"
        maxlength="60"
        @keydown="handleKeydown"
        @blur="add"
      />
    </div>
    <div v-if="availableSuggestions.length" class="tag-suggestions">
      <button
        v-for="tag in availableSuggestions"
        :key="tag"
        type="button"
        class="secondary"
        @click="add(tag)"
      >
        {{ tag }}
      </button>
    </div>
  </div>
</template>
