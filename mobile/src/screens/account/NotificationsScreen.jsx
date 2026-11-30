import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { usersApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Card from '../../components/ui/Card';
import { useResponsive, useStyles } from '../../theme/responsive';
import { timeAgo } from '../../utils/format';

const ICONS = {
  booking: 'calendar-check-outline',
  booking_request: 'calendar-check-outline',
  booking_confirmed: 'calendar-check-outline',
  booking_cancelled: 'calendar-remove-outline',
  payment: 'credit-card-outline',
  payment_success: 'credit-card-outline',
  listing: 'home-outline',
  listing_approved: 'home-outline',
  listing_suspended: 'home-alert-outline',
  alert: 'bell-ring-outline',
  search_alert: 'bell-ring-outline',
  message: 'message-text-outline',
};

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';
const sameId = (a, b) => String(a) === String(b);
const iconFor = (type) => ICONS[String(type || '').toLowerCase()] || 'bell-outline';

function notificationData(raw) {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) || {};
    } catch {
      return {};
    }
  }
  return raw;
}

export default function NotificationsScreen() {
  const navigation = useNavigation();
  const { showToast } = useToast();
  const responsive = useResponsive();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);

  const styles = useStyles((theme, r) => ({
    wrap: {},
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -r.rs(5) },
    cell: { width: r.isTablet ? `${100 / r.columns}%` : '100%', paddingHorizontal: r.rs(5), marginBottom: r.rs(10) },
    card: { padding: r.rs(12) },
    unread: { backgroundColor: theme.primarySoft, borderLeftColor: theme.primary, borderLeftWidth: 3 },
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(6) },
    body: { flex: 1, flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(10), minWidth: 0 },
    iconBox: {
      width: r.touchTarget - r.rs(4),
      height: r.touchTarget - r.rs(4),
      borderRadius: r.rs(11),
      backgroundColor: theme.surfaceMuted,
      alignItems: 'center',
      justifyContent: 'center',
      flexShrink: 0,
    },
    unreadIcon: { backgroundColor: theme.surface },
    bodyText: { flex: 1, minWidth: 0 },
    title: { fontSize: r.rf(14), fontWeight: '700', color: theme.text },
    unreadTitle: { fontWeight: '800' },
    message: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(4), lineHeight: r.rf(18) },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: r.rs(8), marginTop: r.rs(8) },
    type: { fontSize: r.rf(11), color: theme.primaryDark, textTransform: 'capitalize' },
    ago: { fontSize: r.rf(11), color: theme.textFaint },
    unreadDot: { width: r.rs(8), height: r.rs(8), borderRadius: r.rs(4), backgroundColor: theme.primary },
    delete: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center', margin: -r.rs(8), flexShrink: 0 },
    markAll: {
      minHeight: r.touchTarget,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: r.rs(8),
      gap: r.rs(5),
    },
    markAllLabel: { fontSize: r.rf(12), fontWeight: '800', color: theme.primaryDark },
    disabled: { opacity: 0.45 },
  }), []);

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await usersApi.getNotifications({ page: 1, limit: 30 });
      const data = payloadOf(response);
      const list = Array.isArray(data?.notifications) ? data.notifications : [];
      setNotifications(list);
      setUnreadCount(typeof data?.unread_count === 'number'
        ? data.unread_count
        : list.filter((item) => !item.is_read).length);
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

  const markAllRead = async () => {
    if (markingAll || unreadCount === 0) return;
    setMarkingAll(true);
    try {
      await usersApi.markAllNotificationsRead();
      setNotifications((current) => current.map((item) => ({ ...item, is_read: true })));
      setUnreadCount(0);
      showToast('All notifications marked as read.', 'success');
    } catch (requestError) {
      showToast(errorMessage(requestError), 'error');
    } finally {
      setMarkingAll(false);
    }
  };

  const openNotification = async (notification) => {
    if (busyId) return;
    setBusyId(notification.id);
    if (!notification.is_read) {
      try {
        await usersApi.markNotificationRead(notification.id);
        setNotifications((current) => current.map((item) => (
          sameId(item.id, notification.id) ? { ...item, is_read: true } : item
        )));
        setUnreadCount((current) => Math.max(0, current - 1));
      } catch (requestError) {
        showToast(errorMessage(requestError), 'error');
      }
    }
    setBusyId(null);
    const bookingId = notificationData(notification.data)?.booking_id;
    if (bookingId) navigation?.navigate('Bookings');
  };

  const removeNotification = async (notification) => {
    if (busyId) return;
    setBusyId(notification.id);
    try {
      await usersApi.deleteNotification(notification.id);
      setNotifications((current) => current.filter((item) => !sameId(item.id, notification.id)));
      if (!notification.is_read) setUnreadCount((current) => Math.max(0, current - 1));
      showToast('Notification deleted.', 'success');
    } catch (requestError) {
      showToast(errorMessage(requestError), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const renderNotification = (notification) => (
    <View key={String(notification.id)} style={styles.cell}>
      <Card style={[styles.card, !notification.is_read && styles.unread]}>
        <View style={styles.row}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Open notification: ${notification.title || 'Notification'}`}
            activeOpacity={0.88}
            disabled={busyId === notification.id}
            onPress={() => openNotification(notification)}
            style={styles.body}
          >
            <View style={[styles.iconBox, !notification.is_read && styles.unreadIcon]}>
              <MaterialCommunityIcons
                name={iconFor(notification.type)}
                size={20}
                color={notification.is_read ? '#567266' : '#146c43'}
              />
            </View>
            <View style={styles.bodyText}>
              <Text numberOfLines={2} style={[styles.title, !notification.is_read && styles.unreadTitle]}>
                {notification.title || 'Notification'}
              </Text>
              <Text numberOfLines={3} style={styles.message}>{notification.message}</Text>
              <View style={styles.meta}>
                {!notification.is_read ? <View style={styles.unreadDot} /> : null}
                {notification.type ? (
                  <Text numberOfLines={1} style={styles.type}>{String(notification.type).replace(/_/g, ' ')}</Text>
                ) : null}
                <Text style={styles.ago}>{timeAgo(notification.created_at)}</Text>
              </View>
            </View>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Delete notification: ${notification.title || 'Notification'}`}
            disabled={busyId === notification.id}
            onPress={() => removeNotification(notification)}
            style={styles.delete}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={18} color="#c23b3b" />
          </TouchableOpacity>
        </View>
      </Card>
    </View>
  );

  return (
    <Screen
      title="Notifications"
      subtitle={unreadCount > 0 ? `${unreadCount} unread` : 'You are all caught up'}
      loading={loading}
      error={error}
      onRetry={() => load()}
      refreshing={refreshing}
      onRefresh={() => load({ refresh: true })}
      empty={!loading && !error && notifications.length === 0}
      emptyTitle="No notifications"
      emptyMessage="Booking updates, payment confirmations and listing news will show up here."
      actions={(
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Mark all as read"
          disabled={markingAll || unreadCount === 0}
          onPress={markAllRead}
          style={[styles.markAll, (markingAll || unreadCount === 0) && styles.disabled]}
        >
          {responsive.isTablet ? <Text style={styles.markAllLabel}>Mark all read</Text> : null}
          <MaterialCommunityIcons name="check-all" size={20} color="#146c43" />
        </TouchableOpacity>
      )}
    >
      <View style={styles.wrap}>
        <View style={styles.grid}>{notifications.map(renderNotification)}</View>
      </View>
    </Screen>
  );
}

export { NotificationsScreen };
