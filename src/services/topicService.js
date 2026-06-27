import api from '../api';

export const PRIORITIES = ['LOW', 'MEDIUM', 'HIGH'];
export const STATUSES = ['NOT_STARTED', 'LEARNING', 'REVIEWING', 'DONE'];

export function listTopics(params = {}) {
  return api.get('/api/topics', { params });
}

export function getTopic(id) {
  return api.get(`/api/topics/${id}`);
}

export function createTopic(payload) {
  return api.post('/api/topics', payload);
}

export function updateTopic(id, payload) {
  return api.put(`/api/topics/${id}`, payload);
}

export function deleteTopic(id) {
  return api.delete(`/api/topics/${id}`);
}
