import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useStyles } from '../../theme/responsive';
import { RADIUS, SHADOW } from '../../theme/tokens';
import { formatPrice, roomLabel, timeAgo } from '../../utils/format';
import { listingsApi } from '../../services/api';
import Badge from '../ui/Badge';
import ListingImage from './ListingImage';

export default function ListingCard({ listing, onPress, onToggleFavourite, showFavourite = true, style }) {
  const { isLoggedIn } = useAuth();
  const { showToast } = useToast();
  const styles = useStyles((theme, r) => ({
    card: { backgroundColor: theme.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: theme.border, overflow: 'hidden', ...SHADOW.light },
    press: { width: '100%' },
    imageWrap: { position: 'relative' },
    image: { borderRadius: 0, height: r.rs(r.isCompact ? 164 : 190) },
    badge: { position: 'absolute', top: r.rs(10), left: r.rs(10) },
    favourite: {
      position: 'absolute', top: r.rs(8), right: r.rs(8), width: r.touchTarget, height: r.touchTarget,
      borderRadius: r.rs(22), backgroundColor: 'rgba(255,255,255,0.94)', alignItems: 'center', justifyContent: 'center',
    },
    body: { padding: r.rs(14) },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8) },
    title: { flex: 1, fontSize: r.rf(16), lineHeight: r.rf(21), fontWeight: '800', color: theme.text },
    price: { fontSize: r.rf(15), fontWeight: '800', color: theme.primaryDark, flexShrink: 0 },
    locationRow: { flexDirection: 'row', alignItems: 'center', gap: r.rs(4), marginTop: r.rs(5) },
    location: { flex: 1, fontSize: r.rf(13), color: theme.textMuted },
    meta: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(10) },
    amenity: { fontSize: r.rf(11), color: theme.primaryDark, backgroundColor: theme.primarySoft, paddingHorizontal: r.rs(8), paddingVertical: r.rs(4), borderRadius: RADIUS.pill, overflow: 'hidden', maxWidth: '100%' },
    footer: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: r.rs(12) },
    posted: { fontSize: r.rf(11), color: theme.textFaint },
  }), []);

  const toggleFavourite = async () => {
    if (!isLoggedIn) {
      showToast('Sign in to save listings.', 'info');
      return;
    }
    try {
      const { data } = await listingsApi.toggleFavourite(listing.id);
      onToggleFavourite?.(Boolean(data?.saved), listing);
      showToast(data?.saved ? 'Saved to favourites.' : 'Removed from favourites.', 'success');
    } catch (error) {
      showToast(error.message, 'error');
    }
  };

  return (
    <View style={[styles.card, style]}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel={`View ${listing.title}`} activeOpacity={0.88} onPress={onPress} style={styles.press}>
        <View style={styles.imageWrap}>
          <ListingImage listing={listing} height={164} style={styles.image} />
          {listing.is_featured ? <View style={styles.badge}><Badge label="Featured" tone="warning" /></View> : null}
        </View>
        <View style={styles.body}>
          <View style={styles.top}>
            <Text numberOfLines={2} style={styles.title}>{listing.title}</Text>
            <Text style={styles.price}>{formatPrice(listing.monthly_rent)}</Text>
          </View>
          <View style={styles.locationRow}>
            <MaterialCommunityIcons name="map-marker-outline" size={14} color="#567266" />
            <Text numberOfLines={1} style={styles.location}>{listing.area}</Text>
          </View>
          <View style={styles.meta}>
            <Text style={styles.amenity}>{roomLabel(listing.room_type)}</Text>
            {listing.amenities?.slice(0, 2).map((amenity) => (
              <Text key={String(amenity)} numberOfLines={1} style={styles.amenity}>{String(amenity)}</Text>
            ))}
          </View>
          <View style={styles.footer}>
            <Text style={styles.posted}>{listing.published_at || listing.created_at ? `Posted ${timeAgo(listing.published_at || listing.created_at)}` : 'Available now'}</Text>
          </View>
        </View>
      </TouchableOpacity>
      {showFavourite ? (
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={listing.isFavourite ? 'Remove from favourites' : 'Save listing'}
          onPress={toggleFavourite}
          style={styles.favourite}
        >
          <MaterialCommunityIcons name={listing.isFavourite ? 'heart' : 'heart-outline'} size={21} color={listing.isFavourite ? '#c23b3b' : '#4d6e5d'} />
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

export { ListingCard };
