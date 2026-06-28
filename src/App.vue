<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from './stores/auth';

const auth = useAuthStore();
const router = useRouter();
const isAuthenticated = computed(() => Boolean(auth.user));

async function logout() {
  await auth.logout();
  router.replace({ name: 'login' });
}
</script>

<template>
  <header v-if="isAuthenticated" class="app-header">
    <nav class="main-nav">
      <RouterLink class="brand" to="/">Learning Notes</RouterLink>
      <RouterLink to="/">Dashboard</RouterLink>
      <RouterLink :to="{ name: 'topics' }">Topics</RouterLink>
      <RouterLink :to="{ name: 'notes' }">Notes</RouterLink>
      <RouterLink :to="{ name: 'review-today' }">Review</RouterLink>
      <RouterLink :to="{ name: 'skills' }">Skills</RouterLink>
      <RouterLink :to="{ name: 'study-plans' }">Plans</RouterLink>
      <RouterLink :to="{ name: 'daily-log' }">Daily Log</RouterLink>
      <RouterLink :to="{ name: 'tags' }">Tags</RouterLink>
    </nav>
    <div class="user-menu">
      <span>{{ auth.user.displayName }} <small>({{ auth.user.email }})</small></span>
      <button @click="logout">Đăng xuất</button>
    </div>
  </header>
  <RouterView />
</template>
