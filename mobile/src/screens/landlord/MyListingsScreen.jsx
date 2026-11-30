import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { listingsApi } from '../../services/api';
import { useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, normalizeListings, roomLabel, statusTone } from '../../utils/format';
import ListingImage from '../../components/listings/ListingImage';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ModalSheet from '../../components/ui/ModalSheet';
import Screen from '../../components/ui/Screen';
import { ErrorState } from '../../components/ui/StateViews';

function isExpired(listing) {
  if (String(listing?.status || '').toLowerCase() === 'expired') return true;
  if (!listing?.expires_at) return false;
  const date = new Date(listing.expires_at);
  return !Number.isNaN(date.getTime()) && date.getTime() < Date.now();
}

export default function MyListingsScreen() {
  const { canManageListings } = useAuth();
  const { showToast } = useToast();
  const navigation = useNavigation();
  const mounted = useRef(true);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const loadListings = useCallback(async (refresh = false) => {
    if (!canManageListings || !mounted.current) return;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const { data } = await listingsApi.getMine();
      if (mounted.current) setListings(normalizeListings(data));
    } catch (requestError) {
      if (mounted.current) {
        setError(requestError);
        showToast(requestError?.message || 'Could not load your listings.', 'error');
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [canManageListings, showToast]);

  useFocusEffect(
    useCallback(() => {
      if (canManageListings) loadListings(false);
      return undefined;
    }, [canManageListings, loadListings]),
  );

  const confirmDelete = async () => {
    if (!pendingDelete?.id) return;
    setDeleting(true);
    try {
      const { data } = await listingsApi.remove(pendingDelete.id);
      if (mounted.current) {
        showToast(data?.message || 'Listing deleted.', 'success');
        setPendingDelete(null);
      }
      await loadListings(false);
    } catch (requestError) {
      if (mounted.current) showToast(requestError?.message || 'Could not delete the listing.', 'error');
    } finally {
      if (mounted.current) setDeleting(false);
    }
  };

  const openPayment = (listing, type) => navigation.navigate('Payments', {
    type,
    paymentType: type,
    listingId: listing?.id,
    listing_id: listing?.id,
    listing,
  });

  const styles = useStyles((theme, r) => {
    const columns = r.isPhone ? 1 : 2;
    const gap = r.rs(12);
    return {
      grid: { flexDirection: 'row', flexWrap: 'wrap', width: '100%' },
      card: { width: Math.floor((r.contentWidth - gap * (columns - 1)) / columns), marginBottom: gap },
      press: { width: '100%' },
      image: { borderRadius: 0, height: r.rs(r.isPhone ? 132 : 116) },
      badge: { position: 'absolute', top: r.rs(10), right: r.rs(10) },
      body: { padding: r.rs(14) },
      titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8), paddingRight: r.rs(64), minHeight: r.rs(38) },
      title: { flex: 1, fontSize: r.rf(16), fontWeight: '800', color: theme.text },
      price: { fontSize: r.rf(16), fontWeight: '800', color: theme.primaryDark, marginTop: r.rs(8) },
      detail: { flexDirection: 'row', alignItems: 'center', gap: r.rs(6), marginTop: r.rs(7) },
      detailText: { fontSize: r.rf(12), color: theme.textMuted },
      detailStrong: { fontSize: r.rf(12), color: theme.text, fontWeight: '700' },
      amenities: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(5), marginTop: r.rs(10) },
      amenity: { fontSize: r.rf(11), color: theme.primaryDark, backgroundColor: theme.primarySoft, paddingHorizontal: r.rs(8), paddingVertical: r.rs(4), borderRadius: r.rs(999) },
      actions: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(12) },
      modalText: { fontSize: r.rf(14), color: theme.textMuted, lineHeight: r.rf(21) },
      modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: r.rs(8) },
    };
  });

  if (!canManageListings) {
    return (
      <Screen title="My listings">
        <ErrorState
          title="Not authorized"
          message="Only landlords, caretakers and admins can manage listings."
        />
      </Screen>
    );
  }

  return (
    <Screen
      title="My listings"
      subtitle="Manage, renew and publish your properties"
      actions={(
        <Button
          size="sm"
          icon="plus"
          iconPosition="left"
          onPress={() => navigation.navigate('PostListing')}
        >
          Post
        </Button>
      )}
      loading={loading}
      error={error}
      onRetry={() => loadListings(false)}
      empty={!loading && !error && listings.length === 0}
      emptyTitle="No listings yet"
      emptyMessage="Post your first property to start receiving enquiries."
      emptyActionLabel="Post a listing"
      onEmptyAction={() => navigation.navigate('PostListing')}
      refreshing={refreshing}
      onRefresh={() => loadListings(true)}
    >
      <View style={styles.grid}>
        {listings.map((listing) => {
          const expired = isExpired(listing);
          return (
            <Card key={listing.id} padded={false} style={styles.card}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`View ${listing.title}`}
                activeOpacity={0.88}
                onPress={() => navigation.navigate('ListingDetails', { id: listing.id })}
                style={styles.press}
              >
                <ListingImage listing={listing} height={132} style={styles.image} />
                <View style={styles.badge}>
                  <Badge label={listing.status || 'pending'} tone={statusTone(listing.status)} />
                </View>
                <View style={styles.body}>
                  <View style={styles.titleRow}>
                    <Text numberOfLines={2} style={styles.title}>{listing.title}</Text>
                  </View>
                  <Text style={styles.price}>{formatPrice(listing.monthly_rent)} / month</Text>
                  <View style={styles.detail}>
                    <MaterialCommunityIcons name="map-marker-outline" size={15} color="#567266" />
                    <Text numberOfLines={1} style={styles.detailText}>
                      {listing.area} · {roomLabel(listing.room_type)}
                    </Text>
                  </View>
                  <View style={styles.detail}>
                    <MaterialCommunityIcons name="eye-outline" size={15} color="#567266" />
                    <Text style={styles.detailText}>{listing.views || 0} views</Text>
                    <MaterialCommunityIcons name="calendar-check-outline" size={15} color="#567266" style={{ marginLeft: 10 }} />
                    <Text style={styles.detailText}>{listing.booking_count || 0} bookings</Text>
                  </View>
                  <View style={styles.detail}>
                    <MaterialCommunityIcons name="clock-outline" size={15} color="#567266" />
                    <Text style={styles.detailStrong}>Expires {formatDate(listing.expires_at)}</Text>
                  </View>
                  {listing.amenities?.length ? (
                    <View style={styles.amenities}>
                      {listing.amenities.slice(0, 4).map((amenity) => (
                        <Text key={String(amenity)} numberOfLines={1} style={styles.amenity}>{String(amenity)}</Text>
                      ))}
                      {listing.amenities.length > 4 ? (
                        <Text style={styles.amenity}>+{listing.amenities.length - 4}</Text>
                      ) : null}
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>
              <View style={[styles.body, { paddingTop: 0 }]}>
                <View style={styles.actions}>
                  <Button size="sm" variant="secondary" icon="pencil-outline" onPress={() => navigation.navigate('PostListing', { listing })}>
                    Edit
                  </Button>
                  {expired ? (
                    <Button size="sm" variant="outline" icon="refresh" onPress={() => openPayment(listing, 'listing_renewal')}>
                      Renew
                    </Button>
                  ) : null}
                  <Button size="sm" variant="danger" icon="delete-outline" onPress={() => setPendingDelete(listing)}>
                    Delete
                  </Button>
                </View>
              </View>
            </Card>
          );
        })}
      </View>

      <ModalSheet
        visible={Boolean(pendingDelete)}
        title="Delete this listing?"
        subtitle={pendingDelete?.title}
        onClose={() => setPendingDelete(null)}
        footer={(
          <View style={styles.modalFooter}>
            <Button size="sm" variant="ghost" onPress={() => setPendingDelete(null)} disabled={deleting}>Cancel</Button>
            <Button size="sm" variant="danger" loading={deleting} onPress={confirmDelete}>Delete</Button>
          </View>
        )}
      >
        <Text style={styles.modalText}>
          This permanently removes the listing and its photos. This action cannot be undone.
        </Text>
      </ModalSheet>
    </Screen>
  );
}
