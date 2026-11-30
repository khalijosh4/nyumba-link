import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS } from '../theme/tokens';
import { useResponsive } from '../theme/responsive';

const ToastContext = createContext(null);

const TONES = {
  success: { background: COLORS.primaryDark, icon: 'check-circle' },
  error: { background: '#9e2f2f', icon: 'alert-circle' },
  warning: { background: '#8a5a12', icon: 'alert' },
  info: { background: '#173a2a', icon: 'information' },
};

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const fade = useRef(new Animated.Value(0)).current;
  const insets = useSafeAreaInsets();
  const r = useResponsive();

  const hide = useCallback(() => {
    Animated.timing(fade, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => setToast(null));
  }, [fade]);

  const showToast = useCallback((message, type = 'info') => {
    if (!message) return;
    if (timer.current) clearTimeout(timer.current);
    setToast({ message: String(message), type: TONES[type] ? type : 'info' });
    fade.setValue(0);
    Animated.timing(fade, { toValue: 1, duration: 200, useNativeDriver: true }).start();
    timer.current = setTimeout(hide, 3600);
  }, [fade, hide]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const value = useMemo(() => ({ showToast, hideToast: hide }), [showToast, hide]);
  const tone = TONES[toast?.type || 'info'];

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <View style={styles.wrapper} pointerEvents="box-none">
          <Animated.View
            accessibilityRole="alert"
            style={[
              styles.toast,
              { backgroundColor: tone.background, paddingHorizontal: r.rs(16), paddingVertical: r.rs(12), marginHorizontal: r.gutter, marginBottom: insets.bottom + r.rs(16), borderRadius: r.rs(14) },
              { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }] },
            ]}
          >
            <MaterialCommunityIcons name={tone.icon} size={r.rf(20)} color={COLORS.white} />
            <Text style={[styles.message, { fontSize: r.rf(14), marginLeft: r.rs(10) }]}>{toast.message}</Text>
            <TouchableOpacity accessibilityRole="button" accessibilityLabel="Dismiss message" onPress={hide} hitSlop={8}>
              <MaterialCommunityIcons name="close" size={r.rf(18)} color={COLORS.white} />
            </TouchableOpacity>
          </Animated.View>
        </View>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', left: 0, right: 0, bottom: 0, zIndex: 50 },
  toast: { flexDirection: 'row', alignItems: 'center', alignSelf: 'center', maxWidth: 560, width: '100%' },
  message: { color: COLORS.white, flex: 1, fontWeight: '600' },
});
