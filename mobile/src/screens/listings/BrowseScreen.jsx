import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Input from '../../components/ui/Input';
import ModalSheet from '../../components/ui/ModalSheet';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { EmptyState, ErrorState } from '../../components/ui/StateViews';
import ListingCard from '../../components/listings/ListingCard';
import { AREAS, ROOM_TYPES } from '../../config';
import { listingsApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { normalizeListings, roomLabel } from '../../utils/format';

const DEFAULT_FILTERS = {
  search: '',
  area: '',
  room_type: '',
  min_rent: '',
  max_rent: '',
  sort: 'newest',
};

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price ↑' },
  { value: 'price_desc', label: 'Price ↓' },
  { value: 'popular', label: 'Popular' },
];

const cleanNumber = (value) => {
  const text = String(value ?? '').replace(/[^0-9]/g, '');
  return text ? String(Number(text)) : '';
};

export default function BrowseScreen({ navigation, route }) {
  const responsive = useResponsive();
  const params = route.params || {};
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    search: params.search || '',
    area: params.area || '',
  }));
  const [draft, setDraft] = useState(filters);
  const [searchText, setSearchText] = useState(params.search || '');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filterError, setFilterError] = useState('');
  const [results, setResults] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [refreshToken, setRefreshToken] = useState(0);
  const activeRef = useRef(true);

  useEffect(() => () => {
    activeRef.current = false;
  }, []);

  // Navigation into this tab (e.g. from Home search or area chips) updates the
  // filters even when Browse is already mounted.
  useEffect(() => {
    const nextSearch = params.search || '';
    const nextArea = params.area || '';
    setFilters((prev) => (
      prev.search === nextSearch && prev.area === nextArea
        ? prev
        : { ...prev, search: nextSearch, area: nextArea }
    ));
    setSearchText(nextSearch);
    setPage(1);
  }, [params.search, params.area]);

  // Debounced search input.
  useEffect(() => {
    if (searchText === filters.search) return undefined;
    const timer = setTimeout(() => {
      setFilters((prev) => ({ ...prev, search: searchText.trim() }));
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchText, filters.search]);

  const limit = responsive.isTablet ? 12 : 8;

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      if (page === 1) setLoading(true);
      else setLoadingMore(true);
      setError(null);
      const request = { page, limit, sort: filters.sort || 'newest' };
      if (filters.search) request.search = filters.search;
      if (filters.area) request.area = filters.area;
      if (filters.room_type) request.room_type = filters.room_type;
      if (filters.min_rent) request.min_rent = Number(filters.min_rent);
      if (filters.max_rent) request.max_rent = Number(filters.max_rent);

      try {
        const { data } = await listingsApi.getAll(request);
        if (cancelled || !activeRef.current) return;
        const items = normalizeListings(data);
        setResults((prev) => (page === 1 ? items : [...prev, ...items]));
        const pagination = data?.pagination || data?.meta || {};
        const pages = Number(pagination.pages ?? pagination.last_page ?? 0);
        setHasMore(
          typeof pagination.has_more === 'boolean'
            ? pagination.has_more
            : pages > 0 ? page < pages : items.length >= limit,
        );
      } catch (err) {
        if (!cancelled && activeRef.current) setError(err);
      } finally {
        if (!cancelled && activeRef.current) {
          setLoading(false);
          setLoadingMore(false);
          setRefreshing(false);
        }
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [filters, page, limit, refreshToken]);

  const styles = useStyles((theme, r) => {
    const touch = Math.max(r.touchTarget, 44);
    return {
      searchBar: { marginBottom: r.rs(10) },
      toolbar: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: r.rs(10), gap: r.rs(8),
      },
      resultCount: { fontSize: r.rf(13), color: theme.textMuted, flexShrink: 1 },
      filterButton: { minWidth: r.rs(110), minHeight: touch },
      activeRow: { marginBottom: r.rs(12) },
      activeLabel: { fontSize: r.rf(12), fontWeight: '700', color: theme.textMuted, marginBottom: r.rs(2) },
      clearAll: { minHeight: touch },
      grid: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(12) },
      center: { alignItems: 'center', paddingVertical: r.rs(24) },
      centerText: { marginTop: r.rs(10), fontSize: r.rf(14), color: theme.textMuted, textAlign: 'center' },
      inlineError: { marginTop: r.rs(16), alignItems: 'center' },
      loadMore: { marginTop: r.rs(18), alignSelf: 'center', minWidth: r.rs(200) },
      modalBody: { maxHeight: r.isTablet ? 480 : 520 },
      field: { marginBottom: r.rs(16) },
      fieldLabel: { fontSize: r.rf(13), fontWeight: '700', color: theme.text, marginBottom: r.rs(8) },
      areaField: {
        maxHeight: r.rs(116), borderWidth: 1, borderColor: theme.borderStrong,
        borderRadius: 12, padding: r.rs(10), backgroundColor: theme.surface,
      },
      chipWrap: { flexDirection: 'row', flexWrap: 'wrap' },
      rentRow: { flexDirection: 'row', gap: r.rs(10) },
      rentInput: { flex: 1 },
      filterError: { color: theme.danger, fontSize: r.rf(12), marginTop: r.rs(6) },
      modalFooter: { flexDirection: 'row', gap: r.rs(10) },
    };
  });

  const columns = responsive.columns;
  const gutter = responsive.rs(12);
  const cardWidth = (responsive.contentWidth - gutter * (columns - 1)) / columns;

  const openFilters = () => {
    setDraft({ ...filters });
    setFilterError('');
    setFiltersOpen(true);
  };

  const resetFilters = () => {
    setFilters({ ...DEFAULT_FILTERS });
    setDraft({ ...DEFAULT_FILTERS });
    setSearchText('');
    setFilterError('');
    setPage(1);
    setFiltersOpen(false);
  };

  const applyFilters = () => {
    const next = {
      ...draft,
      search: String(draft.search || '').trim(),
      min_rent: cleanNumber(draft.min_rent),
      max_rent: cleanNumber(draft.max_rent),
    };
    if (next.min_rent && next.max_rent && Number(next.min_rent) > Number(next.max_rent)) {
      setFilterError('Minimum rent cannot be greater than maximum rent.');
      return;
    }
    setFilters(next);
    setSearchText(next.search);
    setPage(1);
    setFilterError('');
    setFiltersOpen(false);
  };

  const clearFilter = (key) => {
    setFilters((prev) => ({ ...prev, [key]: '' }));
    if (key === 'search') setSearchText('');
    setPage(1);
  };

  const activeFilters = [
    filters.search ? { key: 'search', label: `Search: ${filters.search}` } : null,
    filters.area ? { key: 'area', label: `Area: ${filters.area}` } : null,
    filters.room_type ? { key: 'room_type', label: roomLabel(filters.room_type) } : null,
    filters.min_rent ? { key: 'min_rent', label: `From KSh ${Number(filters.min_rent).toLocaleString('en-KE')}` } : null,
    filters.max_rent ? { key: 'max_rent', label: `Up to KSh ${Number(filters.max_rent).toLocaleString('en-KE')}` } : null,
    filters.sort && filters.sort !== DEFAULT_FILTERS.sort
      ? { key: 'sort', label: `Sort: ${SORT_OPTIONS.find((option) => option.value === filters.sort)?.label || filters.sort}` }
      : null,
  ].filter(Boolean);

  const toggleListingFavourite = (saved, item) => {
    setResults((prev) => prev.map((entry) => (
      entry.id === item?.id ? { ...entry, isFavourite: saved } : entry
    )));
  };

  const onRefresh = () => {
    setRefreshing(true);
    setPage(1);
    setRefreshToken((value) => value + 1);
  };

  return (
    <Screen
      title="Browse homes"
      subtitle="Filter by area, room type and rent"
      actions={
        <Button
          variant="outline"
          size="sm"
          icon="tune"
          style={styles.filterButton}
          onPress={openFilters}
        >
          Filters
        </Button>
      }
      onRefresh={onRefresh}
      refreshing={refreshing}
    >
      <View style={styles.searchBar}>
        <Input
          icon="magnify"
          placeholder="Search homes or landmarks"
          returnKeyType="search"
          value={searchText}
          onChangeText={setSearchText}
        />
      </View>

      {activeFilters.length > 0 ? (
        <View style={styles.activeRow}>
          <Text style={styles.activeLabel}>Active filters</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {activeFilters.map((filter) => (
              <Chip
                key={filter.key}
                label={`${filter.label} ×`}
                selected
                onPress={() => clearFilter(filter.key)}
              />
            ))}
            <Chip label="Clear all" style={styles.clearAll} onPress={resetFilters} />
          </ScrollView>
        </View>
      ) : null}

      <View style={styles.toolbar}>
        <Text style={styles.resultCount}>
          {loading && results.length === 0
            ? 'Searching homes…'
            : `${results.length}${hasMore ? '+' : ''} home${results.length === 1 ? '' : 's'} found`}
        </Text>
      </View>

      {loading && results.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color="#146c43" />
          <Text style={styles.centerText}>Loading listings…</Text>
        </View>
      ) : error && results.length === 0 ? (
        <ErrorState message={error.message} onRetry={onRefresh} />
      ) : results.length === 0 ? (
        <EmptyState
          icon="home-search-outline"
          title="No homes match those filters"
          message="Try a different area, room type or rent range."
          actionLabel="Reset filters"
          onAction={resetFilters}
        />
      ) : (
        <View style={styles.grid}>
          {results.map((item) => (
            <ListingCard
              key={item.id}
              listing={item}
              style={{ flexBasis: cardWidth, width: cardWidth, maxWidth: cardWidth }}
              onPress={() => navigation.navigate('ListingDetails', { listing: item, id: item.id })}
              onToggleFavourite={toggleListingFavourite}
            />
          ))}
        </View>
      )}

      {error && results.length > 0 ? (
        <View style={styles.inlineError}>
          <Text style={styles.centerText}>{error.message}</Text>
          <Button variant="ghost" size="sm" onPress={onRefresh}>Try again</Button>
        </View>
      ) : null}

      {hasMore && !loading ? (
        <Button
          variant="secondary"
          style={styles.loadMore}
          loading={loadingMore}
          disabled={loadingMore}
          onPress={() => setPage((value) => value + 1)}
        >
          Load more listings
        </Button>
      ) : null}

      <ModalSheet
        visible={filtersOpen}
        title="Filter homes"
        subtitle="Narrow down listings to match your needs"
        onClose={() => setFiltersOpen(false)}
        contentStyle={styles.modalBody}
        footer={
          <View style={styles.modalFooter}>
            <Button variant="outline" style={{ flex: 1 }} onPress={resetFilters}>Reset</Button>
            <Button style={{ flex: 1 }} onPress={applyFilters}>Apply</Button>
          </View>
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          style={{ maxHeight: responsive.isTablet ? 440 : 480 }}
        >
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Area</Text>
            <ScrollView style={styles.areaField} showsVerticalScrollIndicator>
              <View style={styles.chipWrap}>
                <Chip label="Any area" selected={!draft.area} onPress={() => setDraft((prev) => ({ ...prev, area: '' }))} />
                {AREAS.map((area) => (
                  <Chip
                    key={area}
                    label={area}
                    selected={draft.area === area}
                    onPress={() => setDraft((prev) => ({ ...prev, area }))}
                  />
                ))}
              </View>
            </ScrollView>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Room type</Text>
            <View style={styles.chipWrap}>
              <Chip label="Any" selected={!draft.room_type} onPress={() => setDraft((prev) => ({ ...prev, room_type: '' }))} />
              {ROOM_TYPES.map((room) => (
                <Chip
                  key={room.value}
                  label={room.label}
                  selected={draft.room_type === room.value}
                  onPress={() => setDraft((prev) => ({ ...prev, room_type: room.value }))}
                />
              ))}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Monthly rent (KSh)</Text>
            <View style={styles.rentRow}>
              <Input
                style={styles.rentInput}
                icon="currency-usd"
                keyboardType="numeric"
                placeholder="Min"
                value={draft.min_rent}
                onChangeText={(value) => setDraft((prev) => ({ ...prev, min_rent: value }))}
              />
              <Input
                style={styles.rentInput}
                icon="currency-usd"
                keyboardType="numeric"
                placeholder="Max"
                value={draft.max_rent}
                onChangeText={(value) => setDraft((prev) => ({ ...prev, max_rent: value }))}
              />
            </View>
            {filterError ? <Text style={styles.filterError}>{filterError}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>Sort by</Text>
            <SegmentedControl
              options={SORT_OPTIONS}
              value={draft.sort}
              onChange={(value) => setDraft((prev) => ({ ...prev, sort: value }))}
            />
          </View>
        </ScrollView>
      </ModalSheet>
    </Screen>
  );
}
