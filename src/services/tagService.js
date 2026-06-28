import api from '../api';

export function listTags(params = {}) {
  return api.get('/api/tags', { params });
}

export function getTag(id) {
  return api.get(`/api/tags/${id}`);
}

export function createTag(payload) {
  return api.post('/api/tags', payload);
}

export function updateTag(id, payload) {
  return api.put(`/api/tags/${id}`, payload);
}

export function deleteTag(id) {
  return api.delete(`/api/tags/${id}`);
}
