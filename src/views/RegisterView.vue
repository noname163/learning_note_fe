<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useI18n } from '../i18n';
import { useAuthStore } from '../stores/auth';

const displayName = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
const auth = useAuthStore();
const router = useRouter();
const { t } = useI18n();

async function submit() {
  error.value = '';
  submitting.value = true;
  try {
    await auth.register({ displayName: displayName.value, email: email.value, password: password.value });
    router.replace('/');
  } catch (e) {
    error.value = e.response?.data?.message || 'Registration failed.';
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <main class="auth">
    <section>
      <h1>{{ t('auth.register') }}</h1>
      <p>{{ t('auth.registerSubtitle') }}</p>
      <form @submit.prevent="submit">
        <label>{{ t('auth.displayName') }}<input v-model.trim="displayName" maxlength="100" autocomplete="name" required /></label>
        <label>Email<input v-model.trim="email" type="email" autocomplete="email" required /></label>
        <label>{{ t('auth.password') }}<input v-model="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required /></label>
        <button :disabled="submitting">{{ submitting ? t('auth.creating') : t('auth.register') }}</button>
      </form>
      <p v-if="error" class="error">{{ error }}</p>
      <p>{{ t('auth.hasAccount') }} <RouterLink to="/login">{{ t('auth.login') }}</RouterLink></p>
    </section>
  </main>
</template>
