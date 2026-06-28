import api from '../api';

export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];

export const NOTE_TEMPLATE = `## Concept


## Example


## Common mistake


## Interview question


## My explanation

`;

export function listNotes(params = {}) {
  return api.get('/api/notes', { params });
}

export function getNote(id) {
  return api.get(`/api/notes/${id}`);
}

export function createNote(payload) {
  return api.post('/api/notes', payload);
}

export function updateNote(id, payload) {
  return api.put(`/api/notes/${id}`, payload);
}

export function deleteNote(id) {
  return api.delete(`/api/notes/${id}`);
}

export function addNoteTags(id, tags) {
  return api.post(`/api/notes/${id}/tags`, { tags });
}

export function removeNoteTag(id, tagId) {
  return api.delete(`/api/notes/${id}/tags/${tagId}`);
}

export function exportNotesJson() {
  return api.get('/api/notes/export');
}

export function importNotesJson(payload) {
  return api.post('/api/notes/import', payload);
}

export function exportNoteMarkdown(id) {
  return api.get(`/api/notes/${id}/export.md`, { responseType: 'blob' });
}

export function importNoteMarkdown(payload) {
  return api.post('/api/notes/import/markdown', payload);
}
