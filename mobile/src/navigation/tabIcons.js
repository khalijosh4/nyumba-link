const TAB_ICONS = {
  Discover: 'home-outline',
  Browse: 'magnify',
  Bookings: 'calendar-check-outline',
  Saved: 'heart-outline',
  Account: 'account-outline',
};

const FALLBACK_ICON = 'circle-outline';

/** Keep tab icons defensive: route can be missing during navigation teardown/web export. */
export function getTabIconName(route) {
  return TAB_ICONS[route?.name] || FALLBACK_ICON;
}
