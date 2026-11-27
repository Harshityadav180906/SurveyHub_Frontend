const ACCESS_TOKEN_KEY = 'surveyhub_token';
const REFRESH_TOKEN_KEY = 'surveyhub_refresh_token';

const DEFAULT_PROD_BACKEND = import.meta.env.PROD
  ? 'https://surveyhub-backend-9cvv.onrender.com'
  : '';
const RAW_BACKEND_URL = (import.meta.env.VITE_API_URL || DEFAULT_PROD_BACKEND)
  .trim()
  .replace(/\/+$/, '');
export const API_BASE_URL = RAW_BACKEND_URL ? `${RAW_BACKEND_URL}/api` : '/api';
export const SOCKET_SERVER_URL = RAW_BACKEND_URL || '/';

export function getStoredToken() {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

export function setStoredTokens(accessToken, refreshToken) {
  if (accessToken) {
    localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
  }

  if (refreshToken !== undefined) {
    if (refreshToken) {
      localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    } else {
      localStorage.removeItem(REFRESH_TOKEN_KEY);
    }
  }
}

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

let refreshPromise = null;

async function refreshAccessToken() {
  const refreshToken = getStoredRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
      .then(async (res) => {
        if (!res.ok) {
          setStoredTokens(null, null);
          return null;
        }
        const data = await res.json();
        setStoredTokens(data.accessToken || data.token, data.refreshToken);
        return data.accessToken || data.token;
      })
      .catch(() => {
        setStoredTokens(null, null);
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function apiRequest(path, options = {}) {
  const explicitToken = options.token;
  const activeToken = explicitToken !== undefined ? explicitToken : getStoredToken();

  const execute = (tokenValue) =>
    fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers: {
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(tokenValue ? { Authorization: `Bearer ${tokenValue}` } : {}),
        ...(options.headers || {}),
      },
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });

  let response = await execute(activeToken);

  // Automatic silent refresh-token rotation once on 401 when using stored session tokens
  if (
    response.status === 401 &&
    explicitToken === undefined &&
    !options._retried &&
    path !== '/auth/refresh' &&
    path !== '/auth/login' &&
    getStoredRefreshToken()
  ) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      response = await execute(newToken);
    }
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { error: text };
    }
  }

  if (!response.ok) {
    throw new ApiError(response.status, data?.error || `Request failed (${response.status})`);
  }

  return data;
}