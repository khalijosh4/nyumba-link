import React, { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { usersApi } from '../../services/api';
import { AREAS, ROOM_TYPES } from '../../config';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Chip from '../../components/ui/Chip';
import Input from '../../components/ui/Input';
import ModalSheet from '../../components/ui/ModalSheet';
import { EmptyState } from '../../components/ui/StateViews';
import { useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, roomLabel } from '../../utils/format';

const MAX_ALERTS = 5;
const EMPTY_DRAFT = { area: '', room_type: '', min_rent: '', max_rent: '' };

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';
const sameId = (a, b) => String(a) === String(b);

export default function SearchAlertsScreen() {
  const { showToast } = useToast();

  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [draft, setDraft] = useState(EMPTY_DRAFT);
  const [draftErrors, setDraftErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const styles = useStyles((theme, r) => ({
    wrap: {},
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -r.rs(6) },
    cell: { width: r.isTablet ? `${100 / r.columns}%` : '100%', paddingHorizontal: r.rs(6), marginBottom: r.rs(10) },
    cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8) },
    area: { flex: 1, fontSize: r.rf(16), fontWeight: '800', color: theme.text },
    delete: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center', margin: -r.rs(8) },
    badges: { flexDirection: 'row', flexWrap: 'wrap', gap: r.rs(6), marginTop: r.rs(9) },
    range: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(10) },
    created: { fontSize: r.rf(11), color: theme.textFaint, marginTop: r.rs(6) },
    stateCard: { paddingVertical: r.rs(4) },
    addButton: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center' },
    addButtonDisabled: { opacity: 0.5 },
    modalScroll: { maxHeight: r.isTablet ? r.rs(420) : r.rs(320) },
    modalContent: { paddingBottom: r.rs(4) },
    fieldLabel: { fontSize: r.rf(13), fontWeight: '800', color: theme.text, marginBottom: r.rs(7) },
    chips: { flexDirection: 'row', flexWrap: 'wrap' },
    fieldError: { fontSize: r.rf(12), color: theme.danger, marginTop: r.rs(4) },
    rentRow: { flexDirection: r.isCompact ? 'column' : 'row', gap: r.rs(10), marginTop: r.rs(12) },
    rentField: r.isCompact ? { width: '100%' } : { flex: 1, minWidth: 0 },
    footer: { flexDirection: 'row', gap: r.rs(8) },
    footerButton: { flex: 1 },
    helper: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(10), lineHeight: r.rf(18) },
  }), []);

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await usersApi.getAlerts();
      const data = payloadOf(response);
      setAlerts(Array.isArray(data?.alerts) ? data.alerts : []);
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

  const openModal = () => {
    if (alerts.length >= MAX_ALERTS) {
      showToast(`You can save up to ${MAX_ALERTS} search alerts.`, 'warning');
      return;
    }
    setDraft(EMPTY_DRAFT);
    setDraftErrors({});
    setModalVisible(true);
  };

  const closeModal = () => {
    if (!saving) setModalVisible(false);
  };

  const setDraftField = (name, value) => {
    setDraft((current) => ({ ...current, [name]: value }));
    setDraftErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const validateDraft = () => {
    const next = {};
    if (!draft.area) next.area = 'Choose an area.';
    if (!draft.room_type) next.room_type = 'Choose a room type.';
    const min = draft.min_rent === '' ? null : Number(draft.min_rent);
    const max = draft.max_rent === '' ? null : Number(draft.max_rent);
    if (min !== null && (!Number.isInteger(min) || min < 0)) next.min_rent = 'Enter a valid minimum rent.';
    if (max !== null && (!Number.isInteger(max) || max < 0)) next.max_rent = 'Enter a valid maximum rent.';
    if (min !== null && max !== null && min > max) next.max_rent = 'Maximum rent must be higher than minimum.';
    setDraftErrors(next);
    return Object.keys(next).length === 0;
  };

  const createAlert = async () => {
    if (!validateDraft()) return;
    if (alerts.length >= MAX_ALERTS) {
      showToast(`You can save up to ${MAX_ALERTS} search alerts.`, 'warning');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        area: draft.area,
        room_type: draft.room_type,
        min_rent: draft.min_rent === '' ? undefined : Number(draft.min_rent),
        max_rent: draft.max_rent === '' ? undefined : Number(draft.max_rent),
      };
      const response = await usersApi.createAlert(payload);
      const data = payloadOf(response);
      const created = data?.alert || data || null;
      if (created?.id !== undefined) {
        setAlerts((current) => [created, ...current]);
      } else {
        await load({ refresh: true });
      }
      showToast('Search alert created.', 'success');
      setModalVisible(false);
    } catch (requestError) {
      const message = errorMessage(requestError);
      setDraftErrors((current) => ({ ...current, api: message }));
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const removeAlert = async (alert) => {
    setBusyId(alert.id);
    try {
      await usersApi.deleteAlert(alert.id);
      setAlerts((current) => current.filter((item) => !sameId(item.id, alert.id)));
      showToast('Search alert deleted.', 'success');
    } catch (requestError) {
      showToast(errorMessage(requestError), 'error');
    } finally {
      setBusyId(null);
    }
  };

  const renderAlert = (alert) => (
    <View key={String(alert.id)} style={styles.cell}>
      <Card>
        <View style={styles.cardTop}>
          <Text numberOfLines={2} style={styles.area}>{alert.area || 'Any area'}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={`Delete alert for ${alert.area || 'any area'}`}
            disabled={busyId === alert.id}
            onPress={() => removeAlert(alert)}
            style={styles.delete}
            hitSlop={8}
          >
            <MaterialCommunityIcons name="trash-can-outline" size={20} color="#c23b3b" />
          </TouchableOpacity>
        </View>
        <View style={styles.badges}>
          <Badge label={roomLabel(alert.room_type)} tone="info" />
          {alert.is_active === false ? <Badge label="Paused" tone="neutral" /> : null}
        </View>
        <Text style={styles.range}>
          {alert.min_rent || alert.max_rent
            ? `${alert.min_rent ? formatPrice(alert.min_rent) : 'Any'} – ${alert.max_rent ? formatPrice(alert.max_rent) : 'Any'}`
            : 'Any monthly rent'}
        </Text>
        {alert.created_at ? <Text style={styles.created}>Created {formatDate(alert.created_at)}</Text> : null}
      </Card>
    </View>
  );

  return (
    <>
      <Screen
        title="Search alerts"
        subtitle={`${alerts.length} of ${MAX_ALERTS} alerts saved`}
        loading={loading}
        error={error}
        onRetry={() => load()}
        refreshing={refreshing}
        onRefresh={() => load({ refresh: true })}
        actions={(
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Create alert"
            onPress={openModal}
            style={[styles.addButton, alerts.length >= MAX_ALERTS && styles.addButtonDisabled]}
          >
            <MaterialCommunityIcons name="plus" size={22} color="#146c43" />
          </TouchableOpacity>
        )}
      >
        <View style={styles.wrap}>
          {!loading && !error && alerts.length === 0 ? (
            <Card style={styles.stateCard}>
              <EmptyState
                icon="bell-ring-outline"
                title="No search alerts"
                message="Save an area and room type and we will let you know when a matching home is posted."
                actionLabel="Create alert"
                onAction={openModal}
              />
            </Card>
          ) : (
            <View style={styles.grid}>{alerts.map(renderAlert)}</View>
          )}
        </View>
      </Screen>
      <ModalSheet
        visible={modalVisible}
        title="New search alert"
        subtitle={`${alerts.length}/${MAX_ALERTS} alerts used`}
        onClose={closeModal}
        footer={(
          <View style={styles.footer}>
            <Button variant="outline" style={styles.footerButton} onPress={closeModal}>Cancel</Button>
            <Button style={styles.footerButton} loading={saving} accessibilityLabel="Save search alert" onPress={createAlert}>
              Save alert
            </Button>
          </View>
        )}
      >
        <ScrollView
          style={styles.modalScroll}
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {draftErrors.api ? <Text style={styles.fieldError}>{draftErrors.api}</Text> : null}
          <Text style={styles.fieldLabel}>Area</Text>
          <View style={styles.chips}>
            {AREAS.map((area) => (
              <Chip
                key={area}
                label={area}
                selected={draft.area === area}
                onPress={() => setDraftField('area', area)}
              />
            ))}
          </View>
          {draftErrors.area ? <Text style={styles.fieldError}>{draftErrors.area}</Text> : null}

          <Text style={styles.fieldLabel}>Room type</Text>
          <View style={styles.chips}>
            {ROOM_TYPES.map((room) => (
              <Chip
                key={room.value}
                label={room.label}
                selected={draft.room_type === room.value}
                onPress={() => setDraftField('room_type', room.value)}
              />
            ))}
          </View>
          {draftErrors.room_type ? <Text style={styles.fieldError}>{draftErrors.room_type}</Text> : null}

          <View style={styles.rentRow}>
            <Input
              label="Minimum rent"
              keyboardType="numeric"
              value={draft.min_rent}
              onChangeText={(value) => setDraftField('min_rent', value.replace(/[^0-9]/g, ''))}
              placeholder="Optional"
              error={draftErrors.min_rent}
              style={styles.rentField}
            />
            <Input
              label="Maximum rent"
              keyboardType="numeric"
              value={draft.max_rent}
              onChangeText={(value) => setDraftField('max_rent', value.replace(/[^0-9]/g, ''))}
              placeholder="Optional"
              error={draftErrors.max_rent}
              style={styles.rentField}
            />
          </View>
          <Text style={styles.helper}>Leave rent blank to match any monthly price.</Text>
        </ScrollView>
      </ModalSheet>
    </>
  );
}

export { SearchAlertsScreen };
