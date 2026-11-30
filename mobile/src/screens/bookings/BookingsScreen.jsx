import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { bookingsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import ModalSheet from '../../components/ui/ModalSheet';
import { useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, formatTime, statusTone } from '../../utils/format';

const ACTIONS = [
  { value: 'confirmed', label: 'Confirm', icon: 'check', variant: 'primary', allowed: ['pending'] },
  { value: 'cancelled', label: 'Cancel', icon: 'close', variant: 'danger', allowed: ['pending', 'confirmed'] },
  { value: 'completed', label: 'Complete', icon: 'check-all', variant: 'secondary', allowed: ['confirmed'] },
  { value: 'no_show', label: 'No-show', icon: 'account-alert', variant: 'outline', allowed: ['confirmed'] },
];

const SUCCESS_MESSAGES = {
  confirmed: 'Viewing confirmed.',
  cancelled: 'Viewing cancelled.',
  completed: 'Viewing marked as complete.',
  no_show: 'Marked as a no-show.',
};

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';
const fullName = (first, last, fallback) =>
  `${first || ''} ${last || ''}`.trim() || fallback;

export default function BookingsScreen() {
  const navigation = useNavigation();
  const { isLandlord, isAdmin } = useAuth();
  const { showToast } = useToast();
  const canManage = isLandlord || isAdmin;

  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const styles = useStyles((theme, r) => ({
    wrap: {},
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -r.rs(6) },
    cell: { width: r.isTablet ? `${100 / r.columns}%` : '100%', paddingHorizontal: r.rs(6), marginBottom: r.rs(12) },
    body: { padding: r.rs(14) },
    footerPad: { paddingHorizontal: r.rs(14), paddingBottom: r.rs(14) },
    top: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8) },
    title: { flex: 1, fontSize: r.rf(16), fontWeight: '800', color: theme.text },
    price: { fontSize: r.rf(14), fontWeight: '800', color: theme.primaryDark, flexShrink: 0 },
    meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: r.rs(10), marginTop: r.rs(10) },
    metaItem: { flexDirection: 'row', alignItems: 'center', maxWidth: '100%' },
    metaText: { fontSize: r.rf(12), color: theme.textMuted, marginLeft: r.rs(4) },
    section: { marginTop: r.rs(12), paddingTop: r.rs(10), borderTopWidth: 1, borderTopColor: theme.border },
    label: { fontSize: r.rf(11), fontWeight: '800', color: theme.textFaint, textTransform: 'uppercase' },
    text: { fontSize: r.rf(13), color: theme.text, marginTop: r.rs(3), lineHeight: r.rf(18) },
    muted: { color: theme.textMuted },
    actions: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(12) },
    action: { flexGrow: 1, minWidth: r.rs(78) },
    modalField: { marginTop: r.rs(12) },
    modalNote: { fontSize: r.rf(14), color: theme.textMuted, lineHeight: r.rf(20) },
    footer: { flexDirection: 'row', gap: r.rs(8) },
    footerButton: { flex: 1 },
    refresh: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center' },
  }), []);

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await bookingsApi.getMine();
      const data = payloadOf(response);
      setBookings(Array.isArray(data?.bookings) ? data.bookings : []);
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

  const openAction = (booking, action) => {
    setNotes('');
    setSheet({
      booking,
      action: action.value,
      label: action.label,
      title: `${action.label} viewing`,
      withNotes: canManage,
    });
  };

  const closeSheet = () => {
    if (!submitting) setSheet(null);
  };

  const submitAction = async () => {
    if (!sheet) return;
    setSubmitting(true);
    try {
      const payload = { status: sheet.action };
      if (sheet.withNotes) payload.landlord_notes = notes.trim();
      await bookingsApi.updateStatus(sheet.booking.id, payload);
      setBookings((current) => current.map((booking) => (
        booking.id === sheet.booking.id
          ? {
            ...booking,
            status: sheet.action,
            ...(sheet.withNotes ? { landlord_notes: notes.trim() } : {}),
          }
          : booking
      )));
      showToast(SUCCESS_MESSAGES[sheet.action] || 'Viewing updated.', 'success');
      setSheet(null);
    } catch (requestError) {
      showToast(errorMessage(requestError), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const renderCard = (booking) => {
    const status = String(booking.status || 'pending');
    const tenantName = fullName(booking.tenant_first, booking.tenant_last, 'Tenant');
    const landlordName = fullName(booking.landlord_first, booking.landlord_last, 'Landlord');
    const personLabel = canManage ? 'Tenant' : 'Landlord';
    const personName = canManage ? tenantName : landlordName;

    return (
      <View key={String(booking.id)} style={styles.cell}>
        <Card>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`View ${booking.listing_title || 'listing'}`}
            activeOpacity={0.9}
            onPress={() => navigation?.navigate('ListingDetails', { id: booking.listing_id })}
          >
            <View style={styles.body}>
              <View style={styles.top}>
                <Text numberOfLines={2} style={styles.title}>{booking.listing_title || 'Viewing request'}</Text>
                <Text style={styles.price}>{formatPrice(booking.monthly_rent)}</Text>
              </View>
              <View style={styles.meta}>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="map-marker-outline" size={14} color="#567266" />
                  <Text numberOfLines={1} style={styles.metaText}>{booking.area || 'Nairobi'}</Text>
                </View>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="calendar-outline" size={14} color="#567266" />
                  <Text style={styles.metaText}>{formatDate(booking.viewing_date)}</Text>
                </View>
                <View style={styles.metaItem}>
                  <MaterialCommunityIcons name="clock-outline" size={14} color="#567266" />
                  <Text style={styles.metaText}>{formatTime(booking.viewing_time)}</Text>
                </View>
              </View>
              <View style={styles.section}>
                <Text style={styles.label}>{personLabel}</Text>
                <Text style={styles.text}>{personName}</Text>
              </View>
              {booking.message ? (
                <View style={styles.section}>
                  <Text style={styles.label}>Message</Text>
                  <Text numberOfLines={4} style={[styles.text, styles.muted]}>{booking.message}</Text>
                </View>
              ) : null}
              {booking.landlord_notes ? (
                <View style={styles.section}>
                  <Text style={styles.label}>Landlord notes</Text>
                  <Text numberOfLines={4} style={[styles.text, styles.muted]}>{booking.landlord_notes}</Text>
                </View>
              ) : null}
            </View>
          </TouchableOpacity>
          <View style={styles.footerPad}>
            <Badge label={status} tone={statusTone(status)} />
            <View style={styles.actions}>
              {(canManage ? ACTIONS : ACTIONS.filter((action) => action.value === 'cancelled')).map((action) => (
                <Button
                  key={action.value}
                  size="sm"
                  variant={action.variant}
                  icon={action.icon}
                  style={styles.action}
                  disabled={!action.allowed.includes(status)}
                  accessibilityLabel={`${action.label} viewing`}
                  onPress={() => openAction(booking, action)}
                >
                  {action.label}
                </Button>
              ))}
            </View>
          </View>
        </Card>
      </View>
    );
  };

  return (
    <>
      <Screen
        title="My viewings"
        subtitle={canManage ? 'Manage viewing requests' : 'Your viewing requests'}
        loading={loading}
        error={error}
        onRetry={() => load()}
        refreshing={refreshing}
        onRefresh={() => load({ refresh: true })}
        empty={!loading && !error && bookings.length === 0}
        emptyTitle="No viewings yet"
        emptyMessage="When you request or receive a viewing, it will appear here."
        emptyActionLabel="Browse homes"
        onEmptyAction={() => navigation?.navigate('Browse')}
        actions={(
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Refresh viewings"
            onPress={() => load({ refresh: true })}
            style={styles.refresh}
          >
            <MaterialCommunityIcons name="refresh" size={20} color="#146c43" />
          </TouchableOpacity>
        )}
      >
        <View style={styles.wrap}>
          <View style={styles.grid}>{bookings.map(renderCard)}</View>
        </View>
      </Screen>
      <ModalSheet
        visible={Boolean(sheet)}
        title={sheet?.title}
        subtitle={`${sheet?.booking?.listing_title || 'Viewing'} · ${sheet?.booking?.tenant_first || ''} ${sheet?.booking?.tenant_last || ''}`.trim()}
        onClose={closeSheet}
        footer={(
          <View style={styles.footer}>
            <Button variant="outline" style={styles.footerButton} onPress={closeSheet}>Keep viewing</Button>
            <Button
              variant={sheet?.action === 'cancelled' ? 'danger' : 'primary'}
              style={styles.footerButton}
              loading={submitting}
              accessibilityLabel={`Confirm ${sheet?.label || 'action'}`}
              onPress={submitAction}
            >
              {sheet?.label || 'Confirm'}
            </Button>
          </View>
        )}
      >
        {sheet?.withNotes ? (
          <Input
            label="Landlord notes (optional)"
            value={notes}
            onChangeText={setNotes}
            multiline
            placeholder="Add a note for this viewing"
            style={styles.modalField}
          />
        ) : (
          <Text style={styles.modalNote}>
            Cancel this viewing request? This cannot be undone.
          </Text>
        )}
      </ModalSheet>
    </>
  );
}

export { BookingsScreen };
