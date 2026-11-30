import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';

export default function SegmentedControl({ options, value, onChange, style, scrollable = false }) {
  const styles = useStyles((theme, r) => ({
    container: { flexDirection: 'row', backgroundColor: theme.surfaceMuted, borderRadius: RADIUS.md, padding: r.rs(4) },
    scroll: { flexGrow: 0 },
    item: { flex: 1, minHeight: r.touchTarget - r.rs(4), alignItems: 'center', justifyContent: 'center', borderRadius: r.rs(9), paddingHorizontal: r.rs(12) },
    active: { backgroundColor: theme.surface, ...{ shadowColor: '#0f172a', shadowOpacity: 0.07, shadowRadius: 4, elevation: 1 } },
    label: { fontSize: r.rf(13), fontWeight: '700', color: theme.textMuted },
    activeLabel: { color: theme.primaryDark },
  }), []);

  const content = options.map((option) => {
    const selected = option.value === value;
    return (
      <TouchableOpacity
        key={String(option.value)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        onPress={() => onChange(option.value)}
        style={[styles.item, selected && styles.active]}
      >
        <Text numberOfLines={1} style={[styles.label, selected && styles.activeLabel]}>{option.label}</Text>
      </TouchableOpacity>
    );
  });

  if (scrollable) {
    return <ScrollView horizontal showsHorizontalScrollIndicator={false} style={[styles.container, styles.scroll, style]}>{content}</ScrollView>;
  }
  return <View style={[styles.container, style]}>{content}</View>;
}

export { SegmentedControl };
