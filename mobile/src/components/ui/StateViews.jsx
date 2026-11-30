import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Button from './Button';
import { useStyles } from '../../theme/responsive';

function StateShell({ icon, title, message, actionLabel, onAction, children, tone = 'muted' }) {
  const styles = useStyles((theme, r) => ({
    root: { alignItems: 'center', justifyContent: 'center', paddingVertical: r.rs(48), paddingHorizontal: r.rs(20) },
    iconBox: {
      width: r.rs(72),
      height: r.rs(72),
      borderRadius: r.rs(36),
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: tone === 'error' ? theme.dangerSoft : tone === 'success' ? theme.primarySoft : theme.surfaceMuted,
      marginBottom: r.rs(16),
    },
    title: { fontSize: r.rf(18), fontWeight: '800', color: theme.text, textAlign: 'center' },
    message: { fontSize: r.rf(14), color: theme.textMuted, textAlign: 'center', marginTop: r.rs(8), lineHeight: r.rf(21), maxWidth: 420 },
    action: { marginTop: r.rs(18) },
  }), [tone]);

  return (
    <View style={styles.root}>
      <View style={styles.iconBox}>
        <MaterialCommunityIcons name={icon} size={34} color={tone === 'error' ? '#a13b3b' : '#3b7a58'} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <View style={styles.action}><Button variant="outline" onPress={onAction}>{actionLabel}</Button></View>
      ) : null}
      {children}
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }) {
  const styles = useStyles((theme, r) => ({
    root: { alignItems: 'center', justifyContent: 'center', paddingVertical: r.rs(56) },
    text: { marginTop: r.rs(12), color: theme.textMuted, fontSize: r.rf(14) },
  }));
  const { ActivityIndicator } = require('react-native');
  return (
    <View style={styles.root} accessibilityRole="progressbar">
      <ActivityIndicator color="#146c43" size="large" />
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

export const EmptyState = ({ title = 'Nothing here yet', message, actionLabel, onAction, icon = 'inbox-outline' }) => (
  <StateShell icon={icon} title={title} message={message} actionLabel={actionLabel} onAction={onAction} />
);

export const ErrorState = ({ title = 'Something went wrong', message, onRetry }) => (
  <StateShell tone="error" icon="alert-circle-outline" title={title} message={message} actionLabel={onRetry ? 'Try again' : undefined} onAction={onRetry} />
);

export default StateShell;
