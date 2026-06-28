import api from '../api';

export const STUDY_PLAN_STATUSES = ['PLANNED', 'ACTIVE', 'COMPLETED', 'PAUSED'];
export const CONFIDENCE_VALUES = [1, 2, 3, 4, 5];

export function listStudyPlans() {
  return api.get('/api/study-plans');
}

export function createStudyPlan(payload) {
  return api.post('/api/study-plans', payload);
}

export function updateStudyPlan(id, payload) {
  return api.put(`/api/study-plans/${id}`, payload);
}

export function deleteStudyPlan(id) {
  return api.delete(`/api/study-plans/${id}`);
}

export function listStudyLogs() {
  return api.get('/api/study-logs');
}

export function listTodayStudyLogs() {
  return api.get('/api/study-logs/today');
}

export function createStudyLog(payload) {
  return api.post('/api/study-logs', payload);
}

export function updateStudyLog(id, payload) {
  return api.put(`/api/study-logs/${id}`, payload);
}

export function deleteStudyLog(id) {
  return api.delete(`/api/study-logs/${id}`);
}

export function getStudyStats() {
  return api.get('/api/study-logs/stats');
}
