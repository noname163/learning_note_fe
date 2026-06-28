<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import EmptyState from '../components/EmptyState.vue';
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
const form = reactive(blankForm());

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
    error.value = e.response?.data?.message || 'Cannot load study plans.';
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
      'Cannot save study plan.';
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
  if (!confirm(`Delete study plan "${plan.title}"?`)) return;
  await deleteStudyPlan(plan.id);
  await load();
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
        <h1>Study Plan</h1>
        <p>Plan goals, date ranges, daily minutes, and current study status.</p>
      </div>
      <button @click="toggleForm">{{ showForm ? 'Close form' : 'Add plan' }}</button>
    </header>

    <section class="stats study-stats">
      <article><b>{{ plans.length }}</b><span>Total plans</span></article>
      <article><b>{{ activePlans }}</b><span>Active</span></article>
      <article><b>{{ plans.filter((plan) => plan.status === 'COMPLETED').length }}</b><span>Completed</span></article>
      <article><b>{{ plans.filter((plan) => plan.status === 'PAUSED').length }}</b><span>Paused</span></article>
    </section>

    <section v-if="showForm" class="panel">
      <h2>{{ editingId ? 'Edit plan' : 'Add plan' }}</h2>
      <form class="study-plan-form" @submit.prevent="save">
        <label>
          Title
          <input v-model="form.title" required maxlength="150" placeholder="Java backend interview prep" />
        </label>
        <label>
          Start date
          <input v-model="form.startDate" type="date" />
        </label>
        <label>
          End date
          <input v-model="form.endDate" type="date" />
        </label>
        <label>
          Daily target
          <input v-model="form.dailyTargetMinutes" type="number" min="1" required />
        </label>
        <label>
          Status
          <select v-model="form.status">
            <option v-for="status in STUDY_PLAN_STATUSES" :key="status" :value="status">{{ status }}</option>
          </select>
        </label>
        <label class="wide">
          Goal
          <textarea v-model="form.goal" rows="3" placeholder="What outcome should this plan produce?"></textarea>
        </label>
        <div class="form-actions wide">
          <button type="button" class="secondary" @click="resetForm(); showForm = false">Cancel</button>
          <button :disabled="saving">{{ saving ? 'Saving...' : 'Save plan' }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <EmptyState
      v-else-if="plans.length === 0"
      title="No study plans yet"
      description="Create a plan with a date range and daily target to guide your daily logs."
    >
      <button @click="showForm = true">Add plan</button>
    </EmptyState>

    <section v-else class="study-plan-list">
      <article v-for="plan in plans" :key="plan.id" class="study-plan-card">
        <div class="study-main">
          <div class="study-title-row">
            <h2>{{ plan.title }}</h2>
            <span class="status-badge" :class="`status-${plan.status.toLowerCase()}`">{{ plan.status }}</span>
          </div>
          <p>{{ plan.goal || 'No goal recorded.' }}</p>
          <div class="study-meta">
            <span>{{ plan.startDate || 'No start' }} -> {{ plan.endDate || 'No end' }}</span>
            <span>{{ plan.dailyTargetMinutes }} min/day</span>
          </div>
        </div>
        <div class="study-actions">
          <button class="secondary" @click="edit(plan)">Edit</button>
          <button class="danger" @click="remove(plan)">Delete</button>
        </div>
      </article>
    </section>
  </main>
</template>
