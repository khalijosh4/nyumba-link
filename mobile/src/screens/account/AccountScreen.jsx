import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import ModalSheet from '../../components/ui/ModalSheet';
import { useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, initials } from '../../utils/format';

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';
const displayName = (user) =>
  `${user?.first_name || ''} ${user?.last_name || ''}`.trim() || user?.email || 'NyumbaLink user';

export default function AccountScreen() {
  const navigation = useNavigation();
  const {
    user,
    logout,
    isTenant,
    isLandlord,
    isAdmin,
    canManageListings,
  } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [logoutVisible, setLogoutVisible] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const styles = useStyles((theme, r) => {
    const statColumns = r.isCompact ? 2 : r.columns;
    return {
      wrap: {},
      profileCard: { marginBottom: r.rs(16) },
      profileTop: { flexDirection: 'row', alignItems: 'center', gap: r.rs(12) },
      avatar: {
        width: r.rs(64),
        height: r.rs(64),
        borderRadius: r.rs(32),
        backgroundColor: theme.primary,
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      },
      avatarText: { fontSize: r.rf(22), fontWeight: '800', color: theme.white },
      profileInfo: { flex: 1, minWidth: 0 },
      name: { fontSize: r.rf(18), fontWeight: '800', color: theme.text },
      email: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(3) },
      badges: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(8) },
      sectionTitle: {
        fontSize: r.rf(13),
        fontWeight: '800',
        color: theme.textMuted,
        textTransform: 'uppercase',
        marginTop: r.rs(18),
        marginBottom: r.rs(8),
      },
      statsGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -r.rs(5) },
      statCell: { width: `${100 / statColumns}%`, paddingHorizontal: r.rs(5), marginBottom: r.rs(10) },
      statCard: { padding: r.rs(12) },
      statValue: { fontSize: r.rf(19), fontWeight: '800', color: theme.primaryDark },
      statLabel: { fontSize: r.rf(11), color: theme.textMuted, marginTop: r.rs(3) },
      accessCard: { marginTop: r.rs(4) },
      accessTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: r.rs(8) },
      accessTitle: { flex: 1, fontSize: r.rf(15), fontWeight: '800', color: theme.text },
      accessText: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(5), lineHeight: r.rf(18) },
      accessButton: { marginTop: r.rs(12) },
      menu: { marginBottom: r.rs(8) },
      row: {
        flexDirection: 'row',
        alignItems: 'center',
        minHeight: r.touchTarget + r.rs(14),
        paddingHorizontal: r.rs(12),
        paddingVertical: r.rs(8),
        borderBottomWidth: 1,
        borderBottomColor: theme.border,
        backgroundColor: theme.surface,
      },
      firstRow: { borderTopLeftRadius: 18, borderTopRightRadius: 18 },
      lastRow: { borderBottomWidth: 0, borderBottomLeftRadius: 18, borderBottomRightRadius: 18 },
      rowIcon: {
        width: r.touchTarget - r.rs(6),
        height: r.touchTarget - r.rs(6),
        borderRadius: r.rs(11),
        backgroundColor: theme.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: r.rs(12),
      },
      dangerIcon: { backgroundColor: theme.dangerSoft },
      rowLabel: { flex: 1, fontSize: r.rf(14), fontWeight: '700', color: theme.text },
      dangerLabel: { color: theme.danger },
      footer: { flexDirection: 'row', gap: r.rs(8) },
      footerButton: { flex: 1 },
      modalText: { fontSize: r.rf(14), color: theme.textMuted, lineHeight: r.rf(20) },
      refresh: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center' },
    };
  }, [isTenant, canManageListings, isAdmin]);

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const [profileResponse, statsResponse] = await Promise.all([
        usersApi.getProfile(),
        usersApi.getDashboardStats(),
      ]);
      const profileData = payloadOf(profileResponse);
      setProfile(profileData?.user || profileData || null);
      setStats(payloadOf(statsResponse) || {});
    } catch (requestError) {
      setError(requestError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    load();
  }, [load]));

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutVisible(false);
    } catch (requestError) {
      showToast(errorMessage(requestError), 'error');
    } finally {
      setLoggingOut(false);
    }
  };

  const current = profile || user || {};
  const role = current.role || user?.role || 'tenant';
  const roleTone = isAdmin ? 'warning' : isLandlord ? 'success' : 'info';
  // /users/dashboard-stats returns a flat object shaped by the current role.
  const tenantStats = stats || {};
  const landlordStats = stats || {};
  const shownStats = isTenant
    ? [
      { label: 'Viewings', value: tenantStats.total_bookings ?? 0 },
      { label: 'Saved homes', value: tenantStats.saved_listings ?? 0 },
      { label: 'Unread', value: tenantStats.unread_notifications ?? 0 },
      { label: 'Access', value: tenantStats.access_paid ? 'Active' : 'Inactive' },
    ]
    : [
      { label: 'Active listings', value: landlordStats.active_listings ?? 0 },
      { label: 'Viewings', value: landlordStats.total_bookings ?? 0 },
      { label: 'Views', value: landlordStats.total_views ?? 0 },
      { label: 'Paid', value: formatPrice(landlordStats.total_paid ?? 0) },
    ];
  const accessPaid = Boolean(current.access_paid ?? tenantStats.access_paid);
  const accessExpires = current.access_expires_at || tenantStats.access_expires_at;

  const menu = [
    { label: 'Edit profile', icon: 'account-edit-outline', screen: 'ProfileEdit' },
    { label: 'Change password', icon: 'lock-reset', screen: 'ChangePassword' },
    { label: 'Payment history', icon: 'credit-card-outline', screen: 'Payments' },
    { label: 'Search alerts', icon: 'bell-ring-outline', screen: 'SearchAlerts' },
    { label: 'Notifications', icon: 'bell-outline', screen: 'Notifications' },
    { label: 'My listings', icon: 'home-outline', screen: 'MyListings', show: canManageListings },
    { label: 'Post a listing', icon: 'plus-circle-outline', screen: 'PostListing', show: canManageListings },
    { label: 'Admin console', icon: 'shield-account-outline', screen: 'Admin', show: isAdmin },
    { label: 'Sign out', icon: 'logout', onPress: () => setLogoutVisible(true), danger: true },
  ].filter((item) => item.show !== false);

  return (
    <>
      <Screen
        title="Account"
        subtitle="Your profile and settings"
        loading={loading}
        error={error}
        onRetry={() => load()}
        refreshing={refreshing}
        onRefresh={() => load({ refresh: true })}
        actions={(
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Refresh account"
            onPress={() => load({ refresh: true })}
            style={styles.refresh}
          >
            <MaterialCommunityIcons name="refresh" size={20} color="#146c43" />
          </TouchableOpacity>
        )}
      >
        <View style={styles.wrap}>
          <Card style={styles.profileCard}>
            <View style={styles.profileTop}>
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{initials(current.first_name, current.last_name)}</Text>
              </View>
              <View style={styles.profileInfo}>
                <Text numberOfLines={2} style={styles.name}>{displayName(current)}</Text>
                <Text numberOfLines={1} style={styles.email}>{current.email || 'No email on file'}</Text>
                <View style={styles.badges}>
                  <Badge label={role} tone={roleTone} />
                  <Badge
                    label={current.is_verified ? 'Verified' : 'Not verified'}
                    tone={current.is_verified ? 'success' : 'neutral'}
                  />
                </View>
              </View>
            </View>
          </Card>

          <Text style={styles.sectionTitle}>{isTenant ? 'Your activity' : 'Your listings'}</Text>
          <View style={styles.statsGrid}>
            {shownStats.map((stat) => (
              <View key={stat.label} style={styles.statCell}>
                <Card style={styles.statCard}>
                  <Text numberOfLines={1} style={styles.statValue}>{String(stat.value)}</Text>
                  <Text numberOfLines={1} style={styles.statLabel}>{stat.label}</Text>
                </Card>
              </View>
            ))}
          </View>

          {isTenant ? (
            <View>
              <Text style={styles.sectionTitle}>Full access</Text>
              <Card style={styles.accessCard}>
                <View style={styles.accessTop}>
                  <Text style={styles.accessTitle}>Landlord contacts &amp; full listings</Text>
                  <Badge label={accessPaid ? 'Active' : 'Not paid'} tone={accessPaid ? 'success' : 'warning'} />
                </View>
                <Text style={styles.accessText}>
                  {accessPaid
                    ? 'Landlord contact details are unlocked.'
                    : 'Pay once to view landlord contact details for 30 days.'}
                </Text>
                {accessExpires ? (
                  <Text style={styles.accessText}>Expires {formatDate(accessExpires)}.</Text>
                ) : null}
                <Button
                  style={styles.accessButton}
                  icon="cellphone"
                  accessibilityLabel="Get access"
                  onPress={() => navigation?.navigate('Payments')}
                >
                  Get access
                </Button>
              </Card>
            </View>
          ) : null}

          <Text style={styles.sectionTitle}>Settings</Text>
          <Card padded={false} style={styles.menu}>
            {menu.map((item, index) => (
              <TouchableOpacity
                key={item.label}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                activeOpacity={0.85}
                onPress={() => (item.screen ? navigation?.navigate(item.screen) : item.onPress?.())}
                style={[
                  styles.row,
                  index === 0 && styles.firstRow,
                  index === menu.length - 1 && styles.lastRow,
                ]}
              >
                <View style={[styles.rowIcon, item.danger && styles.dangerIcon]}>
                  <MaterialCommunityIcons
                    name={item.icon}
                    size={20}
                    color={item.danger ? '#c23b3b' : '#146c43'}
                  />
                </View>
                <Text style={[styles.rowLabel, item.danger && styles.dangerLabel]}>{item.label}</Text>
                <MaterialCommunityIcons name="chevron-right" size={19} color="#879d91" />
              </TouchableOpacity>
            ))}
          </Card>
        </View>
      </Screen>
      <ModalSheet
        visible={logoutVisible}
        title="Sign out?"
        subtitle="You will need to sign in again to continue."
        onClose={() => setLogoutVisible(false)}
        footer={(
          <View style={styles.footer}>
            <Button variant="outline" style={styles.footerButton} onPress={() => setLogoutVisible(false)}>Stay here</Button>
            <Button variant="danger" style={styles.footerButton} loading={loggingOut} onPress={confirmLogout}>Sign out</Button>
          </View>
        )}
      >
        <Text style={styles.modalText}>Are you sure you want to sign out of NyumbaLink?</Text>
      </ModalSheet>
    </>
  );
}

export { AccountScreen };
