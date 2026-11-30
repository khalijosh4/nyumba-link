import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import ListingCard from '../../components/listings/ListingCard';
import { APP_NAME, AREAS, ROOM_TYPES } from '../../config';
import { listingsApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { normalizeListings } from '../../utils/format';

export default function HomeScreen({ navigation }) {
  const responsive = useResponsive();
  const activeRef = useRef(true);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchText, setSearchText] = useState('');

  useEffect(() => () => {
    activeRef.current = false;
  }, []);

  const load = useCallback(async ({ silent = false } = {}) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const { data } = await listingsApi.getAll({
        limit: responsive.isTablet ? 6 : 4,
        sort: 'popular',
      });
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
  }, [responsive.isTablet]);

  // Refetch whenever the Discover tab comes back into view so freshly posted
  // listings (or changes made on other tabs) are reflected here.
  useFocusEffect(useCallback(() => {
    activeRef.current = true;
    load();
    return () => {
      activeRef.current = false;
    };
  }, [load]));

  const goToBrowse = useCallback((params = {}) => {
    navigation.navigate('Browse', { screen: 'Browse', params });
  }, [navigation]);

  const submitSearch = () => {
    const text = searchText.trim();
    goToBrowse(text ? { search: text } : {});
  };

  const styles = useStyles((theme, r) => {
    const touch = Math.max(r.touchTarget, 44);
    return {
      hero: {
        borderRadius: r.rs(22),
        padding: r.rs(18),
        marginBottom: r.rs(22),
        overflow: 'hidden',
      },
      heroTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
      brand: { flexDirection: 'row', alignItems: 'center', gap: r.rs(8), minWidth: 0 },
      brandName: { fontSize: r.rf(19), fontWeight: '800', color: theme.white },
      bell: {
        width: touch, height: touch, borderRadius: touch / 2,
        alignItems: 'center', justifyContent: 'center',
        backgroundColor: 'rgba(255,255,255,0.18)',
      },
      heroTitle: {
        fontSize: r.rf(r.isTablet ? 27 : 23), fontWeight: '800', color: theme.white,
        marginTop: r.rs(18), lineHeight: r.rf(r.isTablet ? 34 : 30),
      },
      heroSubtitle: {
        fontSize: r.rf(13), color: 'rgba(255,255,255,0.86)', marginTop: r.rs(6),
        lineHeight: r.rf(19),
      },
      searchRow: {
        flexDirection: 'row', alignItems: 'center', marginTop: r.rs(16),
        backgroundColor: theme.surface, borderRadius: r.rs(14),
        paddingHorizontal: r.rs(8), minHeight: touch + r.rs(6),
      },
      searchInput: {
        flex: 1, color: theme.text, fontSize: r.rf(14), paddingVertical: r.rs(10),
      },
      searchButton: {
        width: touch, height: touch, alignItems: 'center', justifyContent: 'center',
      },
      statsRow: { flexDirection: 'row', gap: r.rs(8), marginTop: r.rs(14) },
      stat: {
        flex: 1, alignItems: 'center', paddingVertical: r.rs(9),
        borderRadius: r.rs(12), backgroundColor: 'rgba(255,255,255,0.15)',
      },
      statValue: { fontSize: r.rf(16), fontWeight: '800', color: theme.white },
      statLabel: { fontSize: r.rf(11), color: 'rgba(255,255,255,0.82)', marginTop: r.rs(2) },
      section: { marginBottom: r.rs(26) },
      sectionHead: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: r.rs(10), gap: r.rs(8),
      },
      sectionTitle: { flexShrink: 1, fontSize: r.rf(18), fontWeight: '800', color: theme.text },
      seeAll: {
        minHeight: touch, justifyContent: 'center', paddingHorizontal: r.rs(6),
      },
      seeAllText: { fontSize: r.rf(13), fontWeight: '800', color: theme.primaryDark },
      chipScroll: { marginBottom: r.rs(6) },
      grid: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(12) },
      state: { alignItems: 'center', paddingVertical: r.rs(40) },
      stateText: {
        marginTop: r.rs(10), fontSize: r.rf(14), color: theme.textMuted, textAlign: 'center',
      },
      retry: { marginTop: r.rs(14) },
    };
  });

  const columns = responsive.isTablet ? 2 : 1;
  const gutter = responsive.rs(12);
  const cardWidth = (responsive.contentWidth - gutter * (columns - 1)) / columns;

  const handleToggleFavourite = (saved, item) => {
    setListings((prev) => prev.map((entry) => (
      entry.id === item?.id ? { ...entry, isFavourite: saved } : entry
    )));
  };

  return (
    <Screen
      header={false}
      onRefresh={() => load({ silent: true })}
      refreshing={refreshing}
      contentStyle={{ paddingTop: 0 }}
    >
      <LinearGradient
        colors={['#0d5133', '#146c43', '#2f8a5b']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.hero}
      >
        <View style={styles.heroTop}>
          <View style={styles.brand}>
            <MaterialCommunityIcons name="home-map-marker" size={responsive.rf(26)} color="#ffffff" />
            <Text numberOfLines={1} style={styles.brandName}>{APP_NAME}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Notifications"
            onPress={() => navigation.navigate('Notifications')}
            style={styles.bell}
          >
            <MaterialCommunityIcons name="bell-outline" size={responsive.rf(21)} color="#ffffff" />
          </TouchableOpacity>
        </View>

        <Text style={styles.heroTitle}>Find a place to call home.</Text>
        <Text style={styles.heroSubtitle}>
          Browse verified rooms and apartments around Nairobi and Kiambu — no broker fees.
        </Text>

        <View style={styles.searchRow}>
          <MaterialCommunityIcons
            name="magnify"
            size={responsive.rf(20)}
            color="#567266"
            style={{ marginLeft: responsive.rs(6) }}
          />
          <TextInput
            accessibilityLabel="Search homes"
            placeholder="Search by area or keyword"
            placeholderTextColor="#8aa094"
            returnKeyType="search"
            value={searchText}
            onChangeText={setSearchText}
            onSubmitEditing={submitSearch}
            style={styles.searchInput}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Search"
            onPress={submitSearch}
            style={styles.searchButton}
          >
            <MaterialCommunityIcons name="arrow-right" size={responsive.rf(22)} color="#146c43" />
          </TouchableOpacity>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{AREAS.length}+</Text>
            <Text style={styles.statLabel}>Areas</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{ROOM_TYPES.length}</Text>
            <Text style={styles.statLabel}>Room types</Text>
          </View>
          <View style={styles.stat}>
            <Text style={styles.statValue}>{loading ? '—' : listings.length}</Text>
            <Text style={styles.statLabel}>Featured</Text>
          </View>
        </View>
      </LinearGradient>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Popular areas</Text>
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipScroll}
        >
          {AREAS.slice(0, 8).map((area) => (
            <Chip key={area} label={area} onPress={() => goToBrowse({ area })} />
          ))}
        </ScrollView>
      </View>

      <View style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Featured homes</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="See all listings"
            onPress={() => goToBrowse()}
            style={styles.seeAll}
          >
            <Text style={styles.seeAllText}>See all →</Text>
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.state}>
            <ActivityIndicator size="large" color="#146c43" />
            <Text style={styles.stateText}>Finding great homes…</Text>
          </View>
        ) : error ? (
          <View style={styles.state}>
            <Text style={styles.stateText}>{error.message || 'Could not load featured homes.'}</Text>
            <Button variant="outline" size="sm" style={styles.retry} onPress={() => load()}>
              Try again
            </Button>
          </View>
        ) : listings.length === 0 ? (
          <View style={styles.state}>
            <Text style={styles.stateText}>No featured homes right now. Check back soon.</Text>
            <Button variant="ghost" size="sm" style={styles.retry} onPress={() => goToBrowse()}>
              Browse all homes
            </Button>
          </View>
        ) : (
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
        )}
      </View>
    </Screen>
  );
}
