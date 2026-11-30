import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, onUnauthorized } from '../services/api';
import { clearSession, getSession, saveSession } from '../storage/authStorage';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback(async (nextToken, nextUser) => {
    setToken(nextToken || null);
    setUser(nextUser || null);
    await saveSession(nextToken, nextUser);
  }, []);

  useEffect(() => {
    let active = true;

    const bootstrap = async () => {
      const session = await getSession();
      if (!active) return;
      setToken(session.token || null);
      setUser(session.user || null);

      if (session.token) {
        try {
          const { data } = await authApi.me();
          const freshUser = data?.user || data;
          if (active && freshUser) {
            setUser(freshUser);
            await saveSession(session.token, freshUser);
          }
        } catch (error) {
          if (error?.status === 401) {
            await clearSession();
            if (active) {
              setToken(null);
              setUser(null);
            }
          }
          // Network/5xx failures keep the cached session so the app stays usable offline.
        }
      }
      if (active) setLoading(false);
    };

    bootstrap();
    const unsubscribe = onUnauthorized(() => {
      clearSession().then(() => {
        if (active) {
          setToken(null);
          setUser(null);
        }
      });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const login = useCallback(async (payload) => {
    const { data } = await authApi.login(payload);
    await applySession(data?.token, data?.user);
    return data;
  }, [applySession]);

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload);
    await applySession(data?.token, data?.user);
    return data;
  }, [applySession]);

  const logout = useCallback(async () => {
    await clearSession();
    setToken(null);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    if (!token) return null;
    const { data } = await authApi.me();
    const freshUser = data?.user || data;
    if (freshUser) {
      setUser(freshUser);
      await saveSession(token, freshUser);
    }
    return freshUser;
  }, [token]);

  const value = useMemo(() => {
    const role = user?.role;
    return {
      user,
      token,
      loading,
      login,
      register,
      logout,
      refreshUser,
      isLoggedIn: Boolean(token),
      isTenant: role === 'tenant',
      isLandlord: role === 'landlord' || role === 'caretaker',
      isAdmin: role === 'admin',
      canManageListings: ['landlord', 'caretaker', 'admin'].includes(role),
      hasPaidAccess: Boolean(user?.access_paid),
    };
  }, [user, token, loading, login, register, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
