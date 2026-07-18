<script setup>
import { computed, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';
import { useI18n } from './i18n';

const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const mobileNavigationOpen = ref(false);
const isAuthenticated = computed(() => Boolean(auth.user));
const userInitials = computed(() => {
  const name = auth.user?.displayName?.trim();
  if (!name) return 'U';
  return name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
});
const { locale, setLocale, t } = useI18n();

const navigationGroups = computed(() => [
  { label: t('app.nav.workspace'), items: [
    { name: 'dashboard', label: t('app.dashboard') },
    { name: 'learn', label: t('learn.title') },
    { name: 'tests', label: t('learn.tests') },
  ] },
  { label: t('app.nav.knowledge'), items: [
    { name: 'topics', label: t('app.topics') },
    { name: 'notes', label: t('app.notes') },
    { name: 'skills', label: t('app.skills') },
    { name: 'study-plans', label: t('app.plans') },
  ] },
  { label: t('app.nav.manage'), items: [
    { name: 'tags', label: t('app.tags') },
    { name: 'settings', label: t('app.settings') },
  ] },
]);

const bottomNavigationItems = computed(() => [
  { name: 'dashboard', label: t('app.dashboard'), icon: 'dashboard' },
  { name: 'learn', label: t('learn.title'), icon: 'learn' },
  { name: 'notes', label: t('app.notes'), icon: 'notes' },
  { name: 'topics', label: t('app.topics'), icon: 'topics' },
]);

watch(() => route.fullPath, () => {
  mobileNavigationOpen.value = false;
});

async function logout() {
  await auth.logout();
  router.replace({ name: 'login' });
}
</script>

<template>
  <a class="skip-link" href="#main-content">{{ t('a11y.skipToMainContent') }}</a>
  <div v-if="isAuthenticated" class="app-shell">
    <header class="mobile-header">
      <RouterLink class="brand" to="/">
        <span class="brand-mark" aria-hidden="true">LN</span>
        <span>{{ t('app.brand') }}</span>
      </RouterLink>
      <button class="icon-button mobile-menu-button" type="button" :aria-expanded="mobileNavigationOpen" aria-controls="primary-navigation" :aria-label="mobileNavigationOpen ? t('a11y.closeNavigation') : t('a11y.openNavigation')" @click="mobileNavigationOpen = !mobileNavigationOpen">
        <svg v-if="!mobileNavigationOpen" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18" /></svg>
      </button>
    </header>
    <div v-if="mobileNavigationOpen" class="navigation-scrim" aria-hidden="true" @click="mobileNavigationOpen = false"></div>
    <aside id="primary-navigation" :class="['app-sidebar', { open: mobileNavigationOpen }]">
      <RouterLink class="brand desktop-brand" to="/">
        <span class="brand-mark" aria-hidden="true">LN</span>
        <span>{{ t('app.brand') }}</span>
      </RouterLink>
      <nav class="main-nav" aria-label="Primary navigation">
        <section v-for="group in navigationGroups" :key="group.label" class="nav-group">
          <h2>{{ group.label }}</h2>
          <RouterLink v-for="item in group.items" :key="item.name" :to="{ name: item.name }">{{ item.label }}</RouterLink>
        </section>
      </nav>
      <div class="user-menu">
        <div class="user-summary">
          <span class="user-avatar" aria-hidden="true">{{ userInitials }}</span>
          <span class="user-copy"><strong>{{ auth.user.displayName }}</strong><small>{{ auth.user.email }}</small></span>
        </div>
        <div class="user-actions">
          <label class="language-control"><span class="sr-only">{{ t('app.language') }}</span><select :value="locale" @change="setLocale($event.target.value)"><option value="vi">{{ t('locale.vi') }}</option><option value="en">{{ t('locale.en') }}</option></select></label>
          <button class="secondary" type="button" @click="logout">{{ t('app.logout') }}</button>
        </div>
      </div>
    </aside>
    <div id="main-content" class="app-main" tabindex="-1"><RouterView /></div>
    <nav class="bottom-nav" :aria-label="t('app.nav.workspace')">
      <RouterLink v-for="item in bottomNavigationItems" :key="item.name" :to="{ name: item.name }" class="bottom-nav-link">
        <svg v-if="item.icon === 'dashboard'" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 13h6V4H4v9Zm10 7h6V4h-6v16ZM4 20h6v-3H4v3Z" /></svg>
        <svg v-else-if="item.icon === 'learn'" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5A3.5 3.5 0 0 1 8.5 2H20v16H8.5A3.5 3.5 0 0 0 5 21.5v-16Z" /><path d="M5 5.5A3.5 3.5 0 0 0 1.5 2H4" /></svg>
        <svg v-else-if="item.icon === 'notes'" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h9l3 3v15H6V3Z" /><path d="M14 3v4h4M9 12h6M9 16h6" /></svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v4H4V5Zm0 6h16v8H4v-8Z" /><path d="M8 5v14M16 5v14" /></svg>
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
  <div v-else id="main-content" tabindex="-1"><RouterView /></div>
</template>
