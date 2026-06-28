<script setup>
import { computed, onMounted, ref } from 'vue';
import api from '../api';
import { useI18n } from '../i18n';
import EmptyState from '../components/EmptyState.vue';
import MarkdownViewer from '../components/MarkdownViewer.vue';

const summary = ref(null);
const loading = ref(true);
const error = ref('');
const { t } = useI18n();

const topicLabels = {
  NOT_STARTED: 'Not started',
  LEARNING: 'Learning',
  REVIEWING: 'Reviewing',
  DONE: 'Done',
};

const difficultyLabels = {
  EASY: 'Easy',
  MEDIUM: 'Medium',
  HARD: 'Hard',
};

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
    error.value = e.response?.data?.message || 'Cannot load dashboard.';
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
    <p v-else-if="loading">Loading...</p>

    <EmptyState
      v-else-if="!hasData"
      title="No learning data yet"
      description="Create topics, notes, questions, skills, or study logs to fill this dashboard."
    >
      <RouterLink class="button-link" :to="{ name: 'topics' }">Add topic</RouterLink>
    </EmptyState>

    <template v-else>
      <section class="stats dashboard-stats">
        <article><b>{{ summary.totalTopics }}</b><span>Topics</span></article>
        <article><b>{{ summary.totalNotes }}</b><span>Notes</span></article>
        <article><b>{{ summary.totalQuestionsDueToday }}</b><span>Due today</span></article>
        <article><b>{{ summary.totalActiveQuestions }}</b><span>Active questions</span></article>
        <article><b>{{ summary.totalArchivedQuestions }}</b><span>Archived questions</span></article>
        <article><b>{{ summary.totalMultipleChoiceQuestions }}</b><span>Multiple choice</span></article>
        <article><b>{{ summary.totalEssayQuestions }}</b><span>Essays</span></article>
        <article><b>{{ summary.totalFlashcards }}</b><span>Flashcards</span></article>
        <article><b>{{ summary.reviewAccuracy ?? '-' }}{{ summary.reviewAccuracy == null ? '' : '%' }}</b><span>Accuracy</span></article>
        <article><b>{{ summary.completedSkills }}/{{ summary.totalSkills }}</b><span>Skills done</span></article>
        <article><b>{{ summary.studyMinutesToday }}</b><span>Minutes today</span></article>
        <article><b>{{ summary.studyMinutesThisWeek }}</b><span>Minutes this week</span></article>
        <article><b>{{ summary.reviewSessionsThisWeek }}</b><span>Sessions this week</span></article>
        <article><b>{{ summary.testsCompletedThisWeek }}</b><span>Tests this week</span></article>
        <article><b>{{ summary.averageTestScore }}%</b><span>Average test score</span></article>
        <article><b>{{ summary.bestTestTopic || '-' }}</b><span>Best topic</span></article>
        <article><b>{{ summary.weakestTestTopic || '-' }}</b><span>Weakest topic</span></article>
      </section>

      <section class="dashboard-grid">
        <article class="panel chart-panel">
          <div class="section-header">
            <div>
              <h2>Topics by status</h2>
              <p>{{ summary.totalTopics }} topics tracked</p>
            </div>
          </div>
          <div class="bar-chart">
            <div v-for="(count, status) in summary.topicsByStatus" :key="status" class="bar-row">
              <span>{{ topicLabels[status] || status }}</span>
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
              <h2>Notes by difficulty</h2>
              <p>{{ summary.totalNotes }} notes captured</p>
            </div>
          </div>
          <div class="bar-chart">
            <div v-for="(count, difficulty) in summary.notesByDifficulty" :key="difficulty" class="bar-row">
              <span>{{ difficultyLabels[difficulty] || difficulty }}</span>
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
              <h2>Skill progress</h2>
              <p>{{ summary.completedSkills }} of {{ summary.totalSkills }} completed</p>
            </div>
            <strong>{{ skillProgress }}%</strong>
          </div>
          <div class="progress-track dashboard-progress">
            <i :class="progressClass(skillProgress)" :style="{ width: `${skillProgress}%` }"></i>
          </div>

          <EmptyState
            v-if="!summary.skillsByCategory?.length"
            class="compact"
            title="No skills yet"
            description="Add skill checklist items to see category progress."
          />
          <div v-else class="skill-progress-list">
            <div v-for="category in summary.skillsByCategory" :key="category.category" class="skill-progress-row">
              <div>
                <b>{{ category.category }}</b>
                <span>{{ category.completed }}/{{ category.total }} done</span>
              </div>
              <div class="progress-track">
                <i :class="progressClass(category.progress)" :style="{ width: `${category.progress}%` }"></i>
              </div>
              <strong>{{ category.progress }}%</strong>
            </div>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>Recent notes</h2>
              <p>Latest updated notes</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.recentNotes?.length"
            class="compact"
            title="No notes"
            description="Create notes to see them here."
          />
          <div v-else class="dashboard-list">
            <RouterLink v-for="note in summary.recentNotes" :key="note.id" :to="{ name: 'note-detail', params: { id: note.id } }">
              <b>{{ note.title }}</b>
              <span>{{ note.topicTitle }} - {{ note.difficulty }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>Questions due today</h2>
              <p>{{ summary.totalQuestionsDueToday }} questions ready for review</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.questionsDueToday?.length"
            class="compact"
            title="Nothing due"
            description="No review questions are due today."
          />
          <div v-else class="dashboard-list">
            <RouterLink
              v-for="question in summary.questionsDueToday"
              :key="question.id"
              :to="{ name: 'note-detail', params: { id: question.noteId } }"
            >
              <MarkdownViewer class="question-title-preview markdown-compact" :value="question.questionType === 'FLASHCARD' ? question.frontText : question.questionText" />
              <span>{{ question.noteTitle }} - {{ question.questionType?.replace('_', ' ') }} - {{ question.difficulty }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>Hardest questions</h2>
              <p>Based on incorrect multiple choice review logs</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.hardestQuestions?.length"
            class="compact"
            title="No misses logged"
            description="Hardest questions appear after incorrect reviews."
          />
          <div v-else class="dashboard-list">
            <RouterLink
              v-for="question in summary.hardestQuestions"
              :key="question.id"
              :to="{ name: 'note-detail', params: { id: question.noteId } }"
            >
              <MarkdownViewer class="question-title-preview markdown-compact" :value="question.questionType === 'FLASHCARD' ? question.frontText : question.questionText" />
              <span>{{ question.noteTitle }} - {{ question.questionType?.replace('_', ' ') }} - {{ question.difficulty }}</span>
            </RouterLink>
          </div>
        </article>

        <article class="panel">
          <div class="section-header">
            <div>
              <h2>Recent test results</h2>
              <p>Latest submitted tests</p>
            </div>
          </div>
          <EmptyState
            v-if="!summary.recentTestResults?.length"
            class="compact"
            title="No tests submitted"
            description="Create and submit a test to see results."
          />
          <div v-else class="dashboard-list">
            <RouterLink v-for="test in summary.recentTestResults" :key="test.id" :to="{ name: 'test-result', params: { id: test.id } }">
              <b>{{ test.title }}</b>
              <span>{{ test.topicTitle }} - {{ test.score }}%</span>
            </RouterLink>
          </div>
        </article>
      </section>
    </template>
  </main>
</template>
