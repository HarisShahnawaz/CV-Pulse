import { api } from './axios';

export async function getLatestScore() {
  const { data } = await api.get('/scores/latest');
  return data;
}

export async function scoreResume(resumeId, targetRole) {
  const payload = targetRole ? { targetRole } : {};
  const { data } = await api.post(`/scores/${resumeId}`, payload);
  return data;
}
