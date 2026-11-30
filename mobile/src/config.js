import { Platform } from 'react-native';

const cleanUrl = (value) =>
  typeof value === 'string' ? value.trim().replace(/\/+$/, '') : '';

const defaultApiUrl = () => {
  if (Platform.OS === 'android') return 'http://10.0.2.2:5001/api';
  return 'http://localhost:5001/api';
};

/** API base URL. Override with EXPO_PUBLIC_API_URL (see .env.example). */
export const API_BASE_URL = cleanUrl(process.env.EXPO_PUBLIC_API_URL) || defaultApiUrl();
export const API_TIMEOUT = Number(process.env.EXPO_PUBLIC_API_TIMEOUT) || 15000;

export const APP_NAME = 'NyumbaLink';
export const APP_SCHEME = 'nyumbalink';

export const AREAS = [
  'Roysambu', 'Zimmerman', 'Car Wash', 'Drive In', 'Safari Park',
  'Kahawa Sukari', 'Kahawa Wendani', 'Kamakis', 'Bypass', 'Ruiru',
  'Kimbo', 'Toll', 'Juja', 'JKUAT', 'Highpoint', 'Gwa Kairo',
  'K-Road', 'K.U', 'Jomoko', 'Tora', 'Kibute', 'Ngoingwa',
  'Kiganjo', 'Thika',
];

export const ROOM_TYPES = [
  { value: 'single_room', label: 'Single room' },
  { value: 'bedsitter', label: 'Bedsitter' },
  { value: 'one_bedroom', label: '1 bedroom' },
  { value: 'two_bedroom', label: '2 bedroom' },
  { value: 'three_bedroom', label: '3 bedroom' },
  { value: 'studio', label: 'Studio' },
  { value: 'four_bedroom_plus', label: '4+ bedroom' },
];

export const AMENITIES = [
  'Water', 'Electricity', 'Parking', 'Security', 'Internet',
  'Furnished', 'Balcony', 'Kitchen', 'Store', 'Compounds',
  'CCTV', 'Laundry', 'Garden', 'Borehole', 'Lift',
];

export const PAYMENT_TYPES = [
  { value: 'tenant_access', label: 'Tenant access', amount: 50, description: 'Unlock landlord contact details for 30 days.' },
  { value: 'listing_fee', label: 'Publish listing', amount: 100, description: 'Publish a new listing for 5 days.' },
  { value: 'listing_renewal', label: 'Renew listing', amount: 100, description: 'Extend an existing listing for 5 days.' },
];

export const BOOKING_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed', 'no_show'];

export const DEMO_ACCOUNTS = [
  { role: 'Tenant', email: 'jane.kamau@demo.com', password: 'Password123!' },
  { role: 'Landlord', email: 'james.mwangi@demo.com', password: 'Password123!' },
  { role: 'Admin', email: 'admin@nyumbalink.co.ke', password: 'Password123!' },
];
