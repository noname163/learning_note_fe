import api from '../api';

export const QUESTION_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
export const REVIEW_RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export function listQuestions(params = {}) {
  return api.get('/api/questions', { params });
}

export function reviewTodayQuestions() {
  return api.get('/api/questions/review-today');
}

export function createQuestion(payload) {
  return api.post('/api/questions', payload);
}

export function updateQuestion(id, payload) {
  return api.put(`/api/questions/${id}`, payload);
}

export function deleteQuestion(id) {
  return api.delete(`/api/questions/${id}`);
}

export function reviewQuestion(id, rating) {
  return api.post(`/api/questions/${id}/review`, { rating });
}
