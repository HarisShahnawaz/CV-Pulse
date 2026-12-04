import { api } from './axios';

export function getGmailConnectUrl() {
  const baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
  return `${baseURL}/gmail/connect`;
}

export async function disconnectGmail() {
  const { data } = await api.post('/gmail/disconnect');
  return data.user;
}
