import {
  isValidEmail,
  isValidPassword,
  isValidPhone,
  normalizePhone,
  validateRegister,
} from '../validation';

describe('validation helpers', () => {
  test('normalizePhone accepts 07, +2547 and 2547 formats', () => {
    expect(normalizePhone('0712345678')).toBe('254712345678');
    expect(normalizePhone('+254712345678')).toBe('254712345678');
    expect(normalizePhone('254712345678')).toBe('254712345678');
    expect(normalizePhone('')).toBe('');
  });

  test('isValidPhone only accepts Kenyan mobile prefixes', () => {
    expect(isValidPhone('0712345678')).toBe(true);
    expect(isValidPhone('254712345678')).toBe(true);
    expect(isValidPhone('0734567890')).toBe(true);
    expect(isValidPhone('0112345678')).toBe(true);
    expect(isValidPhone('0902345678')).toBe(false);
    expect(isValidPhone('123')).toBe(false);
  });

  test('email and password checks', () => {
    expect(isValidEmail(' jane@example.com ')).toBe(true);
    expect(isValidEmail('jane@example')).toBe(false);
    expect(isValidPassword('12345678')).toBe(true);
    expect(isValidPassword('short')).toBe(false);
  });

  test('validateRegister returns every relevant field error', () => {
    const errors = validateRegister({
      first_name: 'J',
      last_name: '',
      email: 'bad',
      phone: '123',
      password: 'short',
    });
    expect(Object.keys(errors).sort()).toEqual(['email', 'first_name', 'last_name', 'password', 'phone']);

    expect(validateRegister({
      first_name: 'Jane',
      last_name: 'Kamau',
      email: 'jane@example.com',
      phone: '0712345678',
      password: 'Password123!',
    })).toEqual({});
  });
});
