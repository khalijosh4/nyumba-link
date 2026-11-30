jest.mock('../../storage/authStorage', () => ({
  getSession: jest.fn(async () => ({ token: 'saved-token', user: null })),
  saveSession: jest.fn(async () => {}),
  clearSession: jest.fn(async () => {}),
}));

import { getSession } from '../../storage/authStorage';
import { api, ApiError, authApi, onUnauthorized } from '../api';

const ok = (config, data = {}) => ({
  data, status: 200, statusText: 'OK', headers: {}, config,
});

describe('API client', () => {
  afterEach(() => {
    jest.clearAllMocks();
    getSession.mockResolvedValue({ token: 'saved-token', user: null });
  });

  test('request interceptor attaches the saved token', async () => {
    let seen;
    api.defaults.adapter = async (config) => {
      seen = config;
      return ok(config, { user: { id: '1' } });
    };
    const response = await authApi.me();
    const authHeader = seen.headers?.get?.('Authorization') || seen.headers?.Authorization;
    expect(authHeader).toBe('Bearer saved-token');
    expect(response.data.user.id).toBe('1');
  });

  test('401 responses notify unauthorized listeners and normalize the error', async () => {
    const listener = jest.fn();
    const unsubscribe = onUnauthorized(listener);
    api.defaults.adapter = async (config) => {
      throw { response: { status: 401, data: { error: 'Session expired' } }, config };
    };

    await expect(authApi.me()).rejects.toMatchObject({
      name: 'ApiError', status: 401, message: 'Session expired',
    });
    expect(listener).toHaveBeenCalledTimes(1);
    unsubscribe();

    api.defaults.adapter = async (config) => {
      throw { response: { status: 401, data: {} }, config };
    };
    await expect(authApi.me()).rejects.toBeInstanceOf(ApiError);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  test('network and 5xx errors get friendly messages', async () => {
    api.defaults.adapter = async () => { throw { code: 'ECONNABORTED' }; };
    await expect(authApi.me()).rejects.toMatchObject({
      message: 'The server took too long to respond.', status: 0,
    });

    api.defaults.adapter = async (config) => {
      throw { response: { status: 500, data: { details: [{ message: 'DB down' }] } }, config };
    };
    const error = await authApi.me().catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.message).toBe('DB down');
    expect(error.status).toBe(500);
  });

  test('endpoint helpers build the expected paths', async () => {
    const calls = [];
    api.defaults.adapter = async (config) => {
      calls.push(config);
      return ok(config, {});
    };
    await authApi.login({ email: 'a@b.com', password: 'x' });
    expect(calls[0].url).toBe('/auth/login');
    expect(calls[0].method).toBe('post');
  });
});
