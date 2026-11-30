import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearSession, getSession, saveSession } from '../authStorage';

describe('auth storage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
    jest.clearAllMocks();
  });

  test('saves and reads a session', async () => {
    const user = { id: 'u1', role: 'tenant' };
    await saveSession('token-1', user);
    expect(await getSession()).toEqual({ token: 'token-1', user });
  });

  test('clears both token and user', async () => {
    await saveSession('token-1', { id: 'u1' });
    await clearSession();
    expect(await getSession()).toEqual({ token: null, user: null });
  });

  test('corrupt cached user is discarded without losing the token', async () => {
    await AsyncStorage.setItem('nyumbalink:token', 'token-1');
    await AsyncStorage.setItem('nyumbalink:user', '{broken');
    expect(await getSession()).toEqual({ token: 'token-1', user: null });
    expect(await AsyncStorage.getItem('nyumbalink:user')).toBeNull();
  });

  test('storage failures degrade to an empty session', async () => {
    AsyncStorage.getItem.mockRejectedValueOnce(new Error('storage unavailable'));
    expect(await getSession()).toEqual({ token: null, user: null });
  });
});
