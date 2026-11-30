import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { adminApi } from '../../services/api';
import { useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, normalizeListings, statusTone } from '../../utils/format';
import ListingImage from '../../components/listings/ListingImage';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Card from '../../components/ui/Card';
import ModalSheet from '../../components/ui/ModalSheet';
import Screen from '../../components/ui/Screen';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { ErrorState } from '../../components/ui/StateViews';

const TABS = [
  { value: 'pending', label: 'Pending' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'users', label: 'Users' },
];

const STATUS_BY_TAB = { pending: 'pending', active: 'active', suspended: 'suspended' };

function roleTone(role) {
  if (role === 'admin') return 'info';
  if (role === 'landlord' || role === 'caretaker') return 'success';
  return 'neutral';
}

function fullName(user = {}) {
  return `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Unnamed user';
}

export default function AdminScreen() {
  const { isAdmin } = useAuth();
  const { showToast } = useToast();
  const mounted = useRef(true);
  const [tab, setTab] = useState('pending');
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirm, setConfirm] = useState(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const { data } = await adminApi.getStats();
      if (mounted.current) setStats(data || {});
    } catch (requestError) {
      if (mounted.current) showToast(requestError?.message || 'Could not load admin stats.', 'error');
    }
  }, [showToast]);

  const loadTab = useCallback(async (refresh = false) => {
    if (!isAdmin || !mounted.current) return;
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      if (tab === 'users') {
        const { data } = await adminApi.getUsers();
        if (mounted.current) setUsers(data?.users || []);
      } else {
        const { data } = await adminApi.getListings({ status: STATUS_BY_TAB[tab], page: 1, limit: 50 });
        if (mounted.current) setListings(normalizeListings(data));
      }
    } catch (requestError) {
      if (mounted.current) {
        setError(requestError);
        showToast(requestError?.message || 'Could not load this section.', 'error');
      }
    } finally {
      if (mounted.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [isAdmin, tab, showToast]);

  useFocusEffect(
    useCallback(() => {
      if (isAdmin) loadStats();
      return undefined;
    }, [isAdmin, loadStats]),
  );

  useEffect(() => {
    if (isAdmin) loadTab(false);
  }, [isAdmin, loadTab]);

  const refreshAll = () => {
    loadStats();
    loadTab(true);
  };

  const approveListing = async (listing) => {
    setBusyId(listing.id);
    try {
      const { data } = await adminApi.approve(listing.id);
      if (mounted.current) showToast(data?.message || 'Listing approved.', 'success');
      await Promise.all([loadTab(false), loadStats()]);
    } catch (requestError) {
      if (mounted.current) showToast(requestError?.message || 'Could not approve the listing.', 'error');
    } finally {
      if (mounted.current) setBusyId(null);
    }
  };

  const runConfirmed = async () => {
    if (!confirm?.item?.id || !mounted.current) return;
    setBusyId(confirm.item.id);
    try {
      if (confirm.kind === 'suspend') {
        const { data } = await adminApi.suspend(confirm.item.id);
        if (mounted.current) showToast(data?.message || 'Listing suspended.', 'success');
      } else {
        const { data } = await adminApi.toggleUser(confirm.item.id);
        const active = data?.user?.is_active;
        if (mounted.current) showToast(active ? 'User access restored.' : 'User access disabled.', 'success');
      }
      if (mounted.current) setConfirm(null);
      await Promise.all([loadTab(false), loadStats()]);
    } catch (requestError) {
      if (mounted.current) showToast(requestError?.message || 'Could not complete that action.', 'error');
    } finally {
      if (mounted.current) setBusyId(null);
    }
  };

  const styles = useStyles((theme, r) => {
    const gap = r.rs(10);
    const statColumns = r.isPhone ? 2 : 3;
    const listColumns = r.isPhone ? 1 : 2;
    return {
      section: { marginBottom: r.rs(14) },
      statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap },
      statCard: { width: Math.floor((r.contentWidth - gap * (statColumns - 1)) / statColumns), marginBottom: gap },
      statLabel: { fontSize: r.rf(11), color: theme.textMuted, fontWeight: '800', textTransform: 'uppercase' },
      statValue: { fontSize: r.rf(r.isTablet ? 22 : 19), color: theme.primaryDark, fontWeight: '800', marginTop: r.rs(6) },
      tabs: { marginBottom: r.rs(14) },
      listGrid: { flexDirection: 'row', flexWrap: 'wrap', gap },
      listCard: { width: Math.floor((r.contentWidth - gap * (listColumns - 1)) / listColumns), marginBottom: gap },
      image: { borderRadius: 0, height: r.rs(104) },
      listBody: { padding: r.rs(14) },
      topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8) },
      title: { flex: 1, fontSize: r.rf(15), fontWeight: '800', color: theme.text },
      meta: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(6) },
      badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(10) },
      actions: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(8), marginTop: r.rs(12) },
      modalText: { fontSize: r.rf(14), color: theme.textMuted, lineHeight: r.rf(21) },
      modalFooter: { flexDirection: 'row', justifyContent: 'flex-end', gap: r.rs(8) },
    };
  });

  if (!isAdmin) {
    return (
      <Screen title="Admin console">
        <ErrorState title="Not authorized" message="Admin access is required to open the console." />
      </Screen>
    );
  }

  const statItems = [
    { key: 'users', label: 'Users', value: String(stats?.users ?? 0), icon: 'account-group-outline' },
    { key: 'activeListings', label: 'Active listings', value: String(stats?.activeListings ?? 0), icon: 'home-outline' },
    { key: 'bookings', label: 'Bookings', value: String(stats?.bookings ?? 0), icon: 'calendar-check-outline' },
    { key: 'revenue', label: 'Revenue', value: formatPrice(stats?.revenue ?? 0), icon: 'cash' },
    { key: 'pendingListings', label: 'Pending listings', value: String(stats?.pendingListings ?? 0), icon: 'clock-outline' },
  ];

  const isUsersTab = tab === 'users';
  const empty = !loading && !error && (isUsersTab ? users.length === 0 : listings.length === 0);

  return (
    <Screen
      title="Admin console"
      subtitle="Review listings and manage access"
      actions={(
        <Button size="sm" variant="ghost" icon="refresh" onPress={refreshAll}>
          Refresh
        </Button>
      )}
      loading={loading}
      error={error}
      onRetry={() => loadTab(false)}
      empty={empty}
      emptyTitle={isUsersTab ? 'No users yet' : `No ${tab} listings`}
      emptyMessage={isUsersTab ? 'Users will appear here once they register.' : 'Nothing needs your attention in this tab.'}
      refreshing={refreshing}
      onRefresh={refreshAll}
    >
      {stats ? (
        <View style={[styles.statsGrid, styles.section]}>
          {statItems.map((item) => (
            <Card key={item.key} style={styles.statCard}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.statLabel}>{item.label}</Text>
              </View>
              <Text style={styles.statValue} numberOfLines={1}>{item.value}</Text>
            </Card>
          ))}
        </View>
      ) : null}

      <SegmentedControl
        options={TABS}
        value={tab}
        onChange={setTab}
        style={styles.tabs}
      />

      {isUsersTab ? (
        <View style={styles.listGrid}>
          {users.map((user) => (
            <Card key={user.id} style={styles.listCard}>
              <View style={styles.topRow}>
                <Text numberOfLines={2} style={styles.title}>{fullName(user)}</Text>
                <Badge label={user.role || 'user'} tone={roleTone(user.role)} />
              </View>
              <Text numberOfLines={1} style={styles.meta}>{user.email || 'No email'}</Text>
              <Text style={styles.meta}>{user.phone || 'No phone number'}</Text>
              <View style={styles.badgeRow}>
                <Badge label={user.is_verified ? 'Verified' : 'Unverified'} tone={user.is_verified ? 'success' : 'warning'} />
                <Badge label={user.is_active === false ? 'Disabled' : 'Active'} tone={user.is_active === false ? 'danger' : 'success'} />
                <Badge label={`Joined ${formatDate(user.created_at)}`} tone="neutral" />
              </View>
              <Button
                size="sm"
                variant="outline"
                icon="shield-account-outline"
                disabled={busyId === user.id}
                loading={busyId === user.id}
                onPress={() => setConfirm({
                  kind: 'toggle',
                  item: user,
                  title: user.is_active === false ? 'Restore access?' : 'Disable access?',
                  message: `${fullName(user)} will ${user.is_active === false ? 'be able to sign in again' : 'no longer be able to sign in'}.`,
                  confirmLabel: user.is_active === false ? 'Restore access' : 'Disable access',
                })}
              >
                Toggle access
              </Button>
            </Card>
          ))}
        </View>
      ) : (
        <View style={styles.listGrid}>
          {listings.map((listing) => (
            <Card key={listing.id} padded={false} style={styles.listCard}>
              <ListingImage listing={listing} height={104} style={styles.image} />
              <View style={styles.listBody}>
                <View style={styles.topRow}>
                  <Text numberOfLines={2} style={styles.title}>{listing.title}</Text>
                  <Badge label={listing.status || 'pending'} tone={statusTone(listing.status)} />
                </View>
                <Text style={styles.meta}>
                  {formatPrice(listing.monthly_rent)} · {listing.area}
                </Text>
                <Text style={styles.meta}>
                  {fullName({ first_name: listing.first_name, last_name: listing.last_name })}
                </Text>
                <Text numberOfLines={1} style={styles.meta}>{listing.email || 'No email'}</Text>
                <Text style={styles.meta}>{listing.phone || 'No phone number'}</Text>
                <View style={styles.actions}>
                  {tab === 'pending' ? (
                    <Button
                      size="sm"
                      icon="check"
                      disabled={busyId === listing.id}
                      loading={busyId === listing.id}
                      onPress={() => approveListing(listing)}
                    >
                      Approve
                    </Button>
                  ) : null}
                  {tab !== 'suspended' ? (
                    <Button
                      size="sm"
                      variant="danger"
                      icon="pause-circle-outline"
                      disabled={busyId === listing.id}
                      onPress={() => setConfirm({
                        kind: 'suspend',
                        item: listing,
                        title: 'Suspend this listing?',
                        message: `“${listing.title}” will be hidden from tenants until it is approved again.`,
                        confirmLabel: 'Suspend',
                      })}
                    >
                      Suspend
                    </Button>
                  ) : null}
                </View>
              </View>
            </Card>
          ))}
        </View>
      )}

      <ModalSheet
        visible={Boolean(confirm)}
        title={confirm?.title}
        subtitle={confirm?.kind === 'suspend' ? confirm?.item?.title : fullName(confirm?.item)}
        onClose={() => setConfirm(null)}
        footer={(
          <View style={styles.modalFooter}>
            <Button size="sm" variant="ghost" onPress={() => setConfirm(null)} disabled={busyId === confirm?.item?.id}>
              Cancel
            </Button>
            <Button
              size="sm"
              variant="danger"
              loading={busyId === confirm?.item?.id}
              onPress={runConfirmed}
            >
              {confirm?.confirmLabel || 'Confirm'}
            </Button>
          </View>
        )}
      >
        <Text style={styles.modalText}>{confirm?.message}</Text>
      </ModalSheet>
    </Screen>
  );
}
