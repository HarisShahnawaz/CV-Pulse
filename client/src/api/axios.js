import axios from 'axios';

export const apiBaseURL =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? '/api' : 'http://localhost:5000/api');

export const api = axios.create({
  baseURL: apiBaseURL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === 'ERR_NETWORK'
        ? 'Cannot reach the API server. Make sure the backend is running on port 5000.'
        : error.message) ||
      'Something went wrong';
    return Promise.reject(Object.assign(error, { friendlyMessage: message }));
  }
);
