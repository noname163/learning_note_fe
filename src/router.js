import { createRouter, createWebHistory } from 'vue-router';
import LoginView from './views/LoginView.vue';
import RegisterView from './views/RegisterView.vue';
import DashboardView from './views/DashboardView.vue';
import TopicDetailView from './views/TopicDetailView.vue';
import TopicListView from './views/TopicListView.vue';
import { useAuthStore } from './stores/auth';

const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: '/api/login', name: 'login', component: LoginView, meta: { guestOnly: true } },
    { path: '/api/register', name: 'register', component: RegisterView, meta: { guestOnly: true } },
    { path: '/', name: 'dashboard', component: DashboardView, meta: { requiresAuth: true } },
    { path: '/api/topics', name: 'topics', component: TopicListView, meta: { requiresAuth: true } },
    { path: '/api/topics/:id', name: 'topic-detail', component: TopicDetailView, meta: { requiresAuth: true } },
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
