import api from '../api';

const base = '/api/content-templates';

export const listTemplates = (params) => api.get(base, { params });
export const availableTemplates = (editorContext, contentType = 'MARKDOWN') => api.get(`${base}/available`, { params: { editorContext, contentType } });
export const createTemplate = (data) => api.post(base, data);
export const createTemplateFromContent = (data) => api.post(`${base}/from-content`, data);
export const updateTemplate = (id, data) => api.put(`${base}/${id}`, data);
export const deleteTemplate = (id) => api.delete(`${base}/${id}`);
export const archiveTemplate = (id) => api.patch(`${base}/${id}/archive`);
export const restoreTemplate = (id) => api.patch(`${base}/${id}/restore`);
export const duplicateTemplate = (id) => api.post(`${base}/${id}/duplicate`);
export const setDefaultTemplate = (id) => api.post(`${base}/${id}/set-default`);
export const applyTemplate = (id, variables = {}) => api.post(`${base}/${id}/apply`, { variables });
export const markTemplateUsed = (id) => api.post(`${base}/${id}/use`);
