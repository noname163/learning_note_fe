<script setup>
import { computed, onMounted, reactive, ref } from 'vue';
import ConfirmDialog from '../components/ConfirmDialog.vue';
import EmptyState from '../components/EmptyState.vue';
import MarkdownField from '../components/MarkdownField.vue';
import { errorMessage } from '../api';
import { useI18n } from '../i18n';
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
const pendingDelete = ref(null);
const deleting = ref(false);
const today = new Date().toISOString().slice(0, 10);
const form = reactive(blankForm());
const { t, formatDate, formatNumber, formatUnit } = useI18n();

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
    error.value = errorMessage(e, t('dailyLog.cannotLoad'));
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
      t('dailyLog.cannotSave');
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
  pendingDelete.value = log;
}

async function confirmRemove() {
  if (!pendingDelete.value) return;
  deleting.value = true;
  try {
    await deleteStudyLog(pendingDelete.value.id);
    pendingDelete.value = null;
    await load();
  } catch (e) {
    error.value = errorMessage(e, t('dailyLog.cannotDelete'));
  } finally {
    deleting.value = false;
  }
}

onMounted(load);
</script>

<template>
  <main class="content study-page">
    <header class="page-header">
      <div>
        <h1>{{ t('dailyLog.title') }}</h1>
        <p>{{ t('dailyLog.subtitle') }}</p>
      </div>
    </header>

    <section class="stats study-stats">
      <article><b>{{ formatNumber(stats.todayMinutes) }}</b><span>{{ t('dailyLog.minutesToday') }}</span></article>
      <article><b>{{ formatNumber(stats.weekMinutes) }}</b><span>{{ t('dailyLog.minutesThisWeek') }}</span></article>
      <article><b>{{ formatNumber(stats.streakDays) }}</b><span>{{ t('dailyLog.dayStreak') }}</span></article>
      <article><b>{{ formatNumber(todayLogs.length) }}</b><span>{{ t('dailyLog.logsToday') }}</span></article>
    </section>

    <section class="panel">
      <h2>{{ editingId ? t('dailyLog.edit') : t('dailyLog.prompt') }}</h2>
      <form class="study-log-form" @submit.prevent="save">
        <label>
          {{ t('dailyLog.studyPlan') }}
          <select v-model="form.studyPlanId">
            <option value="">{{ t('dailyLog.noPlan') }}</option>
            <option v-for="plan in plans" :key="plan.id" :value="plan.id">{{ plan.title }}</option>
          </select>
        </label>
        <label>
          {{ t('dailyLog.date') }}
          <input v-model="form.logDate" type="date" required />
        </label>
        <label>
          {{ t('dailyLog.minutesStudied') }}
          <input v-model="form.learnedMinutes" type="number" min="1" required />
        </label>
        <label>
          {{ t('dailyLog.confidence') }}
          <select v-model="form.confidence">
            <option v-for="value in CONFIDENCE_VALUES" :key="value" :value="value">{{ formatNumber(value) }}/5</option>
          </select>
        </label>
        <label class="wide">
          {{ t('dailyLog.prompt') }}
          <MarkdownField v-model="form.content" height="220px" :placeholder="t('dailyLog.contentPlaceholder')" editor-context="DAILY_LOG_CONTENT" templates-enabled />
        </label>
        <div class="form-actions wide">
          <button v-if="editingId" type="button" class="secondary" @click="resetForm">{{ t('common.cancelEdit') }}</button>
          <button :disabled="saving">{{ saving ? t('common.saving') : editingId ? t('common.saveLog') : t('common.addLog') }}</button>
        </div>
      </form>
    </section>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="loading">{{ t('common.loading') }}</p>

    <section v-if="!loading && hasTodayLogs" class="study-log-section">
      <h2>{{ t('dailyLog.today') }}</h2>
      <article v-for="log in todayLogs" :key="log.id" class="study-log-card">
        <div>
          <b>{{ formatUnit(log.learnedMinutes, 'minute') }}</b>
          <span>{{ log.studyPlanTitle || t('dailyLog.noPlan') }} - {{ t('dailyLog.confidence') }} {{ formatNumber(log.confidence) }}/5</span>
          <p>{{ log.content || t('dailyLog.noReflection') }}</p>
        </div>
        <div class="study-actions">
          <button class="danger" @click="remove(log)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="edit(log)">{{ t('common.edit') }}</button>
        </div>
      </article>
    </section>

    <section v-if="!loading" class="study-log-section">
      <h2>{{ t('dailyLog.allLogs') }}</h2>
      <EmptyState
        v-if="logs.length === 0"
        :title="t('dailyLog.noLogs')"
        :description="t('dailyLog.noLogsDescription')"
      />
      <article v-for="log in logs" v-else :key="log.id" class="study-log-card">
        <div>
          <b>{{ formatDate(log.logDate + 'T00:00:00') }} - {{ formatUnit(log.learnedMinutes, 'minute') }}</b>
          <span>{{ log.studyPlanTitle || t('dailyLog.noPlan') }} - {{ t('dailyLog.confidence') }} {{ formatNumber(log.confidence) }}/5</span>
          <p>{{ log.content || t('dailyLog.noReflection') }}</p>
        </div>
        <div class="study-actions">
          <button class="danger" @click="remove(log)">{{ t('common.delete') }}</button>
          <button class="secondary" @click="edit(log)">{{ t('common.edit') }}</button>
        </div>
      </article>
    </section>

    <ConfirmDialog
      :open="!!pendingDelete"
      :title="t('common.delete')"
      :message="t('dailyLog.deleteConfirm')"
      :confirm-label="t('common.delete')"
      :cancel-label="t('common.cancel')"
      :busy="deleting"
      @cancel="pendingDelete = null"
      @confirm="confirmRemove"
    />
  </main>
</template>