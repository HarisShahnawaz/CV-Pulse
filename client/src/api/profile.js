import { api } from './axios';

export async function updateProfile(payload) {
  const { data } = await api.put('/profile', payload);
  return data.user;
}
