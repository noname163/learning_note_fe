<script setup>
import { ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
const auth = useAuthStore();
const route = useRoute();
const router = useRouter();

async function submit() {
  error.value = '';
  submitting.value = true;
  try {
    await auth.login({ email: email.value, password: password.value });
    router.replace(typeof route.query.redirect === 'string' ? route.query.redirect : '/');
  } catch (e) {
    error.value = e.response?.data?.message || 'Đăng nhập thất bại.';
  } finally { submitting.value = false; }
}
</script>

<template>
  <main class="auth"><section>
    <h1>Đăng nhập</h1><p>Tiếp tục với ghi chú học tập của bạn.</p>
    <form @submit.prevent="submit">
      <label>Email<input v-model.trim="email" type="email" autocomplete="email" required></label>
      <label>Mật khẩu<input v-model="password" type="password" autocomplete="current-password" required></label>
      <button :disabled="submitting">{{ submitting ? 'Đang đăng nhập…' : 'Đăng nhập' }}</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
    <p>Chưa có tài khoản? <RouterLink to="/register">Đăng ký</RouterLink></p>
  </section></main>
</template>
