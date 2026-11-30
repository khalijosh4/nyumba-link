import * as ImagePicker from 'expo-image-picker';
import { ApiError, uploadApi } from './api';

/** Pick one or more photos from the device library with explicit permission handling. */
export async function pickPhotos({ limit = 6 } = {}) {
  const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
  if (!permission.granted) {
    throw new ApiError('Photo library permission is required to upload listing images.', 0);
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ['images'],
    allowsEditing: false,
    quality: 0.8,
    selectionLimit: limit,
    exif: false,
  });

  if (result.canceled || !result.assets?.length) return [];
  return result.assets.map((asset, index) => ({
    uri: asset.uri,
    name: `listing-${Date.now()}-${index}.${asset.uri.split('.').pop()?.split('?')[0] || 'jpg'}`,
    type: asset.mimeType || 'image/jpeg',
  }));
}

/** Upload photos using multipart/form-data expected by /api/upload/listing/:id. */
export function uploadListingPhotos(listingId, photos, onProgress) {
  const form = new FormData();
  photos.forEach((photo) => {
    form.append('images', {
      uri: photo.uri,
      name: photo.name || `photo-${Date.now()}.jpg`,
      type: photo.type || 'image/jpeg',
    });
  });
  return uploadApi.uploadImages(listingId, form, onProgress);
}
