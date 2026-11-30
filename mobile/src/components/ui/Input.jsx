import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useStyles } from '../../theme/responsive';
import { RADIUS } from '../../theme/tokens';

export default function Input({
  label,
  error,
  helper,
  icon,
  secure = false,
  multiline = false,
  required = false,
  style,
  ...props
}) {
  const [visible, setVisible] = useState(false);
  const styles = useStyles((theme, r) => ({
    label: { fontSize: r.rf(13), fontWeight: '700', color: theme.text, marginBottom: r.rs(6) },
    required: { color: theme.danger },
    wrapper: {
      flexDirection: 'row',
      alignItems: multiline ? 'flex-start' : 'center',
      backgroundColor: theme.surface,
      borderWidth: 1,
      borderColor: error ? theme.danger : theme.borderStrong,
      borderRadius: RADIUS.md,
      paddingHorizontal: r.rs(12),
      minHeight: r.touchTarget + r.rs(4),
    },
    icon: { marginRight: r.rs(8), marginTop: multiline ? r.rs(13) : 0 },
    input: {
      flex: 1,
      color: theme.text,
      fontSize: r.rf(15),
      paddingVertical: r.rs(11),
      minHeight: multiline ? r.rs(96) : undefined,
      textAlignVertical: multiline ? 'top' : 'center',
    },
    toggle: { padding: r.rs(6) },
    caption: { fontSize: r.rf(12), marginTop: r.rs(5), color: error ? theme.danger : theme.textMuted },
  }), [Boolean(error), multiline, secure]);

  return (
    <View style={style}>
      {label ? (
        <Text style={styles.label}>
          {label}{required ? <Text style={styles.required}> *</Text> : null}
        </Text>
      ) : null}
      <View style={styles.wrapper}>
        {icon ? <MaterialCommunityIcons name={icon} size={19} color="#6f8a7c" style={styles.icon} /> : null}
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#8aa094"
          secureTextEntry={secure && !visible}
          multiline={multiline}
          style={styles.input}
          {...props}
        />
        {secure ? (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible((value) => !value)}
            style={styles.toggle}
          >
            <MaterialCommunityIcons name={visible ? 'eye-off-outline' : 'eye-outline'} size={19} color="#6f8a7c" />
          </TouchableOpacity>
        ) : null}
      </View>
      {error || helper ? <Text style={styles.caption}>{error || helper}</Text> : null}
    </View>
  );
}

export { Input };
