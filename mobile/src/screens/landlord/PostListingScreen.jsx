import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { AMENITIES, AREAS, ROOM_TYPES } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { listingsApi } from '../../services/api';
import { pickPhotos, uploadListingPhotos } from '../../services/uploads';
import { useStyles } from '../../theme/responsive';
import { formatPrice, normalizeListing, roomLabel } from '../../utils/format';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Chip from '../../components/ui/Chip';
import Input from '../../components/ui/Input';
import Screen from '../../components/ui/Screen';
import { ErrorState } from '../../components/ui/StateViews';

const STEPS = ['Basics', 'Location', 'Amenities', 'Photos', 'Review'];
const LEASE_OPTIONS = ['1 Month', '3 Months', '6 Months', '1 Year'];
const BASIC_KEYS = ['title', 'description', 'room_type', 'monthly_rent', 'deposit'];

const emptyForm = () => ({
  title: '',
  description: '',
  room_type: ROOM_TYPES[0]?.value || 'single_room',
  floor_number: '0',
  area: '',
  street: '',
  landmark: '',
  directions: '',
  lat: '',
  lng: '',
  monthly_rent: '',
  deposit: '',
  extra_fees: '',
  available_from: '',
  minimum_lease: '1 Month',
  is_negotiable: false,
  amenities: [],
});

const asText = (value) => (value === null || value === undefined ? '' : String(value));

function toForm(listing = {}) {
  const clean = normalizeListing(listing);
  return {
    title: asText(clean.title),
    description: asText(clean.description),
    room_type: clean.room_type || ROOM_TYPES[0]?.value || 'single_room',
    floor_number: asText(clean.floor_number ?? 0),
    area: asText(clean.area),
    street: asText(clean.street),
    landmark: asText(clean.landmark),
    directions: asText(clean.directions),
    lat: asText(clean.lat),
    lng: asText(clean.lng),
    monthly_rent: asText(clean.monthly_rent),
    deposit: asText(clean.deposit),
    extra_fees: asText(clean.extra_fees),
    available_from: asText(clean.available_from).slice(0, 10),
    minimum_lease: asText(clean.minimum_lease) || '1 Month',
    is_negotiable: Boolean(clean.is_negotiable),
    amenities: Array.isArray(clean.amenities) ? clean.amenities.map(String) : [],
  };
}

function numericOrNull(value) {
  const text = asText(value).trim();
  if (!text) return null;
  const parsed = Number(text);
  return Number.isFinite(parsed) ? parsed : null;
}

function validateStep(step, form) {
  const errors = {};
  if (step === 0) {
    if (asText(form.title).trim().length < 8) errors.title = 'Use at least 8 characters.';
    if (asText(form.description).trim().length < 20) errors.description = 'Describe the property in at least 20 characters.';
    if (!form.room_type) errors.room_type = 'Choose a room type.';
    if (!(Number(form.monthly_rent) > 0)) errors.monthly_rent = 'Enter a monthly rent above zero.';
    if (asText(form.deposit).trim() === '' || !(Number(form.deposit) >= 0)) errors.deposit = 'Enter a deposit (0 is allowed).';
  }
  if (step === 1 && !form.area) errors.area = 'Choose an area.';
  return errors;
}

export default function PostListingScreen() {
  const { canManageListings } = useAuth();
  const { showToast } = useToast();
  const navigation = useNavigation();
  const route = useRoute();
  const listingParam = route.params?.listing;
  const idParam = route.params?.id || listingParam?.id;
  const editMode = Boolean(idParam);

  const [step, setStep] = useState(0);
  const [form, setForm] = useState(() => (listingParam ? toForm(listingParam) : emptyForm()));
  const [errors, setErrors] = useState({});
  const [photos, setPhotos] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({});
  const [photoErrors, setPhotoErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(null);

  const existingImages = useMemo(
    () => (listingParam ? normalizeListing(listingParam).images : []),
    [listingParam],
  );

  useEffect(() => {
    if (!canManageListings || !idParam || listingParam) return undefined;
    let active = true;
    listingsApi.getById(idParam)
      .then(({ data }) => {
        const raw = data?.listing || data;
        if (active && raw) {
          setForm(toForm(raw));
          if (raw.images) setExistingImagesForEdit(raw);
        }
      })
      .catch((error) => {
        if (active) showToast(error?.message || 'Could not load this listing.', 'error');
      });
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canManageListings, idParam, listingParam, showToast]);

  const [fetchedImages, setFetchedImages] = useState([]);
  function setExistingImagesForEdit(raw) {
    setFetchedImages(normalizeListing(raw).images);
  }
  const currentImages = fetchedImages.length ? fetchedImages : existingImages;

  const updateField = useCallback((key, value) => {
    setForm((previous) => ({ ...previous, [key]: value }));
    setErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  }, []);

  const toggleAmenity = useCallback((amenity) => {
    setForm((previous) => ({
      ...previous,
      amenities: previous.amenities.includes(amenity)
        ? previous.amenities.filter((item) => item !== amenity)
        : [...previous.amenities, amenity],
    }));
  }, []);

  const handleNext = () => {
    const nextErrors = validateStep(step, form);
    if (Object.keys(nextErrors).length) {
      setErrors((previous) => ({ ...previous, ...nextErrors }));
      showToast('Please check the highlighted fields.', 'error');
      return;
    }
    setErrors((previous) => {
      const next = { ...previous };
      Object.keys(nextErrors).forEach((key) => delete next[key]);
      return next;
    });
    setStep((current) => Math.min(current + 1, STEPS.length - 1));
  };

  const handleBack = () => setStep((current) => Math.max(current - 1, 0));

  const pickMorePhotos = async () => {
    if (photos.length >= 6) {
      showToast('You can select up to 6 photos.', 'info');
      return;
    }
    try {
      const picked = await pickPhotos({ limit: 6 - photos.length });
      if (!picked?.length) return;
      setPhotos((previous) => [...previous, ...picked].slice(0, 6));
      setUploadProgress({});
      setPhotoErrors({});
    } catch (error) {
      showToast(error?.message || 'Could not pick photos.', 'error');
    }
  };

  const uploadPhotos = async (listingId) => {
    const progress = {};
    const failures = {};
    for (let index = 0; index < photos.length; index += 1) {
      progress[index] = 0;
      setUploadProgress({ ...progress });
      try {
        await uploadListingPhotos(listingId, [photos[index]], (event) => {
          const total = Number(event?.total) || 0;
          const loaded = Number(event?.loaded) || 0;
          const percent = total ? Math.min(100, Math.round((loaded / total) * 100)) : 0;
          setUploadProgress((previous) => ({ ...previous, [index]: percent }));
        });
        progress[index] = 100;
        setUploadProgress({ ...progress });
      } catch (error) {
        failures[index] = error?.message || 'Upload failed.';
        setPhotoErrors((previous) => ({ ...previous, [index]: failures[index] }));
      }
    }
    if (Object.keys(failures).length) {
      showToast(`${Object.keys(failures).length} photo(s) could not be uploaded. You can add them later.`, 'error');
    } else if (photos.length) {
      showToast(`${photos.length} photo(s) uploaded.`, 'success');
    }
  };

  const submit = async () => {
    const allErrors = { ...validateStep(0, form), ...validateStep(1, form) };
    if (Object.keys(allErrors).length) {
      setErrors(allErrors);
      setStep(BASIC_KEYS.some((key) => allErrors[key]) ? 0 : 1);
      showToast('Please check the highlighted fields.', 'error');
      return;
    }

    const payload = {
      title: asText(form.title).trim(),
      description: asText(form.description).trim(),
      room_type: form.room_type,
      floor_number: numericOrNull(form.floor_number) ?? 0,
      area: form.area,
      street: asText(form.street).trim(),
      landmark: asText(form.landmark).trim(),
      directions: asText(form.directions).trim(),
      lat: numericOrNull(form.lat),
      lng: numericOrNull(form.lng),
      monthly_rent: Number(form.monthly_rent),
      deposit: Number(form.deposit || 0),
      extra_fees: asText(form.extra_fees).trim() || null,
      available_from: form.available_from || null,
      minimum_lease: form.minimum_lease || '1 Month',
      is_negotiable: Boolean(form.is_negotiable),
      amenities: form.amenities,
    };

    setSubmitting(true);
    try {
      const { data } = editMode
        ? await listingsApi.update(idParam, payload)
        : await listingsApi.create(payload);
      const listingId = data?.listing?.id || (editMode ? idParam : null);
      if (!listingId) throw new Error('The listing was saved but no ID was returned.');

      if (photos.length) await uploadPhotos(listingId);

      if (editMode) {
        showToast(data?.message || 'Listing updated.', 'success');
        navigation.goBack();
      } else {
        setSuccess({
          listingId,
          message: 'Listing submitted for review. Publish it from M-Pesa to go live.',
        });
      }
    } catch (error) {
      showToast(error?.message || 'Could not save the listing.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const goToPayment = (type, listingId) => navigation.navigate('Payments', {
    type,
    paymentType: type,
    listingId,
    listing_id: listingId,
    listing: { id: listingId },
  });

  const styles = useStyles((theme, r) => {
    const gap = r.rs(10);
    const photoColumns = r.isTablet ? 4 : 3;
    return {
      steps: { flexDirection: 'row', width: '100%', marginBottom: r.rs(10) },
      stepItem: { width: Math.floor(r.contentWidth / STEPS.length), minWidth: r.rs(58), alignItems: 'center', paddingHorizontal: r.rs(2) },
      stepCircle: {
        width: r.rs(28), height: r.rs(28), borderRadius: r.rs(14),
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: theme.surfaceMuted, borderWidth: 1, borderColor: theme.borderStrong,
      },
      stepCircleActive: { backgroundColor: theme.primary, borderColor: theme.primary },
      stepCircleDone: { backgroundColor: theme.primarySoft, borderColor: theme.primarySoft },
      stepNumber: { fontSize: r.rf(13), fontWeight: '800', color: theme.textFaint },
      stepNumberActive: { color: theme.white },
      stepNumberDone: { color: theme.primaryDark },
      stepLabel: { fontSize: r.rf(11), color: theme.textFaint, marginTop: r.rs(5), fontWeight: '700' },
      stepLabelActive: { color: theme.primaryDark },
      progressTrack: { height: r.rs(4), backgroundColor: theme.surfaceMuted, borderRadius: r.rs(4), overflow: 'hidden', marginBottom: r.rs(16) },
      progressFill: { height: '100%', backgroundColor: theme.primary },
      card: { marginBottom: r.rs(12) },
      cardTitle: { fontSize: r.rf(16), fontWeight: '800', color: theme.text, marginBottom: r.rs(12) },
      field: { marginBottom: r.rs(14) },
      row: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(12) },
      flexField: { flexGrow: 1, flexBasis: r.rs(140), minWidth: 0 },
      chips: { flexDirection: 'row', flexWrap: 'wrap' },
      toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: r.rs(12), paddingVertical: r.rs(6) },
      toggleText: { flex: 1, fontSize: r.rf(14), color: theme.text, fontWeight: '600' },
      toggleHint: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(3) },
      note: { fontSize: r.rf(12), color: theme.textMuted, lineHeight: r.rf(18), marginTop: r.rs(8) },
      sectionLabel: { fontSize: r.rf(13), fontWeight: '800', color: theme.text, marginBottom: r.rs(8) },
      photosGrid: { flexDirection: 'row', flexWrap: 'wrap', gap },
      photoTile: { width: Math.floor((r.contentWidth - gap * (photoColumns - 1)) / photoColumns), marginBottom: gap },
      photoFrame: { width: '100%', aspectRatio: 1, borderRadius: r.rs(12), overflow: 'hidden', backgroundColor: theme.surfaceMuted },
      photo: { width: '100%', height: '100%' },
      photoRemove: { position: 'absolute', top: r.rs(5), right: r.rs(5), width: r.rs(26), height: r.rs(26), borderRadius: r.rs(13), backgroundColor: theme.danger, alignItems: 'center', justifyContent: 'center' },
      photoMeta: { paddingHorizontal: r.rs(4), paddingTop: r.rs(5) },
      photoMessage: { fontSize: r.rf(11), color: theme.textMuted },
      photoError: { fontSize: r.rf(11), color: theme.danger },
      footer: { flexDirection: 'row', gap: r.rs(10), marginTop: r.rs(8), marginBottom: r.rs(20) },
      footerButton: { flex: 1 },
      summaryRow: { flexDirection: 'row', gap: r.rs(10), paddingVertical: r.rs(9), borderBottomWidth: 1, borderBottomColor: theme.border },
      summaryLabel: { width: r.rs(92), fontSize: r.rf(12), color: theme.textMuted, fontWeight: '700' },
      summaryValue: { flex: 1, fontSize: r.rf(13), color: theme.text, fontWeight: '600' },
      priceBox: { alignItems: 'center', paddingVertical: r.rs(16), marginTop: r.rs(12) },
      priceLabel: { fontSize: r.rf(12), color: theme.primaryDark },
      priceValue: { fontSize: r.rf(28), fontWeight: '800', color: theme.primaryDark, marginTop: r.rs(4) },
      successBox: { alignItems: 'center', paddingVertical: r.rs(40) },
      successIcon: { width: r.rs(76), height: r.rs(76), borderRadius: r.rs(38), backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: r.rs(18) },
      successTitle: { fontSize: r.rf(20), fontWeight: '800', color: theme.text, textAlign: 'center' },
      successMessage: { fontSize: r.rf(14), color: theme.textMuted, textAlign: 'center', lineHeight: r.rf(21), marginTop: r.rs(10), marginBottom: r.rs(22) },
      secondaryAction: { marginTop: r.rs(12) },
    };
  }, [photos.length]);

  if (!canManageListings) {
    return (
      <Screen title={editMode ? 'Edit listing' : 'Post a listing'}>
        <ErrorState title="Not authorized" message="Only landlords, caretakers and admins can manage listings." />
      </Screen>
    );
  }

  if (success) {
    return (
      <Screen title="Listing submitted">
        <View style={styles.successBox}>
          <View style={styles.successIcon}>
            <MaterialCommunityIcons name="check-circle-outline" size={42} color="#146c43" />
          </View>
          <Text style={styles.successTitle}>You're almost live!</Text>
          <Text style={styles.successMessage}>{success.message}</Text>
          <Button
            icon="cellphone-text"
            onPress={() => goToPayment('listing_fee', success.listingId)}
          >
            Publish with M-Pesa
          </Button>
          <Button
            variant="ghost"
            style={styles.secondaryAction}
            onPress={() => navigation.goBack()}
          >
            Back to my listings
          </Button>
        </View>
      </Screen>
    );
  }

  const renderBasics = () => (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>Tell tenants about the place</Text>
      <View style={styles.field}>
        <Input
          label="Listing title"
          required
          placeholder="e.g. Spacious 1 bedroom near Roysambu Junction"
          value={form.title}
          error={errors.title}
          onChangeText={(value) => updateField('title', value)}
          maxLength={120}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.sectionLabel}>Room type *</Text>
        <View style={styles.chips}>
          {ROOM_TYPES.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              selected={form.room_type === option.value}
              onPress={() => updateField('room_type', option.value)}
            />
          ))}
        </View>
        {errors.room_type ? <Text style={styles.photoError}>{errors.room_type}</Text> : null}
      </View>
      <View style={styles.field}>
        <Input
          label="Description"
          required
          multiline
          placeholder="Describe the property, nearby landmarks and unique features…"
          value={form.description}
          error={errors.description}
          onChangeText={(value) => updateField('description', value)}
        />
      </View>
      <View style={styles.row}>
        <Input
          label="Monthly rent (KSh)"
          required
          keyboardType="numeric"
          placeholder="e.g. 12000"
          value={form.monthly_rent}
          error={errors.monthly_rent}
          onChangeText={(value) => updateField('monthly_rent', value.replace(/[^\d]/g, ''))}
          style={styles.flexField}
        />
        <Input
          label="Deposit (KSh)"
          required
          keyboardType="numeric"
          placeholder="e.g. 12000"
          value={form.deposit}
          error={errors.deposit}
          onChangeText={(value) => updateField('deposit', value.replace(/[^\d]/g, ''))}
          style={styles.flexField}
        />
      </View>
      <View style={styles.field}>
        <Input
          label="Extra fees (optional)"
          multiline
          placeholder="e.g. Water KSh 200/month, Garbage KSh 50/month"
          value={form.extra_fees}
          onChangeText={(value) => updateField('extra_fees', value)}
          helper="Leave blank if the rent covers everything."
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.sectionLabel}>Minimum lease</Text>
        <View style={styles.chips}>
          {LEASE_OPTIONS.map((option) => (
            <Chip
              key={option}
              label={option}
              selected={form.minimum_lease === option}
              onPress={() => updateField('minimum_lease', option)}
            />
          ))}
        </View>
      </View>
      <View style={styles.toggleRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.toggleText}>Rent is negotiable</Text>
          <Text style={styles.toggleHint}>Let tenants know there is room to discuss the price.</Text>
        </View>
        <Switch
          accessibilityRole="switch"
          accessibilityLabel="Rent is negotiable"
          value={Boolean(form.is_negotiable)}
          onValueChange={(value) => updateField('is_negotiable', value)}
          trackColor={{ true: '#146c43', false: '#bfd4c7' }}
        />
      </View>
    </Card>
  );

  const renderLocation = () => (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>Where is it?</Text>
      <View style={styles.field}>
        <Text style={styles.sectionLabel}>Area / neighbourhood *</Text>
        <View style={styles.chips}>
          {AREAS.map((area) => (
            <Chip
              key={area}
              label={area}
              selected={form.area === area}
              onPress={() => updateField('area', area)}
            />
          ))}
        </View>
        {errors.area ? <Text style={styles.photoError}>{errors.area}</Text> : null}
      </View>
      <View style={styles.field}>
        <Input
          label="Street / building name"
          placeholder="e.g. Mwiki Road, Sunrise Apartments Block C"
          value={form.street}
          onChangeText={(value) => updateField('street', value)}
        />
      </View>
      <View style={styles.field}>
        <Input
          label="Nearest landmark"
          placeholder="e.g. 200m from Total Petrol Station"
          value={form.landmark}
          onChangeText={(value) => updateField('landmark', value)}
        />
      </View>
      <View style={styles.field}>
        <Input
          label="Directions from the main road"
          multiline
          placeholder="How do tenants get there?"
          value={form.directions}
          onChangeText={(value) => updateField('directions', value)}
        />
      </View>
      <View style={styles.row}>
        <Input
          label="Floor"
          keyboardType="numeric"
          placeholder="Ground floor = 0"
          value={form.floor_number}
          onChangeText={(value) => updateField('floor_number', value.replace(/[^\d]/g, ''))}
          style={styles.flexField}
        />
        <Input
          label="Available from"
          placeholder="YYYY-MM-DD"
          value={form.available_from}
          onChangeText={(value) => updateField('available_from', value.replace(/[^\d-]/g, '').slice(0, 10))}
          helper="Format: year-month-day, e.g. 2026-12-01"
          style={styles.flexField}
        />
      </View>
      <View style={styles.row}>
        <Input
          label="Latitude (optional)"
          keyboardType="decimal-pad"
          placeholder="-1.2345"
          value={form.lat}
          onChangeText={(value) => updateField('lat', value)}
          style={styles.flexField}
        />
        <Input
          label="Longitude (optional)"
          keyboardType="decimal-pad"
          placeholder="36.8765"
          value={form.lng}
          onChangeText={(value) => updateField('lng', value)}
          style={styles.flexField}
        />
      </View>
    </Card>
  );

  const renderAmenities = () => (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>What comes with the house?</Text>
      <Text style={styles.note}>Select everything that applies. You can change this later.</Text>
      <View style={[styles.chips, { marginTop: 12 }]}>
        {AMENITIES.map((amenity) => (
          <Chip
            key={amenity}
            label={amenity}
            selected={form.amenities.includes(amenity)}
            onPress={() => toggleAmenity(amenity)}
          />
        ))}
      </View>
    </Card>
  );

  const renderPhotos = () => (
    <Card style={styles.card}>
      <Text style={styles.cardTitle}>Photos</Text>
      <Text style={styles.note}>
        Photos are optional — you can skip this step and add them later. Up to 6 photos are
        uploaded after the listing is saved; a failed upload will not stop the listing.
      </Text>
      {currentImages.length ? (
        <View style={{ marginTop: 12 }}>
          <Text style={styles.sectionLabel}>Current photos</Text>
          <View style={styles.photosGrid}>
            {currentImages.map((image, index) => (
              <View key={String(image?.url || index)} style={styles.photoTile}>
                <View style={styles.photoFrame}>
                  <Image source={{ uri: image?.url }} style={styles.photo} resizeMode="cover" />
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
      <View style={{ marginTop: 14 }}>
        <Text style={styles.sectionLabel}>Selected photos ({photos.length}/6)</Text>
        <View style={styles.photosGrid}>
          {photos.map((photo, index) => (
            <View key={`${photo.uri}-${index}`} style={styles.photoTile}>
              <View style={styles.photoFrame}>
                <Image source={{ uri: photo.uri }} style={styles.photo} resizeMode="cover" />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Remove photo"
                  onPress={() => {
                    setPhotos((previous) => previous.filter((_, itemIndex) => itemIndex !== index));
                    setUploadProgress({});
                    setPhotoErrors({});
                  }}
                  style={styles.photoRemove}
                >
                  <MaterialCommunityIcons name="close" size={16} color="#ffffff" />
                </TouchableOpacity>
              </View>
              <View style={styles.photoMeta}>
                <Text style={styles.photoMessage} numberOfLines={1}>
                  {uploadProgress[index] ? `Uploading ${uploadProgress[index]}%` : 'Ready to upload'}
                </Text>
                {photoErrors[index] ? <Text style={styles.photoError} numberOfLines={2}>{photoErrors[index]}</Text> : null}
              </View>
            </View>
          ))}
        </View>
        <Button
          variant="outline"
          icon="image-plus"
          onPress={pickMorePhotos}
          disabled={photos.length >= 6}
          style={{ marginTop: 12, alignSelf: 'flex-start' }}
        >
          {photos.length ? 'Add more photos' : 'Choose photos'}
        </Button>
      </View>
    </Card>
  );

  const renderReview = () => {
    const rows = [
      ['Title', form.title || '—'],
      ['Type', roomLabel(form.room_type)],
      ['Area', form.area || '—'],
      ['Rent', form.monthly_rent ? `${formatPrice(Number(form.monthly_rent))}/month` : '—'],
      ['Deposit', form.deposit !== '' ? formatPrice(Number(form.deposit)) : '—'],
      ['Minimum lease', form.minimum_lease || '—'],
      ['Amenities', form.amenities.length ? form.amenities.join(', ') : 'None selected'],
      ['Photos', photos.length ? `${photos.length} photo(s) ready to upload` : 'No photos selected (optional)'],
    ];
    return (
      <Card style={styles.card}>
        <Text style={styles.cardTitle}>Review your listing</Text>
        {rows.map(([label, value]) => (
          <View key={label} style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{label}</Text>
            <Text style={styles.summaryValue}>{value}</Text>
          </View>
        ))}
        <View style={styles.priceBox}>
          <Text style={styles.priceLabel}>{editMode ? 'Editing your listing' : 'Publishing fee via M-Pesa'}</Text>
          {editMode ? null : <Text style={styles.priceValue}>KSh 100</Text>}
          <Text style={styles.note}>
            {editMode
              ? 'Your changes are saved when you submit.'
              : 'Your listing is created as pending and goes live after payment.'}
          </Text>
        </View>
      </Card>
    );
  };

  return (
    <Screen
      title={editMode ? 'Edit listing' : 'Post a listing'}
      subtitle={`Step ${step + 1} of ${STEPS.length} · ${STEPS[step]}`}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.steps}
        contentContainerStyle={{ width: '100%' }}
      >
        {STEPS.map((label, index) => (
          <TouchableOpacity
            key={label}
            accessibilityRole="button"
            accessibilityLabel={`Step ${index + 1}: ${label}`}
            disabled={index > step}
            onPress={() => setStep(index)}
            style={styles.stepItem}
          >
            <View style={[
              styles.stepCircle,
              index < step && styles.stepCircleDone,
              index === step && styles.stepCircleActive,
            ]}
            >
              <Text style={[
                styles.stepNumber,
                index < step && styles.stepNumberDone,
                index === step && styles.stepNumberActive,
              ]}
              >
                {index < step ? '✓' : index + 1}
              </Text>
            </View>
            <Text numberOfLines={1} style={[styles.stepLabel, index === step && styles.stepLabelActive]}>{label}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${((step + 1) / STEPS.length) * 100}%` }]} />
      </View>

      {step === 0 ? renderBasics() : null}
      {step === 1 ? renderLocation() : null}
      {step === 2 ? renderAmenities() : null}
      {step === 3 ? renderPhotos() : null}
      {step === 4 ? renderReview() : null}

      <View style={styles.footer}>
        <Button
          variant="outline"
          icon="arrow-left"
          onPress={handleBack}
          disabled={step === 0 || submitting}
          style={styles.footerButton}
        >
          Back
        </Button>
        {step < STEPS.length - 1 ? (
          <Button icon="arrow-right" iconPosition="right" onPress={handleNext} style={styles.footerButton}>
            Continue
          </Button>
        ) : (
          <Button
            icon="send-outline"
            loading={submitting}
            onPress={submit}
            style={styles.footerButton}
          >
            {editMode ? 'Save changes' : 'Submit listing'}
          </Button>
        )}
      </View>
    </Screen>
  );
}
