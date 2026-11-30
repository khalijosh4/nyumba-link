import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Screen from '../../components/ui/Screen';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';

export default function VerifyEmailScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { showToast } = useToast();
  const r = useResponsive();
  const tokenParam = typeof route?.params?.token === 'string' ? route.params.token.trim() : '';
  const [token, setToken] = useState(tokenParam);
  const [status, setStatus] = useState(tokenParam ? 'verifying' : 'idle');
  const [message, setMessage] = useState('');
  const [inputError, setInputError] = useState(null);
  const started = useRef(false);

  const styles = useStyles((theme, s) => ({
    form: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center' },
    field: { marginBottom: s.rs(16) },
    state: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center', alignItems: 'center' },
    iconBox: {
      width: s.rs(72), height: s.rs(72), borderRadius: s.rs(36), marginBottom: s.rs(16),
      alignItems: 'center', justifyContent: 'center', backgroundColor: theme.primarySoft,
    },
    errorIconBox: { backgroundColor: theme.dangerSoft },
    stateTitle: { fontSize: s.rf(19), fontWeight: '800', color: theme.text, textAlign: 'center' },
    stateMessage: {
      fontSize: s.rf(14), lineHeight: s.rf(21), color: theme.textMuted,
      textAlign: 'center', marginTop: s.rs(8), marginBottom: s.rs(20), maxWidth: '100%',
    },
    stateActions: { width: '100%', gap: s.rs(10) },
    linkRow: { alignItems: 'center', marginTop: s.rs(16) },
    link: { fontSize: s.rf(13), fontWeight: '700', color: theme.primary },
    spinnerLabel: { marginTop: s.rs(14), fontSize: s.rf(14), color: theme.textMuted },
  }));

  const verify = useCallback(async (value) => {
    const cleanToken = String(value || '').trim();
    if (!cleanToken) {
      setInputError('Enter the verification token from your email.');
      return;
    }
    setInputError(null);
    setStatus('verifying');
    try {
      const response = await authApi.verifyEmail(cleanToken);
      setMessage(response?.data?.message || 'Your email address has been verified. You can now sign in.');
      setStatus('success');
      showToast('Email verified successfully.', 'success');
    } catch (error) {
      setMessage(error?.message || 'We could not verify this email address.');
      setStatus('error');
      showToast(error?.message || 'Email verification failed. Please try again.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (tokenParam && !started.current) {
      started.current = true;
      setToken(tokenParam);
      verify(tokenParam);
    }
  }, [tokenParam, verify]);

  const backToAuth = () => navigation.navigate('Auth');

  if (status === 'verifying') {
    return (
      <Screen title="Verify email" center>
        <View accessibilityRole="progressbar" style={styles.state}>
          <ActivityIndicator size="large" color="#146c43" />
          <Text style={styles.spinnerLabel}>Verifying your email…</Text>
        </View>
      </Screen>
    );
  }

  if (status === 'success') {
    return (
      <Screen title="Verify email" center>
        <View style={styles.state}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="check-circle-outline" size={r.rf(36)} color="#3b7a58" />
          </View>
          <Text style={styles.stateTitle}>Email verified</Text>
          <Text style={styles.stateMessage}>{message}</Text>
          <Button fullWidth onPress={backToAuth}>Back to sign in</Button>
        </View>
      </Screen>
    );
  }

  if (status === 'error') {
    return (
      <Screen title="Verify email" center>
        <View style={styles.state}>
          <View style={[styles.iconBox, styles.errorIconBox]}>
            <MaterialCommunityIcons name="alert-circle-outline" size={r.rf(36)} color="#a13b3b" />
          </View>
          <Text style={styles.stateTitle}>Verification failed</Text>
          <Text style={styles.stateMessage}>{message}</Text>
          <View style={styles.stateActions}>
            <Button fullWidth onPress={() => verify(token)}>Try again</Button>
            <Button fullWidth variant="outline" onPress={() => { setStatus('idle'); setInputError(null); }}>
              Use a different token
            </Button>
          </View>
          <View style={styles.linkRow}>
            <TouchableOpacity accessibilityRole="link" onPress={backToAuth} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text style={styles.link}>Back to sign in</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Screen>
    );
  }

  return (
    <Screen title="Verify email" subtitle="Confirm your email address to finish setting up your account.">
      <View style={styles.form}>
        <Input
          style={styles.field}
          label="Verification token"
          placeholder="Paste the token from your email"
          icon="key-outline"
          value={token}
          error={inputError}
          onChangeText={(value) => {
            setToken(value);
            if (inputError) setInputError(null);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="go"
          onSubmitEditing={() => verify(token)}
        />
        <Button fullWidth size="lg" onPress={() => verify(token)} icon="check-circle-outline">
          Verify email
        </Button>
        <View style={styles.linkRow}>
          <TouchableOpacity accessibilityRole="link" onPress={backToAuth} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Text style={styles.link}>Back to sign in</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Screen>
  );
}
