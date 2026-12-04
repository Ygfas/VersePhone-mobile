import { useThemeMode } from '../store/theme-store';

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 16,
};

export const TYPOGRAPHY = {
  h1: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  h2: { fontSize: 16, lineHeight: 22, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 20, fontWeight: '400' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  tabular: { fontVariant: ['tabular-nums'] },
};

export const LIGHT_COLORS = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceAlt: '#F1F5F9',
  border: '#E2E8F0',
  borderStrong: '#CBD5E1',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#64748B',
  accent: '#2563EB',
  accentSoft: '#EFF6FF',
  accentText: '#1D4ED8',
  onAccent: '#FFFFFF',
  success: '#15803D',
  successSoft: '#DCFCE7',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  danger: '#B91C1C',
  dangerSoft: '#FEE2E2',
  info: '#0369A1',
  infoSoft: '#E0F2FE',
  overlay: 'rgba(15, 23, 42, 0.48)',
};

export const DARK_COLORS = {
  background: '#0B1220',
  surface: '#111C2E',
  surfaceAlt: '#1E293B',
  border: '#293548',
  borderStrong: '#3B4A63',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  accent: '#60A5FA',
  accentSoft: '#172554',
  accentText: '#93C5FD',
  onAccent: '#0B1220',
  success: '#4ADE80',
  successSoft: '#052E16',
  warning: '#FBBF24',
  warningSoft: '#451A03',
  danger: '#F87171',
  dangerSoft: '#450A0A',
  info: '#38BDF8',
  infoSoft: '#082F49',
  overlay: 'rgba(2, 6, 23, 0.72)',
};

export function getStatusTone(status, colors) {
  const s = String(status || '').toLowerCase();
  if (s === 'success' || s === 'delivered') {
    return { bg: colors.successSoft, text: colors.success, label: s === 'delivered' ? 'Diterima' : 'Sukses' };
  }
  if (s === 'process' || s === 'shipped') {
    return { bg: colors.infoSoft, text: colors.info, label: s === 'shipped' ? 'Dikirim' : 'Diproses' };
  }
  if (s === 'pending') {
    return { bg: colors.warningSoft, text: colors.warning, label: 'Pending' };
  }
  if (s === 'cancelled') {
    return { bg: colors.dangerSoft, text: colors.danger, label: 'Dibatalkan' };
  }
  return { bg: colors.surfaceAlt, text: colors.textSecondary, label: status || '-' };
}

export function useAdminTokens() {
  const isDark = useThemeMode();
  return {
    isDark,
    colors: isDark ? DARK_COLORS : LIGHT_COLORS,
    spacing: SPACING,
    radius: RADIUS,
    typography: TYPOGRAPHY,
  };
}
