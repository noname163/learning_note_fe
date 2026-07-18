<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import MarkdownEditor from '../components/MarkdownEditor.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';
import { errorMessage, pageItems } from '../api';
import { useI18n } from '../i18n';
import {
  CONFIDENCE_VALUES,
  SKILL_LEVELS,
  SKILL_STATUSES,
  createSkill,
  deleteSkill,
  listSkills,
  updateSkill,
} from '../services/skillService';

const skills = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const showCreate = ref(false);
const editingId = ref(null);
const pendingDelete = ref(null);
const deleting = ref(false);
const filters = reactive({ q: '', level: '', status: '', confidence: '' });
const form = reactive(blankForm());
const { t, formatNumber, formatPercent } = useI18n();

const total = computed(() => skills.value.length);
const done = computed(() => skills.value.filter((skill) => skill.status === 'DONE').length);
const weakSkills = computed(() =>
  skills.value.filter((skill) => skill.status !== 'DONE' || Number(skill.confidence || 0) <= 2),
);
const grouped = computed(() => {
  const groups = new Map();
  for (const skill of skills.value) {
    const category = skill.category || t('skills.uncategorized');
    if (!groups.has(category)) groups.set(category, []);
    groups.get(category).push(skill);
  }
  return [...groups.entries()].map(([category, items]) => {
    const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));
    const doneCount = sortedItems.filter((skill) => skill.status === 'DONE').length;
    const lowConfidence = sortedItems.filter((skill) => Number(skill.confidence || 0) <= 2).length;
    return {
      category,
      items: sortedItems,
      doneCount,
      total: sortedItems.length,
      lowConfidence,
      progress: sortedItems.length ? Math.round((doneCount / sortedItems.length) * 100) : 0,
    };
  });
});

function blankForm() {
  return {
    name: '',
    category: '',
    description: '',
    level: 'BEGINNER',
    status: 'TODO',
    proofQuestion: '',
    proofAnswer: '',
    confidence: 1,
  };
}

function resetForm() {
  Object.assign(form, blankForm());
  editingId.value = null;
}

function toggleCreate() {
  showCreate.value = !showCreate.value;
  if (!showCreate.value) resetForm();
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const { data } = await listSkills({
      page: 0,
      size: 200,
      q: filters.q || undefined,
      level: filters.level || undefined,
      status: filters.status || undefined,
      confidence: filters.confidence || undefined,
    });
    skills.value = pageItems(data);
  } catch (e) {
    error.value = errorMessage(e, t('skills.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

async function save() {
  if (form.status === 'DONE' && !form.proofAnswer.trim()) {
    error.value = t('skills.proofRequired');
    return;
  }
  saving.value = true;
  error.value = '';
  const payload = {
    ...form,
    confidence: Number(form.confidence),
    category: form.category || null,
    description: form.description || null,
    proofQuestion: form.proofQuestion || null,
    proofAnswer: form.proofAnswer || null,
  };
  try {
    if (editingId.value) await updateSkill(editingId.value, payload);
    else await createSkill(payload);
    resetForm();
    showCreate.value = false;
    await load();
  } catch (e) {
    error.value =
      e.response?.data?.errors?.doneProofValid ||
      e.response?.data?.errors?.name ||
      e.response?.data?.message ||
      t('skills.cannotSave');
  } finally {
    saving.value = false;
  }
}

function edit(skill) {
  showCreate.value = true;
  editingId.value = skill.id;
  Object.assign(form, {
    name: skill.name,
    category: skill.category || '',
    description: skill.description || '',
    level: skill.level,
    status: skill.status,
    proofQuestion: skill.proofQuestion || '',
    proofAnswer: skill.proofAnswer || '',
    confidence: skill.confidence || 1,
  });
}

async function quickUpdate(skill, patch) {
  const next = { ...skill, ...patch };
  if (next.status === 'DONE' && !String(next.proofAnswer || '').trim()) {
    edit(next);
    error.value = t('skills.addProofBeforeDone');
    return;
  }
  await updateSkill(skill.id, {
    name: next.name,
    category: next.category,
    description: next.description,
    level: next.level,
    status: next.status,
    proofQuestion: next.proofQuestion,
    proofAnswer: next.proofAnswer,
    confidence: Number(next.confidence),
  });
  await load();
}

async function remove(skill) {
  pendingDelete.value = skill;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteSkill(pendingDelete.value.id);
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('skills.cannotDelete'));
  } finally {
    deleting.value = false;
  }
}

function applyFilters() {
  load();
}

function progressClass(progress) {
  if (progress >= 80) return 'good';
  if (progress >= 40) return 'medium';
  return 'weak';
}

onMounted(load);
</script>

<template>
  <main class="content skill-page">
    <header class="page-header">
      <div>
        <h1>{{ t('skills.title') }}</h1>
        <p>{{ t('skills.subtitle') }}</p>
      </div>
      <button @click="toggleCreate">
        {{ showCreate ? t('common.closeForm') : t('common.addSkill') }}
      </button>
    </header>

    <section class="stats skill-stats">
      <article><b>{{ formatNumber(total) }}</b><span>{{ t('skills.total') }}</span></article>
      <article><b>{{ formatNumber(done) }}</b><span>{{ t('skills.done') }}</span></article>
      <article><b>{{ formatPercent(total ? Math.round((done / total) * 100) : 0) }}</b><span>{{ t('skills.progress') }}</span></article>
      <article><b>{{ formatNumber(weakSkills.length) }}</b><span>{{ t('skills.needsAttention') }}</span></article>
    </section>

    <section class="panel filters skill-filters" @submit.prevent>
      <input v-model="filters.q" :placeholder="t('skills.search')" @keyup.enter="applyFilters" />
      <select v-model="filters.level">
        <option value="">{{ t('skills.allLevels') }}</option>
        <option v-for="level in SKILL_LEVELS" :key="level" :value="level">{{ t(`enum.skillLevel.${level}`) }}</option>
      </select>
      <select v-model="filters.status">
        <option value="">{{ t('skills.allStatuses') }}</option>
        <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ t(`enum.skillStatus.${status}`) }}</option>
      </select>
      <select v-model="filters.confidence">
        <option value="">{{ t('skills.allConfidence') }}</option>
        <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ formatNumber(value) }}/5</option>
      </select>
      <button @click="applyFilters">{{ t('common.filter') }}</button>
    </section>

    <section v-if="showCreate" class="panel skill-form-panel">
      <h2>{{ editingId ? t('skills.edit') : t('skills.add') }}</h2>
      <form class="skill-form" @submit.prevent="save">
        <label>
          {{ t('skills.name') }}
          <input v-model="form.name" required maxlength="150" :placeholder="t('skills.namePlaceholder')" />
        </label>
        <label>
          {{ t('skills.category') }}
          <input v-model="form.category" maxlength="100" :placeholder="t('skills.categoryPlaceholder')" />
        </label>
        <label>
          {{ t('skills.level') }}
          <select v-model="form.level">
            <option v-for="level in SKILL_LEVELS" :key="level" :value="level">{{ t(`enum.skillLevel.${level}`) }}</option>
          </select>
        </label>
        <label>
          {{ t('skills.status') }}
          <select v-model="form.status">
            <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ t(`enum.skillStatus.${status}`) }}</option>
          </select>
        </label>
        <label>
          {{ t('dailyLog.confidence') }}
          <select v-model="form.confidence">
            <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ formatNumber(value) }}/5</option>
          </select>
        </label>
        <label class="wide">
          {{ t('skills.description') }}
          <MarkdownEditor v-model="form.description" height="160px" :placeholder="t('skills.descriptionPlaceholder')" />
        </label>
        <label class="wide">
          {{ t('skills.proofQuestion') }}
          <MarkdownEditor v-model="form.proofQuestion" height="160px" :placeholder="t('skills.proofQuestionPlaceholder')" />
        </label>
        <label class="wide">
          {{ t('skills.proofAnswer') }}
          <MarkdownEditor v-model="form.proofAnswer" height="220px" :placeholder="t('skills.proofAnswerPlaceholder')" editor-context="SKILL_PROOF_ANSWER" templates-enabled />
        </label>
        <div class="form-actions wide">
          <button type="button" class="secondary" @click="resetForm(); showCreate = false">{{ t('common.cancel') }}</button>
          <button :disabled="saving">{{ saving ? t('common.saving') : t('common.saveSkill') }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <EmptyState
      v-else-if="skills.length === 0"
      :title="t('skills.noSkills')"
      :description="t('skills.noSkillsDescription')"
    >
      <button @click="showCreate = true">{{ t('common.addSkill') }}</button>
    </EmptyState>

    <section v-else class="skill-groups">
      <article v-for="group in grouped" :key="group.category" class="skill-category">
        <div class="skill-category-header">
          <div>
            <h2>{{ group.category }}</h2>
            <p>{{ t('skills.groupSummary', { done: formatNumber(group.doneCount), total: formatNumber(group.total), lowConfidence: formatNumber(group.lowConfidence) }) }}</p>
          </div>
          <div class="category-progress">
            <span>{{ formatPercent(group.progress) }}</span>
            <div class="progress-track">
              <i :class="progressClass(group.progress)" :style="{ width: `${group.progress}%` }"></i>
            </div>
          </div>
        </div>

        <div class="skill-list">
          <article v-for="skill in group.items" :key="skill.id" class="skill-card" :class="{ weak: skill.status !== 'DONE' || Number(skill.confidence || 0) <= 2 }">
            <div class="skill-main">
              <div class="skill-title-row">
                <h3>{{ skill.name }}</h3>
                <span class="status-badge" :class="`status-${skill.status.toLowerCase().replace('_', '-')}`">{{ t(`enum.skillStatus.${skill.status}`) }}</span>
              </div>
              <MarkdownViewer class="markdown-compact" :value="skill.description" :fallback="t('skills.noDescription')" />
              <div class="skill-meta">
                <span class="level">{{ t(`enum.skillLevel.${skill.level}`) }}</span>
                <span :class="['confidence', Number(skill.confidence || 0) <= 2 ? 'low' : '']">
                  {{ t('dailyLog.confidence') }} {{ formatNumber(skill.confidence || 0) }}/5
                </span>
              </div>
              <div v-if="skill.proofQuestion || skill.proofAnswer" class="proof-box">
                <MarkdownViewer v-if="skill.proofQuestion" class="question-title-preview" :value="skill.proofQuestion" />
                <MarkdownViewer v-if="skill.proofAnswer" :value="skill.proofAnswer" />
                <p v-else class="missing-proof">{{ t('skills.proofAnswerMissing') }}</p>
              </div>
            </div>

            <div class="skill-actions">
              <button class="danger" @click="remove(skill)">{{ t('common.delete') }}</button>
              <select :value="skill.status" @change="quickUpdate(skill, { status: $event.target.value })">
                <option v-for="status in SKILL_STATUSES" :key="status" :value="status">{{ t(`enum.skillStatus.${status}`) }}</option>
              </select>
              <select :value="skill.confidence || 1" @change="quickUpdate(skill, { confidence: Number($event.target.value) })">
                <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ formatNumber(value) }}/5</option>
              </select>
              <button class="secondary" @click="edit(skill)">{{ t('skills.proofAnswer') }}/{{ t('common.edit') }}</button>
            </div>
          </article>
        </div>
      </article>
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete ? t('skills.deleteConfirm', { name: pendingDelete.name }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>
