import React, { useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Screen from '../../components/ui/Screen';
import SegmentedControl from '../../components/ui/SegmentedControl';
import { APP_NAME, DEMO_ACCOUNTS } from '../../config';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useResponsive, useStyles } from '../../theme/responsive';
import { COLORS } from '../../theme/tokens';
import { isValidEmail, normalizePhone, validateRegister } from '../../utils/validation';

const MODE_OPTIONS = [
  { value: 'login', label: 'Sign in' },
  { value: 'register', label: 'Create account' },
];

const ROLE_OPTIONS = [
  { value: 'tenant', label: 'Tenant' },
  { value: 'landlord', label: 'Landlord' },
  { value: 'caretaker', label: 'Caretaker' },
];

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  password: '',
  role: 'tenant',
};

export default function AuthScreen() {
  const navigation = useNavigation();
  const { login, register } = useAuth();
  const { showToast } = useToast();
  const r = useResponsive();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [showDemo, setShowDemo] = useState(false);
  const inputs = useRef({});

  const styles = useStyles((theme, s) => ({
    form: { width: '100%', maxWidth: s.contentWidth, alignSelf: 'center' },
    hero: {
      borderRadius: s.rs(18),
      padding: s.rs(s.isCompact ? 18 : 24),
      marginBottom: s.rs(16),
    },
    brandRow: { flexDirection: 'row', alignItems: 'center', marginBottom: s.rs(14) },
    brandIcon: {
      width: s.rs(38), height: s.rs(38), borderRadius: s.rs(12), marginRight: s.rs(10),
      alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.18)',
    },
    brand: { color: theme.white, fontSize: s.rf(16), fontWeight: '800' },
    heroTitle: { color: theme.white, fontSize: s.rf(26), fontWeight: '800' },
    heroSubtitle: {
      color: 'rgba(255,255,255,0.86)', fontSize: s.rf(13), lineHeight: s.rf(19),
      marginTop: s.rs(6), maxWidth: '100%',
    },
    mode: { marginBottom: s.rs(16) },
    field: { marginBottom: s.rs(12) },
    row: { flexDirection: 'row', gap: s.rs(10), marginBottom: s.rs(12) },
    half: { flex: 1, minWidth: 0 },
    roleLabel: { fontSize: s.rf(13), fontWeight: '700', color: theme.text, marginBottom: s.rs(6) },
    roleControl: { marginBottom: s.rs(14) },
    forgotRow: { alignItems: 'flex-end', marginTop: -s.rs(2), marginBottom: s.rs(16) },
    forgot: { fontSize: s.rf(13), fontWeight: '700', color: theme.primary },
    submit: { marginTop: s.rs(2) },
    switchRow: {
      flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center',
      marginTop: s.rs(16),
    },
    switchText: { fontSize: s.rf(13), color: theme.textMuted },
    switchLink: { fontSize: s.rf(13), fontWeight: '800', color: theme.primary, marginLeft: s.rs(4) },
    demoWrap: { marginTop: s.rs(20), borderTopWidth: 1, borderTopColor: theme.border, paddingTop: s.rs(10) },
    demoToggle: { flexDirection: 'row', alignItems: 'center', paddingVertical: s.rs(4) },
    demoToggleText: { flex: 1, marginLeft: s.rs(8), fontSize: s.rf(12), color: theme.textMuted, fontWeight: '700' },
    demoRow: {
      flexDirection: 'row', alignItems: 'center', paddingVertical: s.rs(8),
      borderBottomWidth: 1, borderBottomColor: theme.border,
    },
    demoInfo: { flex: 1, minWidth: 0, marginRight: s.rs(8) },
    demoRole: { fontSize: s.rf(12), fontWeight: '800', color: theme.primaryDark },
    demoEmail: { fontSize: s.rf(12), color: theme.textMuted, marginTop: s.rs(2) },
  }));

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
  };

  const inputRef = (name) => (node) => { inputs.current[name] = node; };
  const focusInput = (name) => inputs.current[name]?.focus?.();

  const nextField = (name) => {
    if (mode === 'login') {
      if (name === 'email') focusInput('password');
      else handleSubmit();
      return;
    }
    const order = ['first_name', 'last_name', 'email', 'phone', 'password'];
    const index = order.indexOf(name);
    if (index >= 0 && index < order.length - 1) focusInput(order[index + 1]);
    else handleSubmit();
  };

  const changeMode = (next) => {
    setMode(next);
    setErrors({});
  };

  const validate = () => {
    const next = mode === 'register' ? validateRegister(form) : {};
    if (mode === 'login') {
      if (!isValidEmail(form.email)) next.email = 'Enter a valid email address.';
      if (!String(form.password || '')) next.password = 'Enter your password.';
    }
    return next;
  };

  const handleSubmit = async () => {
    if (busy) return;
    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setBusy(true);
    try {
      if (mode === 'login') {
        await login({ email: form.email.trim(), password: form.password });
        showToast('Welcome back!', 'success');
      } else {
        await register({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim(),
          phone: normalizePhone(form.phone),
          password: form.password,
          role: form.role,
        });
        showToast('Account created. Welcome to NyumbaLink!', 'success');
      }
    } catch (error) {
      showToast(
        error?.message || (mode === 'login' ? 'Unable to sign in. Please try again.' : 'Unable to create your account. Please try again.'),
        'error',
      );
    } finally {
      setBusy(false);
    }
  };

  const useDemoAccount = (account) => {
    setForm((current) => ({ ...current, email: account.email, password: account.password }));
    setErrors({});
    setMode('login');
  };

  const isRegister = mode === 'register';
  const nextKey = isRegister ? 'next' : 'go';

  return (
    <Screen header={false}>
      <View style={styles.form}>
        <LinearGradient
          colors={[COLORS.primaryDark, COLORS.primary, '#1d8556']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hero}
        >
          <View style={styles.brandRow}>
            <View style={styles.brandIcon}>
              <MaterialCommunityIcons name="home-variant-outline" size={r.rf(22)} color={COLORS.white} />
            </View>
            <Text style={styles.brand}>{APP_NAME}</Text>
          </View>
          <Text style={styles.heroTitle}>{isRegister ? 'Create account' : 'Welcome back'}</Text>
          <Text style={styles.heroSubtitle}>
            {isRegister
              ? 'Join NyumbaLink to find a home, list a property or manage your bookings.'
              : 'Sign in to continue your search and manage your bookings.'}
          </Text>
        </LinearGradient>

        <SegmentedControl style={styles.mode} options={MODE_OPTIONS} value={mode} onChange={changeMode} />

        {isRegister ? (
          <>
            <View style={styles.row}>
              <Input
                style={styles.half}
                label="First name"
                placeholder="Jane"
                icon="account-outline"
                value={form.first_name}
                error={errors.first_name}
                onChangeText={(value) => setField('first_name', value)}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="given-name"
                returnKeyType="next"
                ref={inputRef('first_name')}
                onSubmitEditing={() => nextField('first_name')}
              />
              <Input
                style={styles.half}
                label="Last name"
                placeholder="Kamau"
                value={form.last_name}
                error={errors.last_name}
                onChangeText={(value) => setField('last_name', value)}
                autoCapitalize="words"
                autoCorrect={false}
                autoComplete="family-name"
                returnKeyType="next"
                ref={inputRef('last_name')}
                onSubmitEditing={() => nextField('last_name')}
              />
            </View>
            <Input
              style={styles.field}
              label="Email"
              placeholder="you@example.com"
              icon="email-outline"
              value={form.email}
              error={errors.email}
              onChangeText={(value) => setField('email', value)}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              returnKeyType="next"
              ref={inputRef('email')}
              onSubmitEditing={() => nextField('email')}
            />
            <Input
              style={styles.field}
              label="Phone"
              placeholder="0712345678"
              icon="phone-outline"
              value={form.phone}
              error={errors.phone}
              helper="Kenyan number, e.g. 0712345678"
              onChangeText={(value) => setField('phone', value)}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="tel"
              keyboardType="phone-pad"
              returnKeyType="next"
              ref={inputRef('phone')}
              onSubmitEditing={() => nextField('phone')}
            />
          </>
        ) : (
          <Input
            style={styles.field}
            label="Email"
            placeholder="you@example.com"
            icon="email-outline"
            value={form.email}
            error={errors.email}
            onChangeText={(value) => setField('email', value)}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="email"
            keyboardType="email-address"
            returnKeyType="next"
            ref={inputRef('email')}
            onSubmitEditing={() => nextField('email')}
          />
        )}

        <Input
          style={styles.field}
          label="Password"
          placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
          icon="lock-outline"
          secure
          value={form.password}
          error={errors.password}
          onChangeText={(value) => setField('password', value)}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={isRegister ? 'new-password' : 'current-password'}
          returnKeyType={nextKey}
          ref={inputRef('password')}
          onSubmitEditing={() => nextField('password')}
        />

        {isRegister ? (
          <>
            <Text style={styles.roleLabel}>I am a</Text>
            <SegmentedControl
              style={styles.roleControl}
              options={ROLE_OPTIONS}
              value={form.role}
              onChange={(value) => setField('role', value)}
            />
          </>
        ) : (
          <View style={styles.forgotRow}>
            <TouchableOpacity
              accessibilityRole="link"
              accessibilityLabel="Forgot password?"
              onPress={() => navigation.navigate('ForgotPassword')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Text style={styles.forgot}>Forgot password?</Text>
            </TouchableOpacity>
          </View>
        )}

        <Button
          fullWidth
          size="lg"
          style={styles.submit}
          loading={busy}
          onPress={handleSubmit}
          icon={isRegister ? 'account-plus-outline' : 'login'}
        >
          {isRegister ? 'Create account' : 'Sign in'}
        </Button>

        <View style={styles.switchRow}>
          <Text style={styles.switchText}>{isRegister ? 'Already have an account?' : "New to NyumbaLink?"}</Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => changeMode(isRegister ? 'login' : 'register')}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.switchLink}>{isRegister ? 'Sign in' : 'Create account'}</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.demoWrap}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityState={{ expanded: showDemo }}
            onPress={() => setShowDemo((value) => !value)}
            style={styles.demoToggle}
          >
            <MaterialCommunityIcons name="test-tube-empty" size={r.rf(16)} color="#6f8a7c" />
            <Text style={styles.demoToggleText}>Demo accounts</Text>
            <MaterialCommunityIcons
              name={showDemo ? 'chevron-up' : 'chevron-down'}
              size={r.rf(18)}
              color="#6f8a7c"
            />
          </TouchableOpacity>
          {showDemo ? (
            <View>
              {DEMO_ACCOUNTS.map((account) => (
                <View key={account.email} style={styles.demoRow}>
                  <View style={styles.demoInfo}>
                    <Text style={styles.demoRole}>{account.role}</Text>
                    <Text numberOfLines={1} style={styles.demoEmail}>{account.email}</Text>
                  </View>
                  <Button size="sm" variant="secondary" onPress={() => useDemoAccount(account)}>Use</Button>
                </View>
              ))}
            </View>
          ) : null}
        </View>
      </View>
    </Screen>
  );
}
