import React, { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStyles } from '../../theme/responsive';
import { listingImageUri } from '../../utils/format';

/** Always renders something: a real photo, or a branded placeholder when none exists. */
export default function ListingImage({ listing, height = 180, style, resizeMode = 'cover', borderRadius }) {
  const [failed, setFailed] = useState(false);
  const uri = listingImageUri(listing);
  const styles = useStyles((theme, r) => ({
    root: { width: '100%', height: r.rs(height), borderRadius: borderRadius ?? r.rs(14), overflow: 'hidden', backgroundColor: theme.surfaceMuted },
    image: { width: '100%', height: '100%' },
    placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    label: { marginTop: r.rs(8), color: theme.textMuted, fontSize: r.rf(12) },
  }), [height, borderRadius]);

  if (!uri || failed) {
    return (
      <View style={[styles.root, style]} accessibilityRole="image" accessibilityLabel="No listing photo available">
        <LinearGradient colors={['#e9f5ee', '#d8eadf']} style={styles.placeholder}>
          <MaterialCommunityIcons name="home-outline" size={40} color="#4d8466" />
        </LinearGradient>
      </View>
    );
  }

  return (
    <View style={[styles.root, style]}>
      <Image
        accessibilityRole="image"
        accessibilityLabel={listing?.title ? `Photo of ${listing.title}` : 'Listing photo'}
        source={{ uri }}
        resizeMode={resizeMode}
        style={styles.image}
        onError={() => setFailed(true)}
      />
    </View>
  );
}

export { ListingImage };
