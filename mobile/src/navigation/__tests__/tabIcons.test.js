import { getTabIconName } from '../tabIcons';

describe('tab icons', () => {
  test('maps every tab to a stable icon', () => {
    expect(getTabIconName({ name: 'Discover' })).toBe('home-outline');
    expect(getTabIconName({ name: 'Browse' })).toBe('magnify');
    expect(getTabIconName({ name: 'Bookings' })).toBe('calendar-check-outline');
    expect(getTabIconName({ name: 'Saved' })).toBe('heart-outline');
    expect(getTabIconName({ name: 'Account' })).toBe('account-outline');
  });

  test('falls back safely when route is missing or unknown', () => {
    expect(getTabIconName()).toBe('circle-outline');
    expect(getTabIconName({})).toBe('circle-outline');
    expect(getTabIconName({ name: 'Unknown' })).toBe('circle-outline');
  });
});
