<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import EmptyState from '../components/EmptyState.vue';
import {
  CONFIDENCE_VALUES,
  createStudyLog,
  deleteStudyLog,
  getStudyStats,
  listStudyLogs,
  listStudyPlans,
  listTodayStudyLogs,
  updateStudyLog,
} from '../services/studyService';

const plans = ref([]);
const logs = ref([]);
const todayLogs = ref([]);
const stats = ref({ todayMinutes: 0, weekMinutes: 0, streakDays: 0 });
const loading = ref(false);
const saving = ref(false);
const error = ref('');
const editingId = ref(null);
const today = new Date().toISOString().slice(0, 10);
const form = reactive(blankForm());

const hasTodayLogs = computed(() => todayLogs.value.length > 0);

function blankForm() {
  return {
    studyPlanId: '',
    logDate: today,
    learnedMinutes: 30,
    content: '',
    confidence: 3,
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
    const [planRes, logRes, todayRes, statsRes] = await Promise.all([
      listStudyPlans(),
      listStudyLogs(),
      listTodayStudyLogs(),
      getStudyStats(),
    ]);
    plans.value = planRes.data || [];
    logs.value = logRes.data || [];
    todayLogs.value = todayRes.data || [];
    stats.value = statsRes.data || stats.value;
  } catch (e) {
    error.value = e.response?.data?.message || 'Cannot load study logs.';
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = '';
  const payload = {
    studyPlanId: form.studyPlanId ? Number(form.studyPlanId) : null,
    logDate: form.logDate,
    learnedMinutes: Number(form.learnedMinutes),
    content: form.content || null,
    confidence: Number(form.confidence),
  };
  try {
    if (editingId.value) await updateStudyLog(editingId.value, payload);
    else await createStudyLog(payload);
    resetForm();
    await load();
  } catch (e) {
    error.value =
      e.response?.data?.errors?.learnedMinutes ||
      e.response?.data?.errors?.confidence ||
      e.response?.data?.message ||
      'Cannot save study log.';
  } finally {
    saving.value = false;
  }
}

function edit(log) {
  editingId.value = log.id;
  Object.assign(form, {
    studyPlanId: log.studyPlanId || '',
    logDate: log.logDate,
    learnedMinutes: log.learnedMinutes,
    content: log.content || '',
    confidence: log.confidence,
  });
}

async function remove(log) {
  if (!confirm('Delete this study log?')) return;
  await deleteStudyLog(log.id);
  await load();
}

onMounted(load);
</script>

<template>
  <main class="content study-page">
    <header class="page-header">
      <div>
        <h1>Daily Log</h1>
        <p>Record what you learned, how long you studied, and how confident you feel.</p>
      </div>
    </header>

    <section class="stats study-stats">
      <article><b>{{ stats.todayMinutes }}</b><span>Minutes today</span></article>
      <article><b>{{ stats.weekMinutes }}</b><span>Minutes this week</span></article>
      <article><b>{{ stats.streakDays }}</b><span>Day streak</span></article>
      <article><b>{{ todayLogs.length }}</b><span>Logs today</span></article>
    </section>

    <section class="panel">
      <h2>{{ editingId ? 'Edit log' : 'What did I learn today?' }}</h2>
      <form class="study-log-form" @submit.prevent="save">
        <label>
          Study plan
          <select v-model="form.studyPlanId">
            <option value="">No plan</option>
            <option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.title }}</option>
          </select>
        </label>
        <label>
          Date
          <input v-model="form.logDate" type="date" required />
        </label>
        <label>
          Minutes studied today
          <input v-model="form.learnedMinutes" type="number" min="1" required />
        </label>
        <label>
          Confidence
          <select v-model="form.confidence">
            <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ value }}/5</option>
          </select>
        </label>
        <label class="wide">
          What did I learn today?
          <textarea v-model="form.content" rows="4" placeholder="Write the concepts, examples, blockers, or questions you covered."></textarea>
        </label>
        <div class="form-actions wide">
          <button v-if="editingId" type="button" class="secondary" @click="resetForm">Cancel edit</button>
          <button :disabled="saving">{{ saving ? 'Saving...' : editingId ? 'Save log' : 'Add log' }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">Loading...</p>

    <section v-if="!loading && hasTodayLogs" class="study-log-section">
      <h2>Today</h2>
      <article v-for="log in todayLogs" :key="log.id" class="study-log-card">
        <div>
          <b>{{ log.learnedMinutes }} min</b>
          <span>{{ log.studyPlanTitle || 'No plan' }} - Confidence {{ log.confidence }}/5</span>
          <p>{{ log.content || 'No reflection.' }}</p>
        </div>
        <div class="study-actions">
          <button class="secondary" @click="edit(log)">Edit</button>
          <button class="danger" @click="remove(log)">Delete</button>
        </div>
      </article>
    </section>

    <section v-if="!loading" class="study-log-section">
      <h2>All logs</h2>
      <EmptyState
        v-if="logs.length === 0"
        title="No daily logs yet"
        description="Add multiple logs per day as you study different sessions or plans."
      />
      <article v-for="log in logs" v-else :key="log.id" class="study-log-card">
        <div>
          <b>{{ log.logDate }} - {{ log.learnedMinutes }} min</b>
          <span>{{ log.studyPlanTitle || 'No plan' }} - Confidence {{ log.confidence }}/5</span>
          <p>{{ log.content || 'No reflection.' }}</p>
        </div>
        <div class="study-actions">
          <button class="secondary" @click="edit(log)">Edit</button>
          <button class="danger" @click="remove(log)">Delete</button>
        </div>
      </article>
    </section>
  </main>
</template>
