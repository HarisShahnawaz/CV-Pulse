import { api } from './axios';

export async function startGoogleLogin() {
  const { data } = await api.post('/auth/google');
  return data;
}

export async function fetchCurrentUser() {
  const { data } = await api.get('/auth/me');
  return data.user;
}

export async function logoutUser() {
  const { data } = await api.post('/auth/logout');
  return data;
}
