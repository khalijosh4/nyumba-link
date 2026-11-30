import React from 'react';
import { StyleSheet, Text, TouchableOpacity } from 'react-native';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';

export default function Chip({ label, selected = false, onPress, icon, disabled = false, style, accessibilityLabel }) {
  const styles = useStyles((theme, r) => ({
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      minHeight: r.touchTarget,
      paddingHorizontal: r.rs(14),
      paddingVertical: r.rs(7),
      borderRadius: RADIUS.pill,
      borderWidth: 1,
      borderColor: selected ? theme.primary : theme.borderStrong,
      backgroundColor: selected ? theme.primary : theme.surface,
      opacity: disabled ? 0.5 : 1,
      marginRight: r.rs(8),
      marginBottom: r.rs(8),
    },
    label: { fontSize: r.rf(13), fontWeight: '700', color: selected ? theme.white : theme.textMuted },
    icon: { marginRight: r.rs(6) },
  }), [selected, disabled]);

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      accessibilityLabel={accessibilityLabel || label}
      disabled={disabled}
      onPress={onPress}
      style={[styles.chip, style]}
    >
      {icon ? <Text style={styles.icon}>{icon}</Text> : null}
      <Text numberOfLines={1} style={styles.label}>{label}</Text>
    </TouchableOpacity>
  );
}

export { Chip };
