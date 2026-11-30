import AsyncStorage from '@react-native-async-storage/async-storage';

const TOKEN_KEY = 'nyumbalink:token';
const USER_KEY = 'nyumbalink:user';

export async function saveSession(token, user) {
  const entries = [];
  if (token) entries.push([TOKEN_KEY, token]);
  if (user) entries.push([USER_KEY, JSON.stringify(user)]);
  if (entries.length) await AsyncStorage.multiSet(entries);
}

export async function clearSession() {
  await AsyncStorage.multiRemove([TOKEN_KEY, USER_KEY]);
}

export async function getSession() {
  try {
    const [token, userJson] = await Promise.all([
      AsyncStorage.getItem(TOKEN_KEY),
      AsyncStorage.getItem(USER_KEY),
    ]);
    let user = null;
    if (userJson) {
      try {
        user = JSON.parse(userJson);
      } catch {
        // A corrupt user cache should never prevent the app from booting.
        await AsyncStorage.removeItem(USER_KEY);
      }
    }
    return { token, user };
  } catch {
    return { token: null, user: null };
  }
}
