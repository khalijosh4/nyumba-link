import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useStyles } from '../../theme/responsive';
import { RADIUS, SHADOW } from '../../theme/tokens';

export default function Card({ children, style, padded = true, tone = 'surface', ...props }) {
  const styles = useStyles((theme, r) => ({
    card: {
      backgroundColor: tone === 'muted' ? theme.surfaceMuted : theme.surface,
      borderRadius: RADIUS.lg,
      borderWidth: 1,
      borderColor: theme.border,
      padding: padded ? r.rs(16) : 0,
      overflow: 'hidden',
      ...SHADOW.light,
    },
  }), [padded, tone]);

  return <View accessibilityRole="group" style={[styles.card, style]} {...props}>{children}</View>;
}

export { Card };
