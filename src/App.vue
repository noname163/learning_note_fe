<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';
import { useI18n } from './i18n';

const auth = useAuthStore();
const router = useRouter();
const isAuthenticated = computed(() => Boolean(auth.user));
const { locale, setLocale, t } = useI18n();

async function logout() {
  await auth.logout();
  router.replace({ name: 'login' });
}
</script>

<template>
  <header v-if="isAuthenticated" class="app-header">
    <nav class="main-nav">
      <RouterLink class="brand" to="/">{{ t('app.brand') }}</RouterLink>
      <RouterLink to="/">{{ t('app.dashboard') }}</RouterLink>
      <RouterLink :to="{ name: 'topics' }">{{ t('app.topics') }}</RouterLink>
      <RouterLink :to="{ name: 'notes' }">{{ t('app.notes') }}</RouterLink>
      <RouterLink :to="{ name: 'questions' }">Questions</RouterLink>
      <RouterLink :to="{ name: 'learn' }">Learn</RouterLink>
      <RouterLink :to="{ name: 'tests' }">Tests</RouterLink>
      <RouterLink :to="{ name: 'review-today' }">{{ t('app.review') }}</RouterLink>
      <RouterLink :to="{ name: 'skills' }">{{ t('app.skills') }}</RouterLink>
      <RouterLink :to="{ name: 'study-plans' }">{{ t('app.plans') }}</RouterLink>
      <RouterLink :to="{ name: 'daily-log' }">{{ t('app.dailyLog') }}</RouterLink>
      <RouterLink :to="{ name: 'tags' }">{{ t('app.tags') }}</RouterLink>
      <RouterLink :to="{ name: 'settings' }">{{ t('app.settings') }}</RouterLink>
    </nav>
    <div class="user-menu">
      <select :value="locale" :aria-label="t('app.language')" @change="setLocale($event.target.value)">
        <option value="vi">VI</option>
        <option value="en">EN</option>
      </select>
      <span>{{ auth.user.displayName }} <small>({{ auth.user.email }})</small></span>
      <button @click="logout">{{ t('app.logout') }}</button>
    </div>
  </header>
  <RouterView />
</template>
