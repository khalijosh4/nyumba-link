import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Screen from '../../components/ui/Screen';
import { useToast } from '../../context/ToastContext';
import { authApi } from '../../services/api';
import { useResponsive, useStyles } from '../../theme/responsive';
import { isValidPassword } from '../../utils/validation';

export default function ResetPasswordScreen() {
  const navigation = useNavigation();
  const route = useRoute();
  const { showToast } = useToast();
  const r = useResponsive();
  const tokenParam = typeof route?.params?.token === 'string' ? route.params.token.trim() : '';
  const [token, setToken] = useState(tokenParam);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const styles = useStyles((theme, s) => ({
    form: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center' },
    field: { marginBottom: s.rs(14) },
    note: {
      flexDirection: 'row', alignItems: 'center', marginBottom: s.rs(16),
      padding: s.rs(10), borderRadius: s.rs(10), backgroundColor: theme.primarySoft,
    },
    noteText: { flex: 1, marginLeft: s.rs(8), fontSize: s.rf(12), color: theme.primaryDark },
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

  useEffect(() => {
    if (tokenParam) setToken(tokenParam);
  }, [tokenParam]);

  const setField = (name, value) => {
    if (name === 'token') setToken(value);
    if (name === 'password') setPassword(value);
    if (name === 'confirmPassword') setConfirmPassword(value);
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const handleSubmit = async () => {
    if (busy) return;
    const cleanToken = String(token || '').trim();
    const nextErrors = {};
    if (!cleanToken) nextErrors.token = 'Enter the reset token from your email.';
    if (!isValidPassword(password)) nextErrors.password = 'Password must be at least 8 characters.';
    if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      await authApi.resetPassword(cleanToken, password);
      setDone(true);
      showToast('Your password has been updated.', 'success');
    } catch (error) {
      showToast(error?.message || 'Unable to reset your password. Please try again.', 'error');
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <Screen title="Reset password" center>
        <View style={styles.state}>
          <View style={styles.iconBox}>
            <MaterialCommunityIcons name="check-circle-outline" size={r.rf(36)} color="#3b7a58" />
          </View>
          <Text style={styles.stateTitle}>Password updated</Text>
          <Text style={styles.stateMessage}>
            Your password has been changed. Sign in with your new password to continue.
          </Text>
          <Button fullWidth onPress={() => navigation.navigate('Auth')}>Sign in</Button>
        </View>
      </Screen>
    );
  }

  return (
    <Screen
      title="Reset password"
      subtitle="Choose a new password for your NyumbaLink account."
    >
      <View style={styles.form}>
        {tokenParam ? (
          <View style={styles.note}>
            <MaterialCommunityIcons name="link-variant" size={r.rf(17)} color="#0d5133" />
            <Text style={styles.noteText}>Reset token loaded from your link.</Text>
          </View>
        ) : (
          <Input
            style={styles.field}
            label="Reset token"
            placeholder="Paste the token from your email"
            icon="key-outline"
            value={token}
            error={errors.token}
            onChangeText={(value) => setField('token', value)}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="next"
            onSubmitEditing={() => setErrors((current) => ({ ...current, token: undefined }))}
          />
        )}
        <Input
          style={styles.field}
          label="New password"
          placeholder="At least 8 characters"
          icon="lock-outline"
          secure
          value={password}
          error={errors.password}
          onChangeText={(value) => setField('password', value)}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="next"
          onSubmitEditing={handleSubmit}
        />
        <Input
          style={styles.field}
          label="Confirm password"
          placeholder="Repeat your new password"
          icon="lock-check-outline"
          secure
          value={confirmPassword}
          error={errors.confirmPassword}
          onChangeText={(value) => setField('confirmPassword', value)}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="new-password"
          returnKeyType="go"
          onSubmitEditing={handleSubmit}
        />
        <Button fullWidth size="lg" loading={busy} onPress={handleSubmit} icon="check-circle-outline">
          Update password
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
