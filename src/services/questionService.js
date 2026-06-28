import api from '../api';

export const QUESTION_DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];
export const QUESTION_TYPES = ['MULTIPLE_CHOICE', 'ESSAY', 'FLASHCARD'];
export const REVIEW_RATINGS = ['AGAIN', 'HARD', 'GOOD', 'EASY'];

export function listQuestions(params = {}) {
  if (params.topicId && params.topicScoped) return api.get(`/api/topics/${params.topicId}/questions`);
  if (params.noteId && params.noteScoped !== false) return api.get(`/api/notes/${params.noteId}/questions`);
  return api.get('/api/questions', { params });
}

export function reviewTodayQuestions() {
  return api.get('/api/questions/review-today');
}

export function createQuestion(payload) {
  if (payload.noteId) return api.post(`/api/notes/${payload.noteId}/questions`, payload);
  if (payload.topicId && payload.sourceType === 'TOPIC') return api.post(`/api/topics/${payload.topicId}/questions`, payload);
  return api.post('/api/questions', payload);
}

export function updateQuestion(id, payload) {
  return api.put(`/api/questions/${id}`, payload);
}

export function deleteQuestion(id) {
  return api.delete(`/api/questions/${id}`);
}

export function archiveQuestion(id) {
  return api.patch(`/api/questions/${id}/archive`);
}

export function restoreQuestion(id) {
  return api.patch(`/api/questions/${id}/restore`);
}

export function reviewQuestion(id, rating, extra = {}) {
  return api.post(`/api/questions/${id}/review`, { rating, ...extra });
}

export function createLearnSession(payload) {
  return api.post('/api/learn/sessions', payload);
}

export function getLearnSession(id) {
  return api.get(`/api/learn/sessions/${id}`);
}

export function answerLearnSession(sessionId, questionId, payload) {
  return api.post(`/api/learn/sessions/${sessionId}/items/${questionId}/answer`, payload);
}

export function finishLearnSession(sessionId) {
  return api.post(`/api/learn/sessions/${sessionId}/finish`);
}
