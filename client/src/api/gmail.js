import { api, apiBaseURL } from './axios';

export function getGmailConnectUrl() {
  return `${apiBaseURL}/gmail/connect`;
}

export async function disconnectGmail() {
  const { data } = await api.post('/gmail/disconnect');
  return data.user;
}
