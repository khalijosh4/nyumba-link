import React from 'react';
import {
  ActivityIndicator, RefreshControl, ScrollView, StatusBar, Text, TouchableOpacity, View,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useStyles } from '../../theme/responsive';
import { EmptyState, ErrorState } from './StateViews';

/**
 * Standard application screen: safe areas, adaptive header, centred content column,
 * loading/error/empty states and pull-to-refresh.
 */
export default function Screen({
  title,
  subtitle,
  actions,
  children,
  header = true,
  scroll = true,
  loading = false,
  error = null,
  empty = false,
  emptyTitle,
  emptyMessage,
  emptyActionLabel,
  onEmptyAction,
  onRetry,
  refreshing = false,
  onRefresh,
  contentStyle,
  style,
  center = false,
  hideBack = false,
}) {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const canGoBack = !hideBack && Boolean(navigation?.canGoBack?.());
  const styles = useStyles((theme, r) => ({
    root: { flex: 1, backgroundColor: theme.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: r.gutter,
      paddingTop: r.rs(10),
      paddingBottom: r.rs(12),
      backgroundColor: theme.surface,
      borderBottomWidth: 1,
      borderBottomColor: theme.border,
    },
    back: { width: r.touchTarget, height: r.touchTarget, alignItems: 'center', justifyContent: 'center', marginLeft: -r.rs(10) },
    headerText: { flex: 1, marginHorizontal: canGoBack ? r.rs(6) : 0, minWidth: 0 },
    title: { fontSize: r.rf(21), fontWeight: '800', color: theme.text },
    subtitle: { fontSize: r.rf(13), color: theme.textMuted, marginTop: r.rs(2) },
    actions: { flexDirection: 'row', alignItems: 'center', gap: r.rs(6) },
    body: { flex: 1 },
    content: {
      width: '100%',
      maxWidth: r.contentWidth,
      alignSelf: 'center',
      paddingTop: r.rs(16),
      paddingBottom: r.rs(28) + insets.bottom,
      paddingHorizontal: 0,
      flexGrow: 1,
    },
    center: { justifyContent: 'center' },
  }), [canGoBack]);

  const body = loading ? (
    <View style={styles.center}><ActivityIndicator size="large" color="#146c43" /></View>
  ) : error ? (
    <ErrorState message={typeof error === 'string' ? error : error?.message} onRetry={onRetry} />
  ) : empty ? (
    <EmptyState title={emptyTitle} message={emptyMessage} actionLabel={emptyActionLabel} onAction={onEmptyAction} />
  ) : children;

  return (
    <SafeAreaView edges={['top']} style={[styles.root, style]}>
      <StatusBar barStyle="dark-content" backgroundColor={styles.header.backgroundColor} />
      {header && (title || actions || canGoBack) ? (
        <View style={styles.header}>
          {canGoBack ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() => navigation.goBack()}
              style={styles.back}
              hitSlop={8}
            >
              <MaterialCommunityIcons name="arrow-left" size={23} color="#0f1d17" />
            </TouchableOpacity>
          ) : null}
          <View style={styles.headerText}>
            {title ? <Text numberOfLines={2} style={styles.title}>{title}</Text> : null}
            {subtitle ? <Text numberOfLines={1} style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
          {actions ? <View style={styles.actions}>{actions}</View> : null}
        </View>
      ) : null}
      {scroll ? (
        <ScrollView
          style={styles.body}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.content, center && styles.center, contentStyle]}
          refreshControl={onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#146c43']} /> : undefined}
        >
          {body}
        </ScrollView>
      ) : (
        <View style={[styles.body, styles.content, center && styles.center, contentStyle]}>{body}</View>
      )}
    </SafeAreaView>
  );
}

export { Screen };
