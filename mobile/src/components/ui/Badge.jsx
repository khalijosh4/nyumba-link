import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';
import { titleCase } from '../../utils/format';

export default function Badge({ label, tone = 'neutral', style }) {
  const styles = useStyles((theme, r) => {
    const tones = {
      success: { bg: theme.primarySoft, text: theme.primaryDark },
      warning: { bg: theme.warningSoft, text: theme.warning },
      danger: { bg: theme.dangerSoft, text: theme.danger },
      info: { bg: theme.infoSoft, text: theme.info },
      neutral: { bg: theme.surfaceMuted, text: theme.textMuted },
    };
    const palette = tones[tone] || tones.neutral;
    return {
      badge: { alignSelf: 'flex-start', backgroundColor: palette.bg, paddingHorizontal: r.rs(10), paddingVertical: r.rs(4), borderRadius: RADIUS.pill },
      label: { fontSize: r.rf(11), fontWeight: '800', color: palette.text, textTransform: 'capitalize' },
    };
  }, [tone]);

  return <View style={[styles.badge, style]}><Text style={styles.label}>{titleCase(label)}</Text></View>;
}

export { Badge };
