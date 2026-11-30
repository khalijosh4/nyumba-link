import React, { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { usersApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useStyles } from '../../theme/responsive';
import { isValidPhone, normalizePhone } from '../../utils/validation';

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  phone: '',
  bio: '',
  location: '',
};

const payloadOf = (response) => response?.data ?? response;
const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';

export default function ProfileEditScreen() {
  const navigation = useNavigation();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const styles = useStyles((theme, r) => ({
    wrap: {},
    field: { marginBottom: r.rs(14) },
    message: { fontSize: r.rf(13), color: theme.danger, marginBottom: r.rs(12), lineHeight: r.rf(18) },
    save: { marginTop: r.rs(4) },
    hint: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(10), lineHeight: r.rf(18) },
  }), []);

  const load = useCallback(async ({ refresh = false } = {}) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await usersApi.getProfile();
      const data = payloadOf(response);
      const profile = data?.user || data || {};
      setForm({
        first_name: profile.first_name || '',
        last_name: profile.last_name || '',
        phone: profile.phone || '',
        bio: profile.bio || '',
        location: profile.location || '',
      });
      setErrors({});
      setFormError('');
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

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (String(form.first_name || '').trim().length < 2) next.first_name = 'Enter your first name.';
    if (String(form.last_name || '').trim().length < 2) next.last_name = 'Enter your last name.';
    if (!isValidPhone(form.phone)) next.phone = 'Use a valid Kenyan phone number, e.g. 0712345678.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const save = async () => {
    if (!validate()) return;
    setSaving(true);
    setFormError('');
    try {
      await usersApi.updateProfile({
        first_name: String(form.first_name).trim(),
        last_name: String(form.last_name).trim(),
        phone: normalizePhone(form.phone),
        bio: String(form.bio || '').trim(),
        location: String(form.location || '').trim(),
      });
      try {
        await refreshUser();
      } catch {
        // The profile itself saved; a failed refresh must not hide that success.
      }
      showToast('Profile updated.', 'success');
      navigation?.goBack?.();
    } catch (requestError) {
      const message = errorMessage(requestError);
      setFormError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      title="Edit profile"
      subtitle="Keep your details up to date"
      loading={loading}
      error={error}
      onRetry={() => load()}
      refreshing={refreshing}
      onRefresh={() => load({ refresh: true })}
    >
      <View style={styles.wrap}>
        {formError ? <Text accessibilityRole="alert" style={styles.message}>{formError}</Text> : null}
        <Input
          label="First name"
          required
          value={form.first_name}
          onChangeText={(value) => setField('first_name', value)}
          error={errors.first_name}
          autoCapitalize="words"
          style={styles.field}
        />
        <Input
          label="Last name"
          required
          value={form.last_name}
          onChangeText={(value) => setField('last_name', value)}
          error={errors.last_name}
          autoCapitalize="words"
          style={styles.field}
        />
        <Input
          label="Phone number"
          required
          icon="phone-outline"
          keyboardType="phone-pad"
          value={form.phone}
          onChangeText={(value) => setField('phone', value)}
          error={errors.phone}
          helper="e.g. 0712345678"
          style={styles.field}
        />
        <Input
          label="Location"
          icon="map-marker-outline"
          value={form.location}
          onChangeText={(value) => setField('location', value)}
          placeholder="E.g. Roysambu"
          style={styles.field}
        />
        <Input
          label="Bio"
          icon="text"
          value={form.bio}
          onChangeText={(value) => setField('bio', value)}
          multiline
          placeholder="Tell landlords a little about yourself"
          style={styles.field}
        />
        <Button style={styles.save} fullWidth loading={saving} accessibilityLabel="Save profile" onPress={save}>
          Save changes
        </Button>
        <Text style={styles.hint}>Your phone number is stored in the 254… format used by M-Pesa.</Text>
      </View>
    </Screen>
  );
}

export { ProfileEditScreen };
