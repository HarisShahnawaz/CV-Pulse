import { api } from './axios';

export async function listContacts(params = {}) {
  const { data } = await api.get('/contacts', { params });
  return data;
}

export async function createContact(payload) {
  const { data } = await api.post('/contacts', payload);
  return data.contact;
}

export async function importContactsCsv(csvText) {
  const { data } = await api.post('/contacts/import', { csvText });
  return data;
}

export async function extractJobPost(jobText) {
  const { data } = await api.post('/contacts/extract-job', { jobText });
  return data;
}

export async function reportContact(id, reason) {
  const { data } = await api.post(`/contacts/${id}/report`, { reason });
  return data;
}

export async function optOutContact(id, reason) {
  const { data } = await api.post(`/contacts/${id}/opt-out`, { reason });
  return data;
}
