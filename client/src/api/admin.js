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

export async function listAdminUsers(params = {}) {
  const { data } = await api.get('/admin/users', { params });
  return data;
}

export async function updateAdminUserRole(id, role) {
  const { data } = await api.patch(`/admin/users/${id}/role`, { role });
  return data.user;
}

export async function updateAdminUserStatus(id, status) {
  const { data } = await api.patch(`/admin/users/${id}/status`, { status });
  return data.user;
}

export async function listAdminHistory(params = {}) {
  const { data } = await api.get('/admin/history', { params });
  return data;
}

export async function getAdminTraffic(days = 7) {
  const { data } = await api.get('/admin/traffic', { params: { days } });
  return data;
}

export async function listAdminFeedback(params = {}) {
  const { data } = await api.get('/admin/feedback', { params });
  return data.feedback;
}

export async function resolveAdminFeedback(id) {
  const { data } = await api.patch(`/admin/feedback/${id}/resolve`);
  return data.feedback;
}

export async function submitFeedback(payload) {
  const { data } = await api.post('/feedback', payload);
  return data.feedback;
}
