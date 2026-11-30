import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Screen from '../../components/ui/Screen';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import Chip from '../../components/ui/Chip';
import Input from '../../components/ui/Input';
import ModalSheet from '../../components/ui/ModalSheet';
import ListingImage from '../../components/listings/ListingImage';
import { PAYMENT_TYPES } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { bookingsApi, listingsApi, paymentsApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, formatTime, normalizeListing, roomLabel } from '../../utils/format';

const VIEWING_TIMES = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];
const PAID_STATUSES = ['success', 'succeeded', 'paid', 'completed'];
const FAILED_STATUSES = ['failed', 'cancelled', 'expired', 'timeout'];
const MAX_POLL_ATTEMPTS = 24;
const POLL_INTERVAL = 5000;

const isValidDate = (value) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
};

export default function ListingDetailsScreen({ navigation, route }) {
  const responsive = useResponsive();
  const { showToast } = useToast();
  const { isTenant, user, refreshUser } = useAuth();
  const routeListing = route.params?.listing;
  const id = route.params?.id || routeListing?.id || null;

  const [listing, setListing] = useState(() => normalizeListing(routeListing || {}));
  const [loading, setLoading] = useState(Boolean(id));
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(!id && !routeListing);
  const [refreshToken, setRefreshToken] = useState(0);
  const [activePhoto, setActivePhoto] = useState(0);
  const [favouriteBusy, setFavouriteBusy] = useState(false);

  const [bookingOpen, setBookingOpen] = useState(false);
  const [viewingDate, setViewingDate] = useState('');
  const [viewingTime, setViewingTime] = useState(VIEWING_TIMES[0]);
  const [message, setMessage] = useState('');
  const [dateError, setDateError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [paymentOpen, setPaymentOpen] = useState(false);
  const [phone, setPhone] = useState(() => user?.phone || '');
  const [paymentError, setPaymentError] = useState('');
  const [paying, setPaying] = useState(false);
  const pollTimer = useRef(null);
  const galleryRef = useRef(null);
  const aliveRef = useRef(true);

  useEffect(() => () => {
    aliveRef.current = false;
    if (pollTimer.current) clearTimeout(pollTimer.current);
  }, []);

  useEffect(() => {
    if (!id) {
      setLoading(false);
      return undefined;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setNotFound(false);

    listingsApi.getById(id)
      .then(({ data }) => {
        if (cancelled) return;
        const raw = data?.listing || data;
        if (!raw || (Array.isArray(raw) && raw.length === 0)) {
          setNotFound(true);
          return;
        }
        setListing(normalizeListing(raw));
        setActivePhoto(0);
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 404) {
          setNotFound(true);
        } else if (routeListing) {
          showToast(`Showing saved details. ${err.message}`, 'warning');
        } else {
          setError(err);
        }
      })
      .finally(() => {
        if (!cancelled && aliveRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [id, refreshToken, routeListing, showToast]);

  const refresh = useCallback(() => {
    if (!id) {
      setRefreshing(false);
      return;
    }
    setRefreshing(true);
    setRefreshToken((value) => value + 1);
  }, [id]);

  const toggleFavourite = async () => {
    if (!listing?.id) return;
    setFavouriteBusy(true);
    try {
      const { data } = await listingsApi.toggleFavourite(listing.id);
      const saved = Boolean(data?.saved);
      if (aliveRef.current) setListing((prev) => ({ ...prev, isFavourite: saved }));
      showToast(saved ? 'Saved to favourites.' : 'Removed from favourites.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (aliveRef.current) setFavouriteBusy(false);
    }
  };

  const submitBooking = async () => {
    const date = viewingDate.trim();
    if (!isValidDate(date)) {
      setDateError('Enter a valid date in YYYY-MM-DD format.');
      return;
    }
    const chosen = new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)) - 1, Number(date.slice(8, 10)));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen < today) {
      setDateError('Choose today or a future date.');
      return;
    }
    setDateError('');
    setSubmitting(true);
    try {
      await bookingsApi.create({
        listing_id: listing.id,
        viewing_date: date,
        viewing_time: viewingTime,
        message: message.trim(),
      });
      if (aliveRef.current) {
        setBookingOpen(false);
        setViewingDate('');
        setMessage('');
      }
      showToast('Viewing request sent.', 'success');
      navigation.navigate('Bookings');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      if (aliveRef.current) setSubmitting(false);
    }
  };

  const pollPayment = useCallback((paymentId, attempt = 0) => {
    if (!aliveRef.current) return;
    if (attempt >= MAX_POLL_ATTEMPTS) {
      setPaying(false);
      setPaymentOpen(false);
      showToast('Payment is still processing. Check Payments for updates.', 'warning');
      return;
    }
    pollTimer.current = setTimeout(async () => {
      if (!aliveRef.current) return;
      try {
        const { data } = await paymentsApi.getStatus(paymentId);
        if (!aliveRef.current) return;
        const status = String(data?.status || data?.payment?.status || '').toLowerCase();
        if (PAID_STATUSES.includes(status)) {
          try {
            await refreshUser();
          } catch {
            // Listing refresh below still reveals unlocked contact details.
          }
          if (!aliveRef.current) return;
          setPaying(false);
          setPaymentOpen(false);
          setRefreshToken((value) => value + 1);
          showToast('Contact details unlocked.', 'success');
          return;
        }
        if (FAILED_STATUSES.includes(status)) {
          setPaying(false);
          setPaymentOpen(false);
          showToast(`Payment ${status}. Please try again.`, 'error');
          return;
        }
        pollPayment(paymentId, attempt + 1);
      } catch (err) {
        if (!aliveRef.current) return;
        setPaying(false);
        setPaymentError(err.message);
        showToast(err.message, 'error');
      }
    }, POLL_INTERVAL);
  }, [refreshUser, showToast]);

  const unlockContact = async () => {
    const phoneNumber = phone.trim();
    if (!phoneNumber) {
      setPaymentError('Enter the M-Pesa phone number.');
      return;
    }
    setPaymentError('');
    setPaying(true);
    try {
      const { data } = await paymentsApi.initiate({
        type: 'tenant_access',
        phone: phoneNumber,
        listing_id: listing.id,
      });
      const paymentId = data?.payment?.id || data?.id || data?.payment_id;
      if (!paymentId) throw new Error('Could not start the payment. Please try again.');
      showToast('Check your phone for the M-Pesa prompt.', 'info');
      pollPayment(paymentId, 0);
    } catch (err) {
      if (!aliveRef.current) return;
      setPaying(false);
      setPaymentError(err.message);
      showToast(err.message, 'error');
    }
  };

  const openLink = async (url) => {
    try {
      await Linking.openURL(url);
    } catch {
      showToast('Could not open that link.', 'error');
    }
  };

  const styles = useStyles((theme, r) => {
    const touch = Math.max(r.touchTarget, 44);
    return {
      favouriteButton: {
        width: touch, height: touch, borderRadius: touch / 2,
        alignItems: 'center', justifyContent: 'center',
      },
      gallery: { height: r.rs(r.isTablet ? 320 : 250) },
      galleryPage: { justifyContent: 'center', alignItems: 'center' },
      galleryImage: { borderRadius: 0 },
      dots: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        marginTop: r.rs(10), gap: r.rs(4),
      },
      dot: { width: r.rs(6), height: r.rs(6), borderRadius: r.rs(3), backgroundColor: theme.borderStrong },
      dotActive: { backgroundColor: theme.primary, width: r.rs(9), height: r.rs(9), borderRadius: r.rs(5) },
      galleryCount: { textAlign: 'center', marginTop: r.rs(4), fontSize: r.rf(11), color: theme.textFaint },
      summary: { marginBottom: r.rs(18) },
      title: { fontSize: r.rf(r.isTablet ? 24 : 21), fontWeight: '800', color: theme.text, lineHeight: r.rf(r.isTablet ? 31 : 28) },
      priceRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: r.rs(10), marginTop: r.rs(10) },
      price: { fontSize: r.rf(21), fontWeight: '800', color: theme.primaryDark },
      detailLine: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(6) },
      metaLine: { flexDirection: 'row', alignItems: 'center', gap: r.rs(6), marginTop: r.rs(10) },
      metaText: { fontSize: r.rf(13), color: theme.textMuted },
      bookButton: { marginBottom: r.rs(20) },
      section: { marginBottom: r.rs(16) },
      sectionTitle: { fontSize: r.rf(16), fontWeight: '800', color: theme.text, marginBottom: r.rs(10) },
      bodyText: { fontSize: r.rf(14), color: theme.textMuted, lineHeight: r.rf(21) },
      amenityWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(8) },
      landlordRow: { flexDirection: 'row', alignItems: 'center', gap: r.rs(12) },
      avatar: {
        width: r.rs(46), height: r.rs(46), borderRadius: r.rs(23),
        backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center',
      },
      landlordName: { fontSize: r.rf(15), fontWeight: '800', color: theme.text },
      landlordRole: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(2) },
      locked: { marginTop: r.rs(14), alignItems: 'flex-start' },
      lockedText: { fontSize: r.rf(13), color: theme.textMuted, lineHeight: r.rf(19), marginBottom: r.rs(12) },
      contactRow: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(8), marginTop: r.rs(14) },
      contactButton: { minHeight: touch },
      helper: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(10), lineHeight: r.rf(18) },
      chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
      field: { marginBottom: r.rs(14) },
      fieldLabel: { fontSize: r.rf(13), fontWeight: '700', color: theme.text, marginBottom: r.rs(8) },
    };
  });

  const photos = (listing?.images || []).map((image) => (typeof image === 'string' ? { url: image } : image || {}));
  if (photos.length === 0 && listing?.primary_image) photos.push({ url: listing.primary_image });
  const galleryWidth = responsive.contentWidth;
  const galleryHeight = responsive.rs(responsive.isTablet ? 320 : 250);

  const landlord = listing?.landlord || {};
  const landlordName = [landlord.first_name, landlord.last_name].filter(Boolean).join(' ')
    || landlord.name || 'Property owner';
  const landlordPhone = landlord.phone || listing?.landlord_phone || null;
  const landlordEmail = landlord.email || listing?.landlord_email || null;
  const hasContact = Boolean(landlordPhone || landlordEmail);
  const showLocked = isTenant && !hasContact;
  const accessAmount = PAYMENT_TYPES.find((item) => item.value === 'tenant_access')?.amount || 50;

  if (notFound) {
    return (
      <Screen
        title="Listing details"
        loading={loading}
        empty={!loading}
        emptyTitle="Listing not found"
        emptyMessage="This home may have been removed or is no longer available."
        emptyActionLabel="Browse homes"
        onEmptyAction={() => navigation.navigate('Browse', { screen: 'Browse' })}
      />
    );
  }

  return (
    <Screen
      title={listing?.title || 'Listing details'}
      actions={
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={listing?.isFavourite ? 'Remove from favourites' : 'Save listing'}
          disabled={favouriteBusy}
          onPress={toggleFavourite}
          style={styles.favouriteButton}
        >
          {favouriteBusy ? (
            <ActivityIndicator size="small" color="#146c43" />
          ) : (
            <MaterialCommunityIcons
              name={listing?.isFavourite ? 'heart' : 'heart-outline'}
              size={responsive.rf(22)}
              color={listing?.isFavourite ? '#c23b3b' : '#146c43'}
            />
          )}
        </TouchableOpacity>
      }
      loading={loading && !listing?.id}
      error={error && !listing?.id ? error : null}
      onRetry={refresh}
      refreshing={refreshing}
      onRefresh={refresh}
    >
      {photos.length > 0 ? (
        <View style={styles.section}>
          <ScrollView
            ref={galleryRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            style={styles.gallery}
            onMomentumScrollEnd={(event) => {
              const index = Math.round(event.nativeEvent.contentOffset.x / galleryWidth);
              setActivePhoto(Math.max(0, Math.min(photos.length - 1, index)));
            }}
          >
            {photos.map((photo, index) => (
              <View
                key={`${photo?.url || 'photo'}-${index}`}
                style={[{ width: galleryWidth, height: galleryHeight }, styles.galleryPage]}
              >
                <ListingImage
                  listing={{ ...listing, primary_image: photo?.url, images: [] }}
                  height={galleryHeight}
                  style={[{ width: galleryWidth, height: galleryHeight }, styles.galleryImage]}
                />
              </View>
            ))}
          </ScrollView>
          {photos.length > 1 ? (
            <>
              <View style={styles.dots}>
                {photos.map((_, index) => (
                  <TouchableOpacity
                    key={`dot-${index}`}
                    accessibilityRole="button"
                    accessibilityLabel={`View photo ${index + 1}`}
                    accessibilityState={{ selected: index === activePhoto }}
                    hitSlop={19}
                    onPress={() => {
                      setActivePhoto(index);
                      galleryRef.current?.scrollTo({ x: index * galleryWidth, animated: true });
                    }}
                  >
                    <View style={[styles.dot, index === activePhoto && styles.dotActive]} />
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.galleryCount}>{activePhoto + 1} / {photos.length}</Text>
            </>
          ) : null}
        </View>
      ) : (
        <View style={styles.section}>
          <ListingImage listing={listing} height={galleryHeight} style={styles.galleryImage} />
        </View>
      )}

      <View style={styles.summary}>
        <Text style={styles.title}>{listing?.title}</Text>
        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPrice(listing?.monthly_rent)} / month</Text>
          <Badge label={roomLabel(listing?.room_type)} tone="success" />
        </View>
        <View style={styles.metaLine}>
          <MaterialCommunityIcons name="map-marker-outline" size={16} color="#567266" />
          <Text style={styles.metaText}>{listing?.area}</Text>
        </View>
        {Number(listing?.deposit) > 0 ? (
          <Text style={styles.detailLine}>Deposit: {formatPrice(listing.deposit)}</Text>
        ) : null}
        <Text style={styles.detailLine}>Available from: {formatDate(listing?.available_from)}</Text>
        <Text style={styles.detailLine}>Published: {formatDate(listing?.published_at || listing?.created_at)}</Text>
      </View>

      <Button
        fullWidth
        size="lg"
        icon="calendar-check-outline"
        style={styles.bookButton}
        onPress={() => setBookingOpen(true)}
      >
        Book viewing
      </Button>

      {listing?.description ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>About this home</Text>
          <Text style={styles.bodyText}>{listing.description}</Text>
        </Card>
      ) : null}

      {listing?.amenities?.length > 0 ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Amenities</Text>
          <View style={styles.amenityWrap}>
            {listing.amenities.map((amenity, index) => (
              <Badge key={`${amenity}-${index}`} label={String(amenity)} tone="info" />
            ))}
          </View>
        </Card>
      ) : null}

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Landlord</Text>
        <View style={styles.landlordRow}>
          <View style={styles.avatar}>
            <MaterialCommunityIcons name="account-outline" size={responsive.rf(24)} color="#146c43" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.landlordName}>{landlordName}</Text>
            <Text style={styles.landlordRole}>Property owner</Text>
          </View>
        </View>

        {showLocked ? (
          <View style={styles.locked}>
            <MaterialCommunityIcons name="lock-outline" size={responsive.rf(20)} color="#b7791f" />
            <Text style={styles.lockedText}>
              Contact details are hidden. Unlock them to call or email the landlord directly.
            </Text>
            <Button
              icon="cellphone-lock"
              onPress={() => {
                setPhone((current) => current || user?.phone || '');
                setPaymentError('');
                setPaymentOpen(true);
              }}
            >
              Unlock contact (KSh {accessAmount})
            </Button>
          </View>
        ) : hasContact ? (
          <View style={styles.contactRow}>
            {landlordPhone ? (
              <Button
                variant="outline"
                size="sm"
                icon="phone-outline"
                style={styles.contactButton}
                onPress={() => openLink(`tel:${landlordPhone}`)}
              >
                Call landlord
              </Button>
            ) : null}
            {landlordEmail ? (
              <Button
                variant="outline"
                size="sm"
                icon="email-outline"
                style={styles.contactButton}
                onPress={() => openLink(`mailto:${landlordEmail}`)}
              >
                Email landlord
              </Button>
            ) : null}
          </View>
        ) : null}
      </Card>

      <ModalSheet
        visible={bookingOpen}
        title="Book a viewing"
        subtitle={listing?.title}
        onClose={() => setBookingOpen(false)}
        footer={
          <Button fullWidth loading={submitting} disabled={submitting} onPress={submitBooking}>
            Send viewing request
          </Button>
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: responsive.isTablet ? 380 : 420 }}
        >
          <View style={styles.field}>
            <Input
              label="Viewing date"
              icon="calendar-outline"
              placeholder="YYYY-MM-DD"
              value={viewingDate}
              error={dateError}
              onChangeText={(value) => {
                setViewingDate(value);
                if (dateError) setDateError('');
              }}
            />
          </View>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Preferred time</Text>
            <View style={styles.chipWrap}>
              {VIEWING_TIMES.map((time) => (
                <Chip
                  key={time}
                  label={formatTime(time)}
                  selected={viewingTime === time}
                  style={{ minHeight: Math.max(responsive.touchTarget, 44) }}
                  onPress={() => setViewingTime(time)}
                />
              ))}
            </View>
          </View>
          <View style={styles.field}>
            <Input
              label="Message (optional)"
              icon="message-text-outline"
              multiline
              placeholder="Introduce yourself or suggest a time"
              value={message}
              onChangeText={setMessage}
            />
          </View>
        </ScrollView>
      </ModalSheet>

      <ModalSheet
        visible={paymentOpen}
        title="Unlock contact"
        subtitle={`One-time KSh ${accessAmount} M-Pesa payment`}
        onClose={() => {
          if (!paying) setPaymentOpen(false);
        }}
        footer={
          <Button fullWidth loading={paying} disabled={paying} onPress={unlockContact}>
            Pay KSh {accessAmount}
          </Button>
        }
      >
        <Input
          label="M-Pesa phone number"
          icon="cellphone"
          keyboardType="phone-pad"
          placeholder="07XXXXXXXX"
          value={phone}
          error={paymentError}
          onChangeText={(value) => {
            setPhone(value);
            if (paymentError) setPaymentError('');
          }}
        />
        <Text style={styles.helper}>
          You will receive an M-Pesa prompt. We check the payment automatically and reveal the
          landlord's contact details once it succeeds.
        </Text>
      </ModalSheet>
    </Screen>
  );
}
