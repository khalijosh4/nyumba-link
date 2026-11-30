import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Screen from '../../components/ui/Screen';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { isValidEmail } from '../../utils/validation';

const GENERIC_MESSAGE = 'If the account exists, a reset link has been sent.';

export default function ForgotPasswordScreen() {
  const navigation = useNavigation();
  const { showToast } = useToast();
  const r = useResponsive();
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const styles = useStyles((theme, s) => ({
    form: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center' },
    field: { marginBottom: s.rs(18) },
    linkRow: { alignItems: 'center', marginTop: s.rs(16) },
    link: { fontSize: s.rf(13), fontWeight: '700', color: theme.primary },
    state: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center', alignItems: 'center' },
    iconBox: {
      width: s.rs(72), height: s.rs(72), borderRadius: s.rs(36), marginBottom: s.rs(16),
      alignItems: 'center', justifyContent: 'center', backgroundColor: theme.primarySoft,
    },
    stateTitle: { fontSize: s.rf(19), fontWeight: '800', color: theme.text, textAlign: 'center' },
    stateMessage: {
      fontSize: s.rf(14), lineHeight: s.rf(21), color: theme.textMuted,
      textAlign: 'center', marginTop: s.rs(8), marginBottom: s.rs(20), maxWidth: '100%',
    },
  }));

  const submit = async () => {
    if (busy) return;
    const value = email.trim();
    if (!isValidEmail(value)) {
      setError('Enter a valid email address.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await authApi.forgotPassword(value);
      setSent(true);
    } catch (requestError) {
      showToast(requestError?.message || 'Unable to send the reset link. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Screen title="Reset password" center>
        <View style={styles.state}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="email-check-outline" size={r.rf(34)} color="#3b7a58" />
          </View>
          <Text style={styles.stateTitle}>Check your inbox</Text>
          <Text style={styles.stateMessage}>{GENERIC_MESSAGE}</Text>
          <Button fullWidth onPress={() => navigation.navigate('Auth')}>Back to sign in</Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title="Reset password"
      subtitle="Enter the email on your account and we'll send you a link to choose a new password."
    >
      <View style={styles.form}>
        <Input
          style={styles.field}
          label="Email"
          placeholder="you@example.com"
          icon="email-outline"
          value={email}
          error={error}
          onChangeText={(value) => {
            setEmail(value);
            if (error) setError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Button fullWidth size="lg" loading={busy} onPress={submit} icon="send-outline">
          Send reset link
        </Button>
        <View style={styles.linkRow}>
          <TouchableOpacity
            accessibilityRole="link"
            onPress={() => navigation.navigate('Auth')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.link}>Back to sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}
