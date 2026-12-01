import { ROOM_TYPES } from '../config';

const number = (value) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
};

const safeLocale = (fn, fallback) => {
  try { return fn(); } catch { return fallback; }
};

export const formatPrice = (value) =>
  `KSh ${safeLocale(() => number(value).toLocaleString('en-KE'), String(number(value)))}`;

export const roomLabel = (value) =>
  ROOM_TYPES.find((item) => item.value === value)?.label ||
  (value ? String(value).replace(/_/g, ' ') : 'Room');

export const titleCase = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return safeLocale(() => date.toLocaleDateString('en-KE', options), date.toDateString());
}

export function formatTime(value) {
  if (!value) return '';
  if (typeof value !== 'string') return formatDate(value);
  const [hour, minute] = value.split(':');
  if (!hour || !minute) return value;
  const parsed = new Date();
  parsed.setHours(Number(hour), Number(minute));
  return safeLocale(
    () => parsed.toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit', hour12: true }),
    `${String(parsed.getHours()).padStart(2, '0')}:${String(parsed.getMinutes()).padStart(2, '0')}`,
  );
}

export function timeAgo(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const seconds = Math.round((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(value, { day: 'numeric', month: 'short' });
}

export function normalizeListing(raw = {}) {
  const images = Array.isArray(raw.images)
    ? raw.images.map((image) => (typeof image === 'string' ? { url: image } : image || {}))
    : [];
  const amenities = Array.isArray(raw.amenities)
    ? raw.amenities.map((amenity) => (typeof amenity === 'string' ? amenity : amenity?.amenity)).filter(Boolean)
    : [];
  const primary = raw.primary_image || images.find((image) => image.is_primary)?.url || images[0]?.url || raw.image || null;

  return {
    ...raw,
    id: raw.id,
    title: raw.title || 'Untitled listing',
    description: raw.description || '',
    monthly_rent: number(raw.monthly_rent ?? raw.price),
    deposit: number(raw.deposit),
    area: raw.area || raw.location || 'Nairobi',
    room_type: raw.room_type || raw.type || 'single_room',
    images,
    amenities,
    primary_image: primary,
    isFavourite: Boolean(raw.isFavourite),
    views: number(raw.views),
  };
}

export function normalizeListings(data) {
  const list = data?.items || data?.listings || data;
  return Array.isArray(list) ? list.map(normalizeListing) : [];
}

export const listingImageUri = (listing) =>
  listing?.primary_image || listing?.image || listing?.images?.[0]?.url || null;

export function initials(firstName, lastName) {
  const first = String(firstName || '').trim().charAt(0);
  const last = String(lastName || '').trim().charAt(0);
  return `${first}${last}`.toUpperCase() || 'NL';
}

export const statusTone = (status) => {
  const value = String(status || '').toLowerCase();
  if (['active', 'completed', 'confirmed', 'sent', 'paid'].includes(value)) return 'success';
  if ( ['pending', 'review', 'processing'].includes(value)) return 'warning';
  if (['failed', 'cancelled', 'suspended', 'expired', 'timeout', 'no_show'].includes(value)) return 'danger';
  return 'neutral';
};
