import axios from 'axios';

const envBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();
if (!envBaseUrl && !import.meta.env.DEV) {
  console.error('VITE_API_BASE_URL is not configured in production environment.');
}
export const API_BASE_URL = envBaseUrl
  ? envBaseUrl.replace(/\/+$/, '')
  : import.meta.env.DEV
    ? 'http://localhost:8080'
    : '';

export const WS_BASE_URL = (import.meta.env.VITE_WS_URL?.trim() || (API_BASE_URL ? `${API_BASE_URL}/ws` : '/ws')).replace(/\/+$/, '');

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('hm_auth_user');
  if (raw) {
    try {
      const user = JSON.parse(raw);
      if (user?.token) {
        config.headers.Authorization = `Bearer ${user.token}`;
      }
    } catch {
      // ignore corrupted storage
    }
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err?.response?.status === 401 && !window.location.pathname.startsWith('/menu')) {
      localStorage.removeItem('hm_auth_user');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

export function getApiErrorMessage(err: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; fieldErrors?: Record<string, string> } | undefined;
    if (data?.fieldErrors) {
      const first = Object.values(data.fieldErrors)[0];
      if (first) return first;
    }
    if (data?.message) return data.message;
    if (err.message) return err.message;
  }
  if (err instanceof Error) return err.message;
  return fallback;
}
