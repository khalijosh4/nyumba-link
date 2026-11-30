import React from 'react';
import { ActivityIndicator, StyleSheet, Text, TouchableOpacity } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';

export default function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  accessibilityLabel,
  style,
  textStyle,
  ...props
}) {
  const styles = useStyles((theme, r) => {
    const variants = {
      primary: { background: theme.primary, text: theme.white, border: theme.primary },
      secondary: { background: theme.primarySoft, text: theme.primaryDark, border: theme.primarySoft },
      outline: { background: 'transparent', text: theme.primary, border: theme.borderStrong },
      danger: { background: theme.danger, text: theme.white, border: theme.danger },
      ghost: { background: 'transparent', text: theme.primary, border: 'transparent' },
    };
    const sizes = {
      sm: { paddingV: r.rs(8), paddingH: r.rs(14), font: r.rf(13) },
      md: { paddingV: r.rs(12), paddingH: r.rs(18), font: r.rf(15) },
      lg: { paddingV: r.rs(15), paddingH: r.rs(22), font: r.rf(16) },
    };
    const tone = variants[variant] || variants.primary;
    const scale = sizes[size] || sizes.md;
    return {
      button: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: r.touchTarget,
        paddingVertical: scale.paddingV,
        paddingHorizontal: scale.paddingH,
        borderRadius: RADIUS.md,
        backgroundColor: disabled ? theme.border : tone.background,
        borderWidth: variant === 'outline' ? 1 : 0,
        borderColor: disabled ? theme.border : tone.border,
        width: fullWidth ? '100%' : undefined,
        opacity: loading ? 0.8 : 1,
      },
      label: { color: disabled ? theme.textFaint : tone.text, fontSize: scale.font, fontWeight: '700', textAlign: 'center' },
      iconLeft: { marginRight: r.rs(8) },
      iconRight: { marginLeft: r.rs(8) },
    };
  }, [variant, size, disabled, loading, fullWidth]);

  const content = (
    <>
      {loading ? (
        <ActivityIndicator color={styles.label.color} size="small" />
      ) : (
        <>
          {icon && iconPosition === 'left' && <MaterialCommunityIcons name={icon} size={19} color={styles.label.color} style={styles.iconLeft} />}
          <Text numberOfLines={1} style={[styles.label, textStyle]}>{children}</Text>
          {icon && iconPosition === 'right' && <MaterialCommunityIcons name={icon} size={19} color={styles.label.color} style={styles.iconRight} />}
        </>
      )}
    </>
  );

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || (typeof children === 'string' ? children : undefined)}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      activeOpacity={0.85}
      disabled={disabled || loading}
      onPress={onPress}
      style={[styles.button, style]}
      {...props}
    >
      {content}
    </TouchableOpacity>
  );
}

export { Button };
