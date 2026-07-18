<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import MarkdownField from '../components/MarkdownField.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
import {
  STUDY_PLAN_STATUSES,
  createStudyPlan,
  deleteStudyPlan,
  listStudyPlans,
  updateStudyPlan,
} from '../services/studyService';

const plans = ref([]);
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const showForm = ref(false);
const editingId = ref(null);
const pendingDelete = ref(null);
const deleting = ref(false);
const form = reactive(blankForm());
const { t, formatDate, formatNumber, formatUnit } = useI18n();

const activePlans = computed(() => plans.value.filter((plan) => plan.status === 'ACTIVE').length);

function blankForm() {
  return {
    title: '',
    goal: '',
    startDate: '',
    endDate: '',
    dailyTargetMinutes: 30,
    status: 'PLANNED',
  };
}

function resetForm() {
  Object.assign(form, blankForm());
  editingId.value = null;
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    plans.value = (await listStudyPlans()).data || [];
  } catch (e) {
    error.value = errorMessage(e, t('studyPlan.cannotLoad'));
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = '';
  const payload = {
    title: form.title,
    goal: form.goal || null,
    startDate: form.startDate || null,
    endDate: form.endDate || null,
    dailyTargetMinutes: Number(form.dailyTargetMinutes),
    status: form.status,
  };
  try {
    if (editingId.value) await updateStudyPlan(editingId.value, payload);
    else await createStudyPlan(payload);
    resetForm();
    showForm.value = false;
    await load();
  } catch (e) {
    error.value =
      e.response?.data?.errors?.dateRangeValid ||
      e.response?.data?.errors?.title ||
      e.response?.data?.message ||
      t('studyPlan.cannotSave');
  } finally {
    saving.value = false;
  }
}

function edit(plan) {
  showForm.value = true;
  editingId.value = plan.id;
  Object.assign(form, {
    title: plan.title,
    goal: plan.goal || '',
    startDate: plan.startDate || '',
    endDate: plan.endDate || '',
    dailyTargetMinutes: plan.dailyTargetMinutes || 30,
    status: plan.status,
  });
}

async function remove(plan) {
  pendingDelete.value = plan;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteStudyPlan(pendingDelete.value.id);
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('studyPlan.cannotDelete'));
  } finally {
    deleting.value = false;
  }
}

function toggleForm() {
  showForm.value = !showForm.value;
  if (!showForm.value) resetForm();
}

onMounted(load);
</script>

<template>
  <main class="content study-page">
    <header class="page-header">
      <div>
        <h1>{{ t('studyPlan.title') }}</h1>
        <p>{{ t('studyPlan.subtitle') }}</p>
      </div>
      <button @click="toggleForm">{{ showForm ? t('common.closeForm') : t('common.addPlan') }}</button>
    </header>

    <section class="stats study-stats">
      <article><b>{{ plans.length }}</b><span>{{ t('studyPlan.total') }}</span></article>
      <article><b>{{ activePlans }}</b><span>{{ t('studyPlan.active') }}</span></article>
      <article><b>{{ plans.filter((plan) => plan.status === 'COMPLETED').length }}</b><span>{{ t('studyPlan.completed') }}</span></article>
      <article><b>{{ plans.filter((plan) => plan.status === 'PAUSED').length }}</b><span>{{ t('studyPlan.paused') }}</span></article>
    </section>

    <section v-if="showForm" class="panel">
      <h2>{{ editingId ? t('studyPlan.edit') : t('studyPlan.add') }}</h2>
      <form class="study-plan-form" @submit.prevent="save">
        <label>
          {{ t('studyPlan.formTitle') }}
          <input v-model="form.title" required maxlength="150" :placeholder="t('studyPlan.titlePlaceholder')" />
        </label>
        <label>
          {{ t('studyPlan.startDate') }}
          <input v-model="form.startDate" type="date" />
        </label>
        <label>
          {{ t('studyPlan.endDate') }}
          <input v-model="form.endDate" type="date" />
        </label>
        <label>
          {{ t('studyPlan.dailyTarget') }}
          <input v-model="form.dailyTargetMinutes" type="number" min="1" required />
        </label>
        <label>
          {{ t('studyPlan.status') }}
          <select v-model="form.status">
            <option v-for="status in STUDY_PLAN_STATUSES" :key="status" :value="status">{{ t(`enum.studyPlanStatus.${status}`) }}</option>
          </select>
        </label>
        <label class="wide">
          {{ t('studyPlan.goal') }}
          <MarkdownField v-model="form.goal" height="180px" :placeholder="t('studyPlan.goalPlaceholder')" editor-context="STUDY_PLAN_GOAL" templates-enabled />
        </label>
        <div class="form-actions wide">
          <button type="button" class="secondary" @click="resetForm(); showForm = false">{{ t('common.cancel') }}</button>
          <button :disabled="saving">{{ saving ? t('common.saving') : t('common.savePlan') }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <EmptyState
      v-else-if="plans.length === 0"
      :title="t('studyPlan.noPlans')"
      :description="t('studyPlan.noPlansDescription')"
    >
      <button @click="showForm = true">{{ t('common.addPlan') }}</button>
    </EmptyState>

    <section v-else class="study-plan-list">
      <article v-for="plan in plans" :key="plan.id" class="study-plan-card">
        <div class="study-main">
          <div class="study-title-row">
            <h2>{{ plan.title }}</h2>
            <span class="status-badge" :class="`status-${plan.status.toLowerCase()}`">{{ t(`enum.studyPlanStatus.${plan.status}`) }}</span>
          </div>
          <p>{{ plan.goal || t('studyPlan.noGoal') }}</p>
          <div class="study-meta">
            <span>{{ plan.startDate ? formatDate(`${plan.startDate}T00:00:00`) : t('studyPlan.noStart') }} -> {{ plan.endDate ? formatDate(`${plan.endDate}T00:00:00`) : t('studyPlan.noEnd') }}</span>
            <span>{{ t('studyPlan.minPerDay', { minutes: formatUnit(plan.dailyTargetMinutes, 'minute') }) }}</span>
          </div>
        </div>
        <div class="study-actions">
          <button class="danger" @click="remove(plan)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="edit(plan)">{{ t('common.edit') }}</button>
        </div>
      </article>
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="pendingDelete ? t('studyPlan.deleteConfirm', { title: pendingDelete.title }) : ''"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>
