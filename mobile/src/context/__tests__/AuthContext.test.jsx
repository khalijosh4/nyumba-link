import React from 'react';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { authApi, onUnauthorized } from '../../services/api';
import { clearSession, getSession, saveSession } from '../../storage/authStorage';
import { AuthProvider, useAuth } from '../AuthContext';

jest.mock('../../services/api', () => ({
  authApi: {
    me: jest.fn(),
    login: jest.fn(),
    register: jest.fn(),
  },
  onUnauthorized: jest.fn(() => jest.fn()),
}));

jest.mock('../../storage/authStorage', () => ({
  getSession: jest.fn(),
  saveSession: jest.fn(async () => {}),
  clearSession: jest.fn(async () => {}),
}));

const wrapper = ({ children }) => <AuthProvider>{children}</AuthProvider>;
const tenant = { id: 't1', role: 'tenant', access_paid: true };

describe('AuthContext', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getSession.mockResolvedValue({ token: null, user: null });
    authApi.me.mockResolvedValue({ data: { user: tenant } });
    authApi.login.mockResolvedValue({ data: { token: 'new-token', user: tenant } });
    authApi.register.mockResolvedValue({ data: { token: 'new-token', user: tenant } });
    onUnauthorized.mockImplementation(() => jest.fn());
  });

  test('bootstraps from a cached session and refreshes the profile', async () => {
    getSession.mockResolvedValue({ token: 'cached-token', user: { id: 't1', role: 'tenant' } });
    const { result } = await renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.user).toEqual(tenant);
    expect(result.current.isTenant).toBe(true);
    expect(result.current.hasPaidAccess).toBe(true);
    expect(saveSession).toHaveBeenCalledWith('cached-token', tenant);
  });

  test('a cached 401 token is cleared', async () => {
    getSession.mockResolvedValue({ token: 'stale-token', user: tenant });
    const error = new Error('expired');
    error.status = 401;
    authApi.me.mockRejectedValue(error);
    const { result } = await renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isLoggedIn).toBe(false);
    expect(result.current.user).toBeNull();
    expect(clearSession).toHaveBeenCalled();
  });

  test('network failures keep the cached session', async () => {
    getSession.mockResolvedValue({ token: 'cached-token', user: tenant });
    authApi.me.mockRejectedValue(new Error('offline'));
    const { result } = await renderHook(() => useAuth(), { wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.isLoggedIn).toBe(true);
    expect(result.current.user).toEqual(tenant);
  });

  test('login and logout update state and storage', async () => {
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await result.current.login({ email: 'jane@example.com', password: 'Password123!' }); });
    expect(result.current.isLoggedIn).toBe(true);
    expect(saveSession).toHaveBeenCalledWith('new-token', tenant);

    await act(async () => { await result.current.logout(); });
    expect(result.current.isLoggedIn).toBe(false);
    expect(result.current.user).toBeNull();
    expect(clearSession).toHaveBeenCalled();
  });

  test('global 401 handling clears the session', async () => {
    let onUnauthorizedCallback;
    onUnauthorized.mockImplementation((callback) => {
      onUnauthorizedCallback = callback;
      return jest.fn();
    });
    getSession.mockResolvedValue({ token: 'cached-token', user: tenant });
    const { result } = await renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => { await onUnauthorizedCallback(); await Promise.resolve(); });
    await waitFor(() => expect(result.current.isLoggedIn).toBe(false));
    expect(clearSession).toHaveBeenCalled();
  });
});
