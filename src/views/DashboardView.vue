<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../api';
import { useI18n } from '../i18n';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';

const summary = ref(null);
const loading = ref(true);
const error = ref('');
const { t, formatNumber, formatPercent } = useI18n();

const maxTopicCount = computed(() => Math.max(1, ...Object.values(summary.value?.topicsByStatus || {})));
const maxDifficultyCount = computed(() => Math.max(1, ...Object.values(summary.value?.notesByDifficulty || {})));
const skillProgress = computed(() => {
  const total = summary.value?.totalSkills || 0;
  if (!total) return 0;
  return Math.round(((summary.value?.completedSkills || 0) / total) * 100);
});
const hasData = computed(() => {
  if (!summary.value) return false;
  return [
    summary.value.totalTopics,
    summary.value.totalNotes,
    summary.value.totalQuestionsDueToday,
    summary.value.totalActiveQuestions,
    summary.value.totalArchivedQuestions,
    summary.value.totalMultipleChoiceQuestions,
    summary.value.totalEssayQuestions,
    summary.value.totalFlashcards,
    summary.value.totalSkills,
    summary.value.studyMinutesToday,
    summary.value.studyMinutesThisWeek,
    summary.value.testsCompletedThisWeek,
  ].some((value) => Number(value || 0) > 0);
});

async function load() {
  loading.value = true;
  error.value = '';
  try {
    summary.value = (await api.get('/api/dashboard/summary')).data;
  } catch (e) {
    error.value = e.response?.data?.message || t('dashboard.cannotLoad');
  } finally {
    loading.value = false;
  }
}

function barWidth(value, max) {
  const count = Number(value || 0);
  if (!count) return '0%';
  return `${Math.max(4, Math.round((count / max) * 100))}%`;
}

function progressClass(progress) {
  if (progress >= 80) return 'good';
  if (progress >= 40) return 'medium';
  return 'weak';
}


onMounted(load);
</script>

<template>
  <main class="content">
    <header>
      <div>
        <h1>{{ t('dashboard.title') }}</h1>
        <p>{{ t('dashboard.subtitle') }}</p>
      </div>
    </header>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-else-if="loading">{{ t('common.loading') }}</p>

    <EmptyState
      v-else-if="!hasData"
      :title="t('dashboard.noLearningData')"
      :description="t('dashboard.noLearningDataDescription')"
    >
      <RouterLink class="button-link" :to="{ name: 'topics' }">{{ t('common.add') }} {{ t('app.topics').toLowerCase() }}</RouterLink>
    </EmptyState>

    <template v-else>
      <section class="stats dashboard-stats">
        <article><b>{{ formatNumber(summary.totalTopics) }}</b><span>{{ t('dashboard.topics') }}</span></article>
        <article><b>{{ formatNumber(summary.totalNotes) }}</b><span>{{ t('dashboard.notes') }}</span></article>
        <article><b>{{ formatNumber(summary.totalQuestionsDueToday) }}</b><span>{{ t('dashboard.dueToday') }}</span></article>
        <article><b>{{ formatNumber(summary.totalActiveQuestions) }}</b><span>{{ t('dashboard.activeQuestions') }}</span></article>
        <article><b>{{ formatNumber(summary.totalArchivedQuestions) }}</b><span>{{ t('dashboard.archivedQuestions') }}</span></article>
        <article><b>{{ formatNumber(summary.totalMultipleChoiceQuestions) }}</b><span>{{ t('dashboard.multipleChoice') }}</span></article>
        <article><b>{{ formatNumber(summary.totalEssayQuestions) }}</b><span>{{ t('dashboard.essays') }}</span></article>
        <article><b>{{ formatNumber(summary.totalFlashcards) }}</b><span>{{ t('dashboard.flashcards') }}</span></article>
        <article><b>{{ formatPercent(summary.reviewAccuracy) }}</b><span>{{ t('dashboard.accuracy') }}</span></article>
        <article><b>{{ formatNumber(summary.completedSkills) }}/{{ formatNumber(summary.totalSkills) }}</b><span>{{ t('dashboard.skillsDone') }}</span></article>
        <article><b>{{ formatNumber(summary.studyMinutesToday) }}</b><span>{{ t('dashboard.todayMinutes') }}</span></article>
        <article><b>{{ formatNumber(summary.studyMinutesThisWeek) }}</b><span>{{ t('dashboard.weekMinutes') }}</span></article>
        <article><b>{{ formatNumber(summary.reviewSessionsThisWeek) }}</b><span>{{ t('dashboard.sessionsThisWeek') }}</span></article>
        <article><b>{{ formatNumber(summary.testsCompletedThisWeek) }}</b><span>{{ t('dashboard.testsThisWeek') }}</span></article>
        <article><b>{{ formatPercent(summary.averageTestScore) }}</b><span>{{ t('dashboard.averageTestScore') }}</span></article>
        <article><b>{{ summary.bestTestTopic || '-' }}</b><span>{{ t('dashboard.bestTopic') }}</span></article>
        <article><b>{{ summary.weakestTestTopic || '-' }}</b><span>{{ t('dashboard.weakestTopic') }}</span></article>
      </section>

      <section class="dashboard-grid">
        <article class="panel chart-panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.topicsByStatus') }}</h2>
              <p>{{ t('dashboard.topicsTracked', { count: formatNumber(summary.totalTopics) }) }}</p>
            </div>
          </div>
          <div class="bar-chart">
            <div v-for="(count, status) in summary.topicsByStatus" :key="status" class="bar-row">
              <span>{{ t(`enum.topicStatus.${status}`) }}</span>
              <div class="bar-track">
                <i :style="{ width: barWidth(count, maxTopicCount) }"></i>
              </div>
              <b>{{ count }}</b>
            </div>
          </div>
        </article>

        <article class="panel chart-panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.notesByDifficulty') }}</h2>
              <p>{{ t('dashboard.notesCaptured', { count: formatNumber(summary.totalNotes) }) }}</p>
            </div>
          </div>
          <div class="bar-chart">
            <div v-for="(count, difficulty) in summary.notesByDifficulty" :key="difficulty" class="bar-row">
              <span>{{ t(`enum.difficulty.${difficulty}`) }}</span>
              <div class="bar-track">
                <i :class="`difficulty-bar-${difficulty.toLowerCase()}`" :style="{ width: barWidth(count, maxDifficultyCount) }"></i>
              </div>
              <b>{{ count }}</b>
            </div>
          </div>
        </article>

        <article class="panel dashboard-wide">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.skillProgress') }}</h2>
              <p>{{ t('dashboard.skillsCompleted', { completed: formatNumber(summary.completedSkills), total: formatNumber(summary.totalSkills) }) }}</p>
            </div>
            <strong>{{ formatPercent(skillProgress) }}</strong>
          </div>
          <div class="progress-track dashboard-progress">
            <i :class="progressClass(skillProgress)" :style="{ width: `${skillProgress}%` }"></i>
          </div>

          <EmptyState
            v-if="!summary.skillsByCategory?.length"
            class="compact"
            :title="t('dashboard.noSkillsYet')"
            :description="t('dashboard.noSkillsYetDescription')"
          />
          <div v-else class="skill-progress-list">
            <div v-for="category in summary.skillsByCategory" :key="category.category" class="skill-progress-row">
              <div>
                <b>{{ category.category }}</b>
                <span>{{ t('dashboard.doneCount', { completed: formatNumber(category.completed), total: formatNumber(category.total) }) }}</span>
              </div>
              <div class="progress-track">
                <i :class="progressClass(category.progress)" :style="{ width: `${category.progress}%` }"></i>
              </div>
              <strong>{{ formatPercent(category.progress) }}</strong>
            </div>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.recentNotes') }}</h2>
              <p>{{ t('dashboard.latestUpdatedNotes') }}</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.recentNotes?.length"
            class="compact"
            :title="t('dashboard.noNotes')"
            :description="t('dashboard.createNotesHere')"
          />
          <div v-else class="dashboard-list">
            <RouterLink v-for="note in summary.recentNotes" :key="note.id" :to="{ name: 'note-detail', params: { id: note.id } }">
              <b>{{ note.title }}</b>
              <span>{{ note.topicTitle }} - {{ t(`enum.difficulty.${note.difficulty}`) }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.questionsDueToday') }}</h2>
              <p>{{ t('dashboard.questionsReadyForReview', { count: formatNumber(summary.totalQuestionsDueToday) }) }}</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.questionsDueToday?.length"
            class="compact"
            :title="t('dashboard.nothingDue')"
            :description="t('dashboard.noReviewQuestionsDue')"
          />
          <div v-else class="dashboard-list">
            <RouterLink
              v-for="question in summary.questionsDueToday"
              :key="question.id"
              :to="{ name: 'note-detail', params: { id: question.noteId } }"
            >
              <MarkdownViewer class="question-title-preview markdown-compact" :value="question.questionType === 'FLASHCARD' ? question.frontText : question.questionText" />
              <span>{{ question.noteTitle }} - {{ t(`enum.questionType.${question.questionType}`) }} - {{ t(`enum.difficulty.${question.difficulty}`) }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.hardestQuestions') }}</h2>
              <p>{{ t('dashboard.hardestQuestionsDescription') }}</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.hardestQuestions?.length"
            class="compact"
            :title="t('dashboard.noMissesLogged')"
            :description="t('dashboard.hardestQuestionsEmpty')"
          />
          <div v-else class="dashboard-list">
            <RouterLink
              v-for="question in summary.hardestQuestions"
              :key="question.id"
              :to="{ name: 'note-detail', params: { id: question.noteId } }"
            >
              <MarkdownViewer class="question-title-preview markdown-compact" :value="question.questionType === 'FLASHCARD' ? question.frontText : question.questionText" />
              <span>{{ question.noteTitle }} - {{ t(`enum.questionType.${question.questionType}`) }} - {{ t(`enum.difficulty.${question.difficulty}`) }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>{{ t('dashboard.recentTestResults') }}</h2>
              <p>{{ t('dashboard.latestSubmittedTests') }}</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.recentTestResults?.length"
            class="compact"
            :title="t('dashboard.noTestsSubmitted')"
            :description="t('dashboard.noTestsSubmittedDescription')"
          />
          <div v-else class="dashboard-list">
            <RouterLink v-for="test in summary.recentTestResults" :key="test.id" :to="{ name: 'test-result', params: { id: test.id } }">
              <b>{{ test.title }}</b>
              <span>{{ test.topicTitle }} - {{ formatPercent(test.score) }}</span>
            </RouterLink>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>
