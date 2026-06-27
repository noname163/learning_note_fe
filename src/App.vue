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
    <RouterLink class="brand" to="/">Learning Notes</RouterLink>
    <div class="user-menu">
      <span>{{ auth.user.displayName }} <small>({{ auth.user.email }})</small></span>
      <button @click="logout">Đăng xuất</button>
    </div>
  </header>
  <RouterView />
</template>
