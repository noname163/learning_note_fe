import api from '../api';

export const SKILL_LEVELS = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED'];
export const SKILL_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];
export const CONFIDENCE_VALUES = [1, 2, 3, 4, 5];

export function listSkills(params = {}) {
  return api.get('/api/skills', { params });
}

export function getSkill(id) {
  return api.get(`/api/skills/${id}`);
}

export function createSkill(payload) {
  return api.post('/api/skills', payload);
}

export function updateSkill(id, payload) {
  return api.put(`/api/skills/${id}`, payload);
}

export function deleteSkill(id) {
  return api.delete(`/api/skills/${id}`);
}
