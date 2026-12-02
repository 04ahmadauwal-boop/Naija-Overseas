import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  // The hosted backend sleeps when idle and can take ~40s to wake.
  // Give it time, but never leave a request (and its spinner) hanging forever.
  timeout: 90000,
});

// Wake the backend early (fire-and-forget) so it is ready by the time someone signs in.
let warmedUp = false;
export function warmUpApi() {
  if (warmedUp) return;
  warmedUp = true;
  api.get('/health', { timeout: 90000 }).catch(() => {});
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  // File uploads (photos, intro videos) can legitimately take minutes on slow connections
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) config.timeout = 0;
  return config;
});

// Auto-logout on expired/invalid token
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      const msg = err.response?.data?.message || '';
      if (msg.includes('token') || msg.includes('authorized')) {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        window.location.href = '/login?session=expired';
      }
    }
    return Promise.reject(err);
  }
);

export default api;
