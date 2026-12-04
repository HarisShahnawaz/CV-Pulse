import { api } from './axios';

export async function listApplications(status) {
  const params = status ? { status } : {};
  const { data } = await api.get('/applications', { params });
  return data.applications;
}

export async function createDraft(payload) {
  const { data } = await api.post('/applications/draft', payload);
  return data;
}

export async function updateApplication(id, payload) {
  const { data } = await api.put(`/applications/${id}`, payload);
  return data.application;
}

export async function deleteApplication(id) {
  const { data } = await api.delete(`/applications/${id}`);
  return data;
}

export async function regenerateDraft(id, tone = 'professional') {
  const { data } = await api.post(`/applications/${id}/regenerate`, { tone });
  return data.application;
}

export async function sendApplication(id, includeFooter = true) {
  const { data } = await api.post(`/applications/${id}/send`, {
    includeFooter,
  });
  return data;
}

export async function getApplicationStats() {
  const { data } = await api.get('/applications/stats');
  return data;
}
