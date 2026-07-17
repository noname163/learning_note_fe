import axios from 'axios';
import { i18n } from './i18n';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

export function buildUrl(path, query) {
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);

  Object.entries(query || {}).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    url.searchParams.set(key, value);
  });

  return url;
}

export function pageNumber(page) {
  return page?.page ?? page?.number ?? 0;
}

export function pageItems(page) {
  return page?.content || [];
}

export function errorMessage(error, fallback = i18n.global.t('api.errors.requestFailed')) {
  const messageCode = error.response?.data?.messageCode;
  if (messageCode && i18n.global.te(messageCode)) {
    return i18n.global.t(messageCode);
  }
  return error.response?.data?.message || fallback;
}

const api = axios.create({
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  if (config.url?.startsWith('/')) {
    const url = buildUrl(config.url, config.params);
    config.url = url.toString();
    config.params = undefined;
  }
  return config;
});

api.interceptors.response.use((response) => {
  if (response.data?.status && Object.prototype.hasOwnProperty.call(response.data, 'data')) {
    response.data = response.data.data;
  }
  return response;
});

export default api;
