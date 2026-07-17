<script setup>
import { reactive, watch } from 'vue';
import { useI18n } from '../i18n';
import MarkdownEditor from './MarkdownEditor.vue';
import { PRIORITIES, STATUSES } from '../services/topicService';
import MarkdownField from './MarkdownField.vue';

const props = defineProps({
  initialValue: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
});

const emit = defineEmits(['submit', 'cancel']);
const { t } = useI18n();

const form = reactive({
  title: '',
  description: '',
  priority: 'MEDIUM',
  status: 'NOT_STARTED',
  targetDate: '',
  templateId: null,
  suggestedSubtopics: [],
  selectedSubtopics: [],
});

watch(
  () => props.initialValue,
  (value) => {
    form.title = value?.title || '';
    form.description = value?.description || '';
    form.priority = value?.priority || 'MEDIUM';
    form.status = value?.status || 'NOT_STARTED';
    form.targetDate = value?.targetDate || '';
    form.templateId = value?.templateId || null;
    form.suggestedSubtopics = value?.suggestedSubtopics || [];
    form.selectedSubtopics = [...form.suggestedSubtopics];
  },
  { immediate: true },
);

function submit() {
  emit('submit', {
    title: form.title.trim(),
    description: form.description || null,
    priority: form.priority,
    status: form.status,
    targetDate: form.targetDate || null,
    templateId: form.templateId,
    suggestedNotes: form.selectedSubtopics,
  });
}
</script>

<template>
  <form class="topic-form" @submit.prevent="submit">
    <label>
      {{ t('topics.formTitle') }}
      <input v-model="form.title" maxlength="150" required placeholder="Spring Security" />
    </label>

    <label>
      Mô tả
      <MarkdownEditor v-model="form.description" height="180px" placeholder="Mục tiêu, tài liệu, phạm vi học..." />
    </label>

    <div class="form-grid">
      <label>
        {{ t('topics.priority') }}
        <select v-model="form.priority" required>
          <option v-for="priority in PRIORITIES" :key="priority" :value="priority">{{ priority }}</option>
        </select>
      </label>

      <label>
        {{ t('topics.status') }}
        <select v-model="form.status" required>
          <option v-for="status in STATUSES" :key="status" :value="status">{{ status }}</option>
        </select>
      </label>

      <label>
        {{ t('topics.targetDate') }}
        <input v-model="form.targetDate" type="date" />
      </label>
    </div>

    <fieldset v-if="form.suggestedSubtopics.length" class="suggested-notes">
      <legend>Create suggested notes?</legend>
      <label v-for="item in form.suggestedSubtopics" :key="item" class="check-row">
        <input v-model="form.selectedSubtopics" type="checkbox" :value="item" /> {{ item }}
      </label>
    </fieldset>

    <div class="form-actions">
      <button type="button" class="secondary" @click="emit('cancel')">{{ t('common.cancel') }}</button>
      <button :disabled="submitting || !form.title.trim()" type="submit">
        {{ submitting ? t('common.saving') : t('common.save') }}
      </button>
    </div>
  </form>
</template>
