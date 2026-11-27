import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  apiRequest,
  getStoredRefreshToken,
  getStoredToken,
  setStoredTokens,
} from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => getStoredToken());
  const [loading, setLoading] = useState(
    Boolean(getStoredToken() || getStoredRefreshToken())
  );

  const clearSession = useCallback(() => {
    setStoredTokens(null, null);
    setToken(null);
    setUser(null);
  }, []);

  const loadUser = useCallback(async () => {
    const activeToken = getStoredToken();
    const activeRefresh = getStoredRefreshToken();
    if (!activeToken && !activeRefresh) {
      setLoading(false);
      return;
    }
    try {
      const data = await apiRequest('/auth/me');
      setUser(data.user);
      setToken(getStoredToken());
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = useCallback(async ({ email, password }) => {
    const data = await apiRequest('/auth/login', {
      method: 'POST',
      body: { email, password },
      token: null,
    });
    const accessToken = data.accessToken || data.token;
    setStoredTokens(accessToken, data.refreshToken);
    setToken(accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async ({ name, email, password, role }) => {
    const data = await apiRequest('/auth/register', {
      method: 'POST',
      body: { name, email, password, role },
      token: null,
    });
    const accessToken = data.accessToken || data.token;
    setStoredTokens(accessToken, data.refreshToken);
    setToken(accessToken);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    const refreshToken = getStoredRefreshToken();
    clearSession();
    if (refreshToken) {
      try {
        await apiRequest('/auth/logout', {
          method: 'POST',
          body: { refreshToken },
          token: null,
        });
      } catch {
        // Ignore network errors during client logout
      }
    }
  }, [clearSession]);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
