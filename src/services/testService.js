import api from '../api';

export const TEST_MODES = ['PRACTICE_TEST', 'EXAM_TEST'];
export const TEST_STATUSES = ['CREATED', 'IN_PROGRESS', 'SUBMITTED', 'CANCELLED'];
export const SELF_RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export function listTests() {
  return api.get('/api/tests');
}

export function createTest(payload) {
  return api.post('/api/tests', payload);
}

export function getTest(id) {
  return api.get(`/api/tests/${id}`);
}

export function startTest(id) {
  return api.post(`/api/tests/${id}/start`);
}

export function answerTestItem(testId, itemId, payload) {
  return api.post(`/api/tests/${testId}/items/${itemId}/answer`, payload);
}

export function submitTest(id) {
  return api.post(`/api/tests/${id}/submit`);
}

export function getTestResult(id) {
  return api.get(`/api/tests/${id}/result`);
}

export function deleteTest(id) {
  return api.delete(`/api/tests/${id}`);
}
