import { api } from './axios';

export async function listResumes() {
  const { data } = await api.get('/resumes');
  return data.resumes;
}

export async function uploadResume(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await api.post('/resumes', formData, {
    headers: { 'Content-Type': undefined },
  });
  return data.resume;
}

export async function setPrimaryResume(id) {
  const { data } = await api.patch(`/resumes/${id}/primary`);
  return data.resume;
}

export async function deleteResume(id) {
  const { data } = await api.delete(`/resumes/${id}`);
  return data;
}

export async function getFixContext(id) {
  const { data } = await api.get(`/resumes/${id}/fix-context`);
  return data;
}

export async function previewFixedCv(id, payload) {
  const { data } = await api.post(`/resumes/${id}/fix-preview`, payload);
  return data;
}

export async function applyFixedCv(id, payload) {
  const { data } = await api.post(`/resumes/${id}/fix-apply`, payload);
  return data;
}

export function getResumeDownloadUrl(id, format = 'pdf') {
  const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return `${baseURL}/resumes/${id}/download?format=${format}`;
}
//check