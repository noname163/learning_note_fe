<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useI18n } from '../i18n';
import { useAuthStore } from '../stores/auth';

const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();
const { t } = useI18n();

async function submit() {
  error.value = '';
  submitting.value = true;
  try {
    await auth.login({ email: email.value, password: password.value });
    router.replace(typeof route.query.redirect === 'string' ? route.query.redirect : '/');
  } catch (e) {
    error.value = e.response?.data?.message || 'Login failed.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="auth">
    <section>
      <h1>{{ t('auth.login') }}</h1>
      <p>{{ t('auth.loginSubtitle') }}</p>
      <form @submit.prevent="submit">
        <label>Email<input v-model.trim="email" type="email" autocomplete="email" required /></label>
        <label>{{ t('auth.password') }}<input v-model="password" type="password" autocomplete="current-password" required /></label>
        <button :disabled="submitting">{{ submitting ? t('auth.loggingIn') : t('auth.login') }}</button>
      </form>
      <p v-if="error" class="error">{{ error }}</p>
      <p>{{ t('auth.noAccount') }} <RouterLink to="/register">{{ t('auth.register') }}</RouterLink></p>
    </section>
  </main>
</template>
