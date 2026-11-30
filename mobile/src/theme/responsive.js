import { useMemo } from 'react';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { COLORS } from './tokens';

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** Layout tiers used across the app. */
export function getBreakpoint(width) {
  if (width < 600) return 'compact';
  if (width < 900) return 'medium';
  return 'expanded';
}

/**
 * One source of truth for responsive layout.
 * Typography and spacing grow gently from a 390dp phone baseline and then stop;
 * extra width is used for more columns and a centred content column instead.
 */
export function useResponsive() {
  const { width, height, fontScale: systemFontScale } = useWindowDimensions();
  const breakpoint = getBreakpoint(width);

  return useMemo(() => {
    const widthFactor = clamp(width / 390, 0.86, 1.24);
    const fontMultiplier = clamp(widthFactor * clamp(systemFontScale || 1, 0.9, 1.3), 0.86, 1.24);
    const spacingMultiplier = clamp(widthFactor, 0.9, 1.18);
    const rf = (size) => Math.round(size * fontMultiplier);
    const rs = (size) => Math.round(size * spacingMultiplier);

    const columns = breakpoint === 'compact' ? 1 : breakpoint === 'medium' ? 2 : 3;
    const gutter = rs(breakpoint === 'compact' ? 16 : breakpoint === 'medium' ? 24 : 32);
    const contentWidth = Math.min(width - gutter * 2, breakpoint === 'compact' ? 520 : breakpoint === 'medium' ? 760 : 1120);

    return {
      width,
      height,
      breakpoint,
      isCompact: breakpoint === 'compact',
      isMedium: breakpoint === 'medium',
      isExpanded: breakpoint === 'expanded',
      isPhone: breakpoint === 'compact',
      isTablet: breakpoint !== 'compact',
      isShort: height < 620,
      fontMultiplier,
      spacingMultiplier,
      rf,
      rs,
      columns,
      gutter,
      contentWidth,
      touchTarget: breakpoint === 'compact' ? 44 : Math.max(40, rf(40)),
      // Style helpers used by the shared components.
      space: (value) => rs(value),
      fontSize: (value) => rf(value),
    };
  }, [width, height, breakpoint, systemFontScale]);
}

/** Small factory hook: styles are rebuilt only when layout changes. */
export function useStyles(factory, dependencies = []) {
  const responsive = useResponsive();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(
    () => StyleSheet.create(factory(COLORS, responsive)),
    [responsive.width, responsive.height, responsive.breakpoint, responsive.fontMultiplier, ...dependencies],
  );
}
