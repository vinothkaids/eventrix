import axios from 'axios';

const DEFAULT_BACKEND_URL = 'https://eventrix-97yr.onrender.com/api';

const resolveApiBaseUrl = () => {
  const configured = import.meta.env.VITE_API_URL;
  const raw = configured ? configured.trim() : DEFAULT_BACKEND_URL;

  if (import.meta.env.PROD && raw.startsWith('http://')) {
    throw new Error('Insecure VITE_API_URL in production. Must use https://');
  }

  const normalized = raw.replace(/\/+$/, '');
  return normalized.endsWith('/api') ? normalized : `${normalized}/api`;
};

const API_BASE_URL = resolveApiBaseUrl();

// Stored strictly in JS module memory (never localStorage)
let inMemoryCsrfToken = '';

export const setCsrfToken = (token) => {
  if (typeof token === 'string' && token.length > 0) {
    inMemoryCsrfToken = token;
  }
};

export const clearCsrfToken = () => {
  inMemoryCsrfToken = '';
};

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let csrfPromise = null;

export const ensureCsrfToken = async () => {
  if (inMemoryCsrfToken) return inMemoryCsrfToken;
  if (!csrfPromise) {
    csrfPromise = api
      .get('/auth/csrf-token')
      .then((res) => {
        const token = res.data?.csrfToken || '';
        setCsrfToken(token);
        return token;
      })
      .finally(() => {
        csrfPromise = null;
      });
  }
  return csrfPromise;
};

api.interceptors.request.use(async (config) => {
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  const method = (config.method || 'get').toUpperCase();
  const isMutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);
  const skipPreCsrfPaths = [
    '/auth/csrf-token',
    '/auth/login',
    '/auth/register',
    '/auth/forgot-password',
    '/auth/reset-password',
    '/contact',
  ];
  const shouldSkipPreCsrf = skipPreCsrfPaths.some((path) => config.url?.includes(path));

  if (isMutating) {
    if (!inMemoryCsrfToken && !shouldSkipPreCsrf) {
      try {
        await ensureCsrfToken();
      } catch {
        // Proceed; server will respond cleanly if CSRF bootstrap fails
      }
    }
    if (inMemoryCsrfToken) {
      config.headers['X-CSRF-Token'] = inMemoryCsrfToken;
    }
  }

  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrfToken) {
      setCsrfToken(response.data.csrfToken);
    }
    return response;
  },
  async (error) => {
    const originalRequest = error.config;
    if (
      error.response?.status === 403 &&
      error.response?.data?.message?.toLowerCase().includes('csrf') &&
      !originalRequest?._csrfRetried
    ) {
      originalRequest._csrfRetried = true;
      clearCsrfToken();
      await ensureCsrfToken();
      if (inMemoryCsrfToken) {
        originalRequest.headers['X-CSRF-Token'] = inMemoryCsrfToken;
      }
      return api(originalRequest);
    }

    if (error.response?.status === 401) {
      window.dispatchEvent(new CustomEvent('eventrix:unauthorized'));
    }

    return Promise.reject(error);
  }
);

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  return (
    error?.response?.data?.details?.[0]?.message ||
    error?.response?.data?.message ||
    error?.message ||
    fallback
  );
};

export default api;
