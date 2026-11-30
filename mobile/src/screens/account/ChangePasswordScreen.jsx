import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { usersApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import Screen from '../../components/ui/Screen';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useStyles } from '../../theme/responsive';

const EMPTY_FORM = {
  current_password: '',
  new_password: '',
  confirm: '',
};

const errorMessage = (error) =>
  (typeof error === 'string' ? error : error?.message) || 'Something went wrong. Please try again.';

export default function ChangePasswordScreen() {
  const navigation = useNavigation();
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const styles = useStyles((theme, r) => ({
    wrap: {},
    field: { marginBottom: r.rs(14) },
    message: { fontSize: r.rf(13), color: theme.danger, marginBottom: r.rs(12), lineHeight: r.rf(18) },
    hint: { fontSize: r.rf(12), color: theme.textMuted, marginTop: r.rs(12), lineHeight: r.rf(18) },
    save: { marginTop: r.rs(4) },
  }), []);

  const setField = (name, value) => {
    setForm((current) => ({ ...current, [name]: value }));
    setErrors((current) => (current[name] ? { ...current, [name]: undefined } : current));
    setFormError('');
  };

  const validate = () => {
    const next = {};
    if (!form.current_password) next.current_password = 'Enter your current password.';
    if (String(form.new_password || '').length < 8) next.new_password = 'Password must be at least 8 characters.';
    if (form.confirm !== form.new_password) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setSaving(true);
    setFormError('');
    try {
      await usersApi.changePassword({
        current_password: form.current_password,
        new_password: form.new_password,
      });
      setForm(EMPTY_FORM);
      setErrors({});
      showToast('Password changed.', 'success');
      navigation?.goBack?.();
    } catch (error) {
      const message = errorMessage(error);
      setFormError(message);
      showToast(message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen title="Change password" subtitle="Keep your account secure">
      <View style={styles.wrap}>
        {formError ? <Text accessibilityRole="alert" style={styles.message}>{formError}</Text> : null}
        <Input
          label="Current password"
          required
          secure
          icon="lock-outline"
          value={form.current_password}
          onChangeText={(value) => setField('current_password', value)}
          error={errors.current_password}
          autoComplete="current-password"
          style={styles.field}
        />
        <Input
          label="New password"
          required
          secure
          icon="lock-plus-outline"
          value={form.new_password}
          onChangeText={(value) => setField('new_password', value)}
          error={errors.new_password}
          helper="At least 8 characters"
          autoComplete="new-password"
          style={styles.field}
        />
        <Input
          label="Confirm new password"
          required
          secure
          icon="lock-check-outline"
          value={form.confirm}
          onChangeText={(value) => setField('confirm', value)}
          error={errors.confirm}
          autoComplete="new-password"
          style={styles.field}
        />
        <Button style={styles.save} fullWidth loading={saving} accessibilityLabel="Update password" onPress={submit}>
          Update password
        </Button>
        <Text style={styles.hint}>Use a mix of letters and numbers, and avoid sharing your password.</Text>
      </View>
    </Screen>
  );
}

export { ChangePasswordScreen };
