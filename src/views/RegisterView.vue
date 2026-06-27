<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '../stores/auth';

const displayName = ref('');
const email = ref('');
const password = ref('');
const error = ref('');
const submitting = ref(false);
const auth = useAuthStore();
const router = useRouter();

async function submit() {
  error.value = '';
  submitting.value = true;
  try {
    await auth.register({ displayName: displayName.value, email: email.value, password: password.value });
    router.replace('/');
  } catch (e) {
    error.value = e.response?.data?.message || 'Đăng ký thất bại.';
  } finally { submitting.value = false; }
}
</script>

<template>
  <main class="auth"><section>
    <h1>Tạo tài khoản</h1><p>Mật khẩu cần ít nhất 8 ký tự.</p>
    <form @submit.prevent="submit">
      <label>Tên hiển thị<input v-model.trim="displayName" maxlength="100" autocomplete="name" required></label>
      <label>Email<input v-model.trim="email" type="email" autocomplete="email" required></label>
      <label>Mật khẩu<input v-model="password" type="password" minlength="8" maxlength="72" autocomplete="new-password" required></label>
      <button :disabled="submitting">{{ submitting ? 'Đang tạo tài khoản…' : 'Đăng ký' }}</button>
    </form>
    <p v-if="error" class="error">{{ error }}</p>
    <p>Đã có tài khoản? <RouterLink to="/login">Đăng nhập</RouterLink></p>
  </section></main>
</template>
