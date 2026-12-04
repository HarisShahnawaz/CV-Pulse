import { api } from './axios';

export async function deleteMyAccount() {
  const { data } = await api.delete('/users/me');
  return data;
}
