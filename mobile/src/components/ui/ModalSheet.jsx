import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';

/** Bottom sheet on phones, centred dialog on tablets/web. */
export default function ModalSheet({ visible, title, subtitle, onClose, children, footer, contentStyle }) {
  const styles = useStyles((theme, r) => ({
    overlay: { flex: 1, backgroundColor: theme.overlay, justifyContent: r.isTablet ? 'center' : 'flex-end' },
    sheet: {
      backgroundColor: theme.surface,
      width: '100%',
      maxWidth: r.isTablet ? 640 : undefined,
      maxHeight: r.isTablet ? '86%' : '92%',
      alignSelf: 'center',
      borderTopLeftRadius: r.rs(24),
      borderTopRightRadius: r.rs(24),
      borderRadius: r.isTablet ? r.rs(24) : undefined,
      paddingBottom: r.rs(18),
    },
    handle: { width: 44, height: 4, borderRadius: 2, backgroundColor: theme.borderStrong, alignSelf: 'center', marginTop: r.rs(8) },
    header: { flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: r.rs(20), paddingTop: r.rs(16), paddingBottom: r.rs(10) },
    headerText: { flex: 1, paddingRight: r.rs(12) },
    title: { fontSize: r.rf(19), fontWeight: '800', color: theme.text },
    subtitle: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(4) },
    close: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center' },
    body: { paddingHorizontal: r.rs(20) },
    footer: { paddingHorizontal: r.rs(20), paddingTop: r.rs(12) },
  }), [Boolean(subtitle)]);

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <TouchableOpacity accessibilityLabel="Close dialog" activeOpacity={1} style={styles.overlay} onPress={onClose}>
        <TouchableOpacity activeOpacity={1} style={styles.sheet} onPress={(event) => event?.stopPropagation?.()}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={styles.headerText}>
              {title ? <Text style={styles.title}>{title}</Text> : null}
              {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
            </View>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} style={styles.close}>
              <MaterialCommunityIcons name="close" size={22} color="#4e685b" />
            </TouchableOpacity>
          </View>
          <View style={[styles.body, contentStyle]}>{children}</View>
          {footer ? <View style={styles.footer}>{footer}</View> : null}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );
}

export { ModalSheet };
