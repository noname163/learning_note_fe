import { defineStore } from 'pinia';
import api from '../api';

export const useAuthStore = defineStore('auth', {
  state: () => ({ user: null, initialized: false }),
  actions: {
    async initialize() {
      if (this.initialized) return;
      try {
        this.user = (await api.get('/auth/me')).data;
      } catch {
        this.user = null;
      } finally {
        this.initialized = true;
      }
    },
    async login(credentials) {
      const { data } = await api.post('/auth/login', credentials);
      this.user = data.user;
      this.initialized = true;
    },
    async register(payload) {
      const { data } = await api.post('/auth/register', payload);
      this.user = data.user;
      this.initialized = true;
    },
    async logout() {
      try { await api.post('/auth/logout'); } finally {
        this.user = null;
        this.initialized = true;
      }
    },
  },
});
