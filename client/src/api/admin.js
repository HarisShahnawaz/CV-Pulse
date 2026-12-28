import { api } from './axios';

export async function listAdminContacts(params = {}) {
  const { data } = await api.get('/admin/contacts', { params });
  return data.contacts;
}

export async function approveContact(id) {
  const { data } = await api.post(`/admin/contacts/${id}/approve`);
  return data.contact;
}

export async function approveContactsBulk(ids) {
  const { data } = await api.post('/admin/contacts/approve-bulk', { ids });
  return data;
}

export async function rejectContact(id) {
  const { data } = await api.post(`/admin/contacts/${id}/reject`);
  return data;
}

export async function adminOptOutContact(id, reason) {
  const { data } = await api.post(`/admin/contacts/${id}/opt-out`, { reason });
  return data.contact;
}

export async function dismissContactReports(id) {
  const { data } = await api.post(`/admin/contacts/${id}/dismiss-reports`);
  return data.contact;
}

export async function updateAdminContact(id, payload) {
  const { data } = await api.put(`/admin/contacts/${id}`, payload);
  return data.contact;
}

export async function deleteAdminContact(id) {
  const { data } = await api.delete(`/admin/contacts/${id}`);
  return data;
}
