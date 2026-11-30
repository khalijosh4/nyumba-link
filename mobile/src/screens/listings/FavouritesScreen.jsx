import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import Screen from '../../components/ui/Screen';
import ListingCard from '../../components/listings/ListingCard';
import { listingsApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { normalizeListings } from '../../utils/format';

export default function FavouritesScreen({ navigation }) {
  const responsive = useResponsive();
  const activeRef = useRef(true);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => () => {
    activeRef.current = false;
  }, []);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const { data } = await listingsApi.getFavourites();
      if (!activeRef.current) return;
      setListings(normalizeListings(data));
    } catch (err) {
      if (activeRef.current) setError(err);
    } finally {
      if (activeRef.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useFocusEffect(useCallback(() => {
    activeRef.current = true;
    load();
    return () => {
      activeRef.current = false;
    };
  }, [load]));

  const styles = useStyles((theme, r) => ({
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(12) },
  }));

  const columns = responsive.columns;
  const gutter = responsive.rs(12);
  const cardWidth = (responsive.contentWidth - gutter * (columns - 1)) / columns;

  const handleToggleFavourite = (saved, item) => {
    if (saved) return;
    setListings((prev) => prev.filter((entry) => entry.id !== item?.id));
  };

  return (
    <Screen
      title="Saved homes"
      subtitle="Listings you want to revisit"
      loading={loading}
      error={error}
      onRetry={() => load()}
      refreshing={refreshing}
      onRefresh={() => load({ silent: true })}
      empty={!loading && !error && listings.length === 0}
      emptyTitle="No saved homes yet"
      emptyMessage="Tap the heart on any listing to keep it here for later."
      emptyActionLabel="Browse homes"
      onEmptyAction={() => navigation.navigate('Browse', { screen: 'Browse' })}
    >
      <View style={styles.grid}>
        {listings.map((item) => (
          <ListingCard
            key={item.id}
            listing={item}
            style={{ flexBasis: cardWidth, width: cardWidth, maxWidth: cardWidth }}
            onPress={() => navigation.navigate('ListingDetails', { listing: item, id: item.id })}
            onToggleFavourite={handleToggleFavourite}
          />
        ))}
      </View>
    </Screen>
  );
}
