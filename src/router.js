import { createRouter, createWebHistory } from 'vue-router';
import LoginView from './views/LoginView.vue';
import RegisterView from './views/RegisterView.vue';
import DashboardView from './views/DashboardView.vue';
import TopicDetailView from './views/TopicDetailView.vue';
import TopicListView from './views/TopicListView.vue';
import NoteDetailView from './views/NoteDetailView.vue';
import NoteEditorView from './views/NoteEditorView.vue';
import NoteListView from './views/NoteListView.vue';
import ReviewTodayView from './views/ReviewTodayView.vue';
import QuestionBankView from './views/QuestionBankView.vue';
import LearnView from './views/LearnView.vue';
import LearnSessionView from './views/LearnSessionView.vue';
import LearnSessionSummaryView from './views/LearnSessionSummaryView.vue';
import TestCreateView from './views/TestCreateView.vue';
import TestListView from './views/TestListView.vue';
import TestResultView from './views/TestResultView.vue';
import TestTakingView from './views/TestTakingView.vue';
import TagManagementView from './views/TagManagementView.vue';
import SkillChecklistView from './views/SkillChecklistView.vue';
import StudyPlanView from './views/StudyPlanView.vue';
import DailyLogView from './views/DailyLogView.vue';
import SettingsView from './views/SettingsView.vue';
import TemplateManagementView from './views/TemplateManagementView.vue';
import { useAuthStore } from './stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/', name: 'dashboard', component: DashboardView, meta: { requiresAuth: true } },
    { path: '/topics', name: 'topics', component: TopicListView, meta: { requiresAuth: true } },
    { path: '/topics/:id', name: 'topic-detail', component: TopicDetailView, meta: { requiresAuth: true } },
    { path: '/notes', name: 'notes', component: NoteListView, meta: { requiresAuth: true } },
    { path: '/notes/new', name: 'note-new', component: NoteEditorView, meta: { requiresAuth: true } },
    { path: '/notes/:id', name: 'note-detail', component: NoteDetailView, meta: { requiresAuth: true } },
    { path: '/notes/:id/edit', name: 'note-edit', component: NoteEditorView, meta: { requiresAuth: true } },
    { path: '/questions', name: 'questions', component: QuestionBankView, meta: { requiresAuth: true } },
    { path: '/learn/question-bank', name: 'learn-question-bank', component: QuestionBankView, meta: { requiresAuth: true } },
    { path: '/learn', name: 'learn', component: LearnView, meta: { requiresAuth: true } },
    { path: '/learn/session/:sessionId', name: 'learn-session', component: LearnSessionView, meta: { requiresAuth: true } },
    { path: '/learn/session/:sessionId/summary', name: 'learn-session-summary', component: LearnSessionSummaryView, meta: { requiresAuth: true } },
    { path: '/tests', name: 'tests', component: TestListView, meta: { requiresAuth: true } },
    { path: '/tests/create', name: 'test-create', component: TestCreateView, meta: { requiresAuth: true } },
    { path: '/tests/:id', name: 'test-taking', component: TestTakingView, meta: { requiresAuth: true } },
    { path: '/tests/:id/result', name: 'test-result', component: TestResultView, meta: { requiresAuth: true } },
    { path: '/review', name: 'review-today', component: ReviewTodayView, meta: { requiresAuth: true } },
    { path: '/skills', name: 'skills', component: SkillChecklistView, meta: { requiresAuth: true } },
    { path: '/study-plans', name: 'study-plans', component: StudyPlanView, meta: { requiresAuth: true } },
    { path: '/daily-log', name: 'daily-log', component: DailyLogView, meta: { requiresAuth: true } },
    { path: '/tags', name: 'tags', component: TagManagementView, meta: { requiresAuth: true } },
    { path: '/settings', name: 'settings', component: SettingsView, meta: { requiresAuth: true } },
    { path: '/settings/templates', name: 'settings-templates', component: TemplateManagementView, meta: { requiresAuth: true } },
    { path: '/templates', redirect: '/settings/templates' },
  ],
});

router.beforeEach(async (to) => {
  const auth = useAuthStore();
  await auth.initialize();
  if (to.meta.requiresAuth && !auth.user) return { name: 'login', query: { redirect: to.fullPath } };
  if (to.meta.guestOnly && auth.user) return { name: 'dashboard' };
  return true;
});

export default router;
