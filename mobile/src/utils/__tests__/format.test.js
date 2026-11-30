import {
  formatDate,
  formatPrice,
  formatTime,
  initials,
  normalizeListing,
  normalizeListings,
  statusTone,
  timeAgo,
  titleCase,
} from '../format';

describe('format helpers', () => {
  test('formatPrice handles numbers, strings and invalid values', () => {
    expect(formatPrice(18000)).toBe('KSh 18,000');
    expect(formatPrice('2500')).toBe('KSh 2,500');
    expect(formatPrice(undefined)).toBe('KSh 0');
  });

  test('titleCase and initials are defensive', () => {
    expect(titleCase('single_room')).toBe('Single Room');
    expect(initials('Jane', 'Kamau')).toBe('JK');
    expect(initials('', '')).toBe('NL');
  });

  test('formatDate and timeAgo never throw on bad input', () => {
    expect(formatDate(null)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
    expect(formatDate('2026-01-02T00:00:00Z')).toContain('2026');
    expect(timeAgo('')).toBe('');
    expect(timeAgo('not-a-date')).toBe('');
    expect(timeAgo(new Date().toISOString())).toBe('just now');
  });

  test('formatTime formats 24h strings', () => {
    expect(formatTime('09:30')).toMatch(/9:30/);
    expect(formatTime('')).toBe('');
  });

  test('normalizeListing supports API and legacy shapes', () => {
    const listing = normalizeListing({
      id: 'l1',
      title: '',
      monthly_rent: '12000',
      images: [{ url: 'a.jpg', is_primary: true }, 'b.jpg'],
      amenities: ['Wi-Fi', { amenity: 'Security' }],
      area: 'Roysambu',
    });
    expect(listing.title).toBe('Untitled listing');
    expect(listing.monthly_rent).toBe(12000);
    expect(listing.primary_image).toBe('a.jpg');
    expect(listing.amenities).toEqual(['Wi-Fi', 'Security']);
  });

  test('normalizeListings accepts root arrays or nested listings/items', () => {
    expect(normalizeListings([{ title: 'A' }])).toHaveLength(1);
    expect(normalizeListings({ listings: [{ title: 'B' }] })[0].title).toBe('B');
    expect(normalizeListings({ items: [{ title: 'C' }] })[0].title).toBe('C');
    expect(normalizeListings(null)).toEqual([]);
  });

  test('statusTone maps known statuses', () => {
    expect(statusTone('completed')).toBe('success');
    expect(statusTone('pending')).toBe('warning');
    expect(statusTone('cancelled')).toBe('danger');
    expect(statusTone('unknown')).toBe('neutral');
  });
});
