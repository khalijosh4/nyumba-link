import { renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';
import { getBreakpoint, useResponsive } from '../responsive';

const setSize = (width, height = 844, fontScale = 1) => {
  jest.spyOn(Dimensions, 'get').mockImplementation(() => ({
    width, height, scale: 2, fontScale,
  }));
};

describe('responsive layout', () => {
  afterEach(() => jest.restoreAllMocks());

  test('breakpoints cover phones and tablets', () => {
    expect(getBreakpoint(320)).toBe('compact');
    expect(getBreakpoint(375)).toBe('compact');
    expect(getBreakpoint(600)).toBe('medium');
    expect(getBreakpoint(768)).toBe('medium');
    expect(getBreakpoint(900)).toBe('expanded');
    expect(getBreakpoint(1024)).toBe('expanded');
  });

  test('compact width uses one column and keeps content within the screen', async () => {
    setSize(320);
    const { result } = await renderHook(() => useResponsive());
    expect(result.current.isPhone).toBe(true);
    expect(result.current.columns).toBe(1);
    expect(result.current.contentWidth).toBeLessThanOrEqual(320);
    expect(result.current.touchTarget).toBeGreaterThanOrEqual(40);
  });

  test('tablet widths add columns while type stays capped', async () => {
    setSize(768);
    const { result } = await renderHook(() => useResponsive());
    expect(result.current.isTablet).toBe(true);
    expect(result.current.breakpoint).toBe('medium');
    expect(result.current.columns).toBe(2);
    expect(result.current.fontMultiplier).toBe(1.24);
    expect(result.current.rf(16)).toBe(20);
  });

  test('expanded width is capped and centred via contentWidth', async () => {
    setSize(1440);
    const { result } = await renderHook(() => useResponsive());
    expect(result.current.columns).toBe(3);
    expect(result.current.contentWidth).toBe(1120);
  });

  test('large system fonts are clamped', async () => {
    setSize(390, 844, 3);
    const { result } = await renderHook(() => useResponsive());
    expect(result.current.fontMultiplier).toBeLessThanOrEqual(1.24);
    expect(result.current.isShort).toBe(false);
  });
});
