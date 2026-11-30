jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map();
  return {
    __esModule: true,
    default: {
      getItem: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
      setItem: jest.fn(async (key, value) => { store.set(key, value); }),
      multiSet: jest.fn(async (entries) => { entries.forEach(([key, value]) => store.set(key, value)); }),
      multiRemove: jest.fn(async (keys) => { keys.forEach((key) => store.delete(key)); }),
      removeItem: jest.fn(async (key) => { store.delete(key); }),
      clear: jest.fn(async () => { store.clear(); }),
      __store: store,
    },
  };
});
