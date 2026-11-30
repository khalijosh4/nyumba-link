import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect, useRoute } from '@react-navigation/native';
import { paymentsApi } from '../../services/api';
import { PAYMENT_TYPES } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Card from '../../components/ui/Card';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { EmptyState, ErrorState } from '../../components/ui/StateViews';
import { useResponsive, useStyles } from '../../theme/responsive';
import { formatDate, formatPrice, statusTone } from '../../utils/format';
import { isValidPhone, normalizePhone } from '../../utils/validation';

const POLL_INTERVAL = 5000;
const MAX_POLLS = 24;
const FAILED_STATUSES = ['failed', 'cancelled', 'timeout'];

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';
const typeLabel = (value) => String(value || 'payment').replace(/_/g, ' ');

export default function PaymentsScreen() {
  const { user, isTenant, isAdmin, refreshUser } = useAuth();
  const { showToast } = useToast();
  const responsive = useResponsive();
  const route = useRoute();

  const requestedType = route.params?.paymentType || route.params?.type;
  const listingId = route.params?.listingId || route.params?.listing_id || route.params?.listing?.id || null;

  const availableTypes = isAdmin
    ? PAYMENT_TYPES
    : isTenant
      ? PAYMENT_TYPES.filter((item) => item.value === 'tenant_access')
      : PAYMENT_TYPES.filter((item) => ['listing_fee', 'listing_renewal'].includes(item.value));
  const initialType = availableTypes.some((item) => item.value === requestedType)
    ? requestedType
    : (availableTypes[0]?.value || 'tenant_access');

  const [type, setType] = useState(initialType);
  const [phone, setPhone] = useState(user?.phone || '');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [historyError, setHistoryError] = useState(null);
  const [formError, setFormError] = useState('');
  const [phase, setPhase] = useState('form');
  const [paymentId, setPaymentId] = useState(null);
  const [receipt, setReceipt] = useState('');
  const [notice, setNotice] = useState('');
  const pollRef = useRef(null);
  const pollCountRef = useRef(0);

  const styles = useStyles((theme, r) => {
    const historyColumns = r.isTablet ? Math.min(r.columns, 2) : 1;
    return {
      wrap: {},
      sectionTitle: {
        fontSize: r.rf(13),
        fontWeight: '800',
        color: theme.textMuted,
        textTransform: 'uppercase',
        marginTop: r.rs(6),
        marginBottom: r.rs(9),
      },
      payCard: { width: '100%', maxWidth: r.rs(520), alignSelf: 'center' },
      amountBox: {
        backgroundColor: theme.primary,
        borderRadius: 14,
        padding: r.rs(16),
        alignItems: 'center',
        marginBottom: r.rs(14),
      },
      amountLabel: { fontSize: r.rf(12), color: 'rgba(255,255,255,0.82)' },
      amount: { fontSize: r.rf(26), fontWeight: '800', color: theme.white, marginTop: r.rs(2) },
      description: { fontSize: r.rf(12), color: theme.textMuted, textAlign: 'center', marginTop: r.rs(8), lineHeight: r.rf(18) },
      field: { marginTop: r.rs(14) },
      message: { fontSize: r.rf(13), color: theme.danger, marginTop: r.rs(12), lineHeight: r.rf(18) },
      payButton: { marginTop: r.rs(14) },
      hint: { fontSize: r.rf(12), color: theme.textFaint, textAlign: 'center', marginTop: r.rs(10) },
      progress: { alignItems: 'center', paddingVertical: r.rs(24) },
      progressTitle: { fontSize: r.rf(17), fontWeight: '800', color: theme.text, marginTop: r.rs(12), textAlign: 'center' },
      progressText: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(6), textAlign: 'center', lineHeight: r.rf(19) },
      receiptBox: { backgroundColor: theme.primarySoft, borderRadius: 12, padding: r.rs(12), marginTop: r.rs(12), width: '100%' },
      receiptLabel: { fontSize: r.rf(11), fontWeight: '800', color: theme.primaryDark },
      receiptValue: { fontSize: r.rf(14), fontWeight: '800', color: theme.primaryDark, marginTop: r.rs(3) },
      progressActions: { flexDirection: 'row', gap: r.rs(8), marginTop: r.rs(16), width: '100%' },
      progressButton: { flex: 1 },
      grid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -r.rs(6) },
      cell: { width: `${100 / historyColumns}%`, paddingHorizontal: r.rs(6), marginBottom: r.rs(10) },
      paymentTop: { flexDirection: 'row', alignItems: 'flex-start', gap: r.rs(8) },
      paymentTitle: { flex: 1, fontSize: r.rf(14), fontWeight: '800', color: theme.text, textTransform: 'capitalize' },
      paymentAmount: { fontSize: r.rf(15), fontWeight: '800', color: theme.primaryDark, flexShrink: 0 },
      paymentMeta: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(4) },
      paymentMetaRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: r.rs(8), marginTop: r.rs(10) },
      paymentDate: { fontSize: r.rf(11), color: theme.textFaint },
      receiptRow: { flexDirection: 'row', alignItems: 'center', marginTop: r.rs(9), gap: r.rs(6) },
      receiptText: { flex: 1, fontSize: r.rf(12), color: theme.textMuted },
      stateCard: { paddingVertical: r.rs(4) },
    };
  }, [isTenant, isAdmin]);

  useEffect(() => {
    if (user?.phone && !phone) setPhone(user.phone);
  }, [user?.phone]);

  useEffect(() => {
    if (requestedType && availableTypes.some((item) => item.value === requestedType)) {
      setType(requestedType);
    }
  }, [requestedType, isTenant, isAdmin]);

  const loadHistory = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setHistoryError(null);
    try {
      const response = await paymentsApi.getMine();
      const data = payloadOf(response);
      setPayments(Array.isArray(data?.payments) ? data.payments : []);
    } catch (requestError) {
      setHistoryError(requestError);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => {
    loadHistory();
  }, [loadHistory]));

  const stopPolling = useCallback(() => {
    if (pollRef.current) clearInterval(pollRef.current);
    pollRef.current = null;
  }, []);

  useEffect(() => () => stopPolling(), [stopPolling]);

  const onPaymentComplete = useCallback(async (statusData) => {
    stopPolling();
    setReceipt(statusData?.mpesa_receipt_number || '');
    setNotice('Payment confirmed.');
    setPhase('success');
    showToast('Payment confirmed!', 'success');
    try {
      await refreshUser();
    } catch {
      // The payment completed; a profile refresh failure is not a payment failure.
    }
    await loadHistory({ refresh: true });
  }, [stopPolling, refreshUser, loadHistory, showToast]);

  const startPolling = useCallback((id) => {
    stopPolling();
    pollCountRef.current = 0;
    setNotice('Check your phone…');
    setPhase('polling');
    setFormError('');

    pollRef.current = setInterval(async () => {
      pollCountRef.current += 1;
      if (pollCountRef.current > MAX_POLLS) {
        stopPolling();
        setNotice('');
        setFormError('Payment timed out. Please try again.');
        setPhase('failed');
        showToast('Payment timed out. Please try again.', 'error');
        return;
      }
      try {
        const response = await paymentsApi.getStatus(id);
        const data = payloadOf(response);
        const status = String(data?.status || '').toLowerCase();
        if (status === 'completed') {
          await onPaymentComplete(data);
        } else if (FAILED_STATUSES.includes(status)) {
          stopPolling();
          setNotice('');
          setFormError('Payment was not completed.');
          setPhase('failed');
          showToast('Payment was not completed.', 'error');
        }
      } catch {
        // A missed status check is transient; keep polling until the limit.
      }
    }, POLL_INTERVAL);
  }, [stopPolling, onPaymentComplete, showToast]);

  const initiatePayment = async () => {
    if (!isValidPhone(phone)) {
      setFormError('Enter a valid Kenyan phone number, e.g. 0712345678.');
      return;
    }
    setFormError('');
    setNotice('Sending STK push…');
    setPhase('processing');
    try {
      const response = await paymentsApi.initiate({
        type,
        phone: normalizePhone(phone),
        ...(listingId ? { listing_id: listingId } : {}),
      });
      const data = payloadOf(response);
      const id = data?.paymentId || data?.id;
      if (!id) throw new Error('Payment could not be started. Please try again.');
      setPaymentId(id);
      startPolling(id);
    } catch (requestError) {
      const message = errorMessage(requestError);
      setNotice('');
      setFormError(message);
      setPhase('form');
      showToast(message, 'error');
    }
  };

  const resetForm = () => {
    stopPolling();
    setPaymentId(null);
    setReceipt('');
    setNotice('');
    setFormError('');
    setPhase('form');
  };

  const selectedType = PAYMENT_TYPES.find((item) => item.value === type) || PAYMENT_TYPES[0];

  const renderProgress = () => (
    <View style={styles.progress}>
      {phase === 'processing' ? (
        <ActivityIndicator size="large" color="#146c43" />
      ) : (
        <MaterialCommunityIcons name="cellphone-message" size={responsive.rs(52)} color="#146c43" />
      )}
      <Text style={styles.progressTitle}>
        {phase === 'processing'
          ? 'Sending STK push…'
          : phase === 'polling'
            ? 'Check your phone…'
            : phase === 'success'
              ? 'Payment confirmed!'
              : 'Payment not completed'}
      </Text>
      <Text style={styles.progressText}>
        {phase === 'polling'
          ? `Enter your M-Pesa PIN to pay ${formatPrice(selectedType?.amount)}. We are checking the status.`
          : phase === 'success'
            ? `${formatPrice(selectedType?.amount)} received successfully.`
            : notice || 'Please try again.'}
      </Text>
      {phase === 'failed' && formError ? <Text style={styles.message}>{formError}</Text> : null}
      {receipt ? (
        <View style={styles.receiptBox}>
          <Text style={styles.receiptLabel}>M-Pesa receipt</Text>
          <Text style={styles.receiptValue}>{receipt}</Text>
        </View>
      ) : null}
      {paymentId && phase !== 'success' ? (
        <Text style={styles.hint}>Payment reference: {String(paymentId)}</Text>
      ) : null}
      <View style={styles.progressActions}>
        {phase === 'polling' ? (
          <Button variant="outline" style={styles.progressButton} accessibilityLabel="Cancel payment check" onPress={resetForm}>
            Stop checking
          </Button>
        ) : null}
        {phase === 'failed' || phase === 'success' ? (
          <Button variant="primary" style={styles.progressButton} accessibilityLabel="Start another payment" onPress={resetForm}>
            {phase === 'failed' ? 'Try again' : 'Pay again'}
          </Button>
        ) : null}
      </View>
    </View>
  );

  return (
    <Screen
      title="Payments"
      subtitle="M-Pesa payments and history"
      loading={loading}
      refreshing={refreshing}
      onRefresh={() => loadHistory({ refresh: true })}
    >
      <View style={styles.wrap}>
        <Text style={styles.sectionTitle}>Pay with M-Pesa</Text>
        <Card style={styles.payCard}>
          {phase === 'form' ? (
            <View>
              <SegmentedControl
                options={availableTypes.map((item) => ({ value: item.value, label: item.label }))}
                value={type}
                onChange={(value) => {
                  setType(value);
                  setFormError('');
                }}
                scrollable={availableTypes.length > 2}
              />
              <View style={styles.amountBox}>
                <Text style={styles.amountLabel}>Amount</Text>
                <Text style={styles.amount}>{formatPrice(selectedType?.amount)}</Text>
              </View>
              <Text style={styles.description}>{selectedType?.description}</Text>
              <Input
                label="M-Pesa phone number"
                icon="phone-outline"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                placeholder="0712345678"
                error={formError}
                helper="An STK push will be sent to this number."
                style={styles.field}
              />
              <Button
                fullWidth
                style={styles.payButton}
                icon="cellphone"
                accessibilityLabel={`Pay ${formatPrice(selectedType?.amount)} via M-Pesa`}
                onPress={initiatePayment}
              >
                Pay {formatPrice(selectedType?.amount)} via M-Pesa
              </Button>
              <Text style={styles.hint}>Check your phone and enter your M-Pesa PIN to confirm.</Text>
            </View>
          ) : renderProgress()}
        </Card>

        <Text style={styles.sectionTitle}>Payment history</Text>
        {historyError ? (
          <Card style={styles.stateCard}>
            <ErrorState message={errorMessage(historyError)} onRetry={() => loadHistory()} />
          </Card>
        ) : payments.length === 0 ? (
          <Card style={styles.stateCard}>
            <EmptyState
              icon="receipt-outline"
              title="No payments yet"
              message="Your M-Pesa payments will appear here once you make one."
            />
          </Card>
        ) : (
          <View style={styles.grid}>
            {payments.map((payment) => (
              <View key={String(payment.id)} style={styles.cell}>
                <Card>
                  <View style={styles.paymentTop}>
                    <Text numberOfLines={2} style={styles.paymentTitle}>{typeLabel(payment.type)}</Text>
                    <Text style={styles.paymentAmount}>{formatPrice(payment.amount)}</Text>
                  </View>
                  {payment.listing_title ? (
                    <Text numberOfLines={1} style={styles.paymentMeta}>{payment.listing_title}</Text>
                  ) : null}
                  <View style={styles.paymentMetaRow}>
                    <Badge label={payment.status || 'pending'} tone={statusTone(payment.status)} />
                    <Text style={styles.paymentDate}>{formatDate(payment.created_at)}</Text>
                  </View>
                  <View style={styles.receiptRow}>
                    <MaterialCommunityIcons name="receipt-outline" size={15} color="#567266" />
                    <Text numberOfLines={1} style={styles.receiptText}>
                      {payment.mpesa_receipt_number
                        ? `Receipt ${payment.mpesa_receipt_number}`
                        : 'Receipt pending'}
                    </Text>
                  </View>
                </Card>
              </View>
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

export { PaymentsScreen };
