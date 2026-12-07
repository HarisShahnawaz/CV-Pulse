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
//check