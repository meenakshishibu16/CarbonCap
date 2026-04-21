export const colors = {
  bg: '#0A0F0D',
  bgCard: '#111916',
  bgElevated: '#182118',
  border: '#1E2E22',
  borderLight: '#2A3D2E',
  primary: '#3DFF7A',
  primaryDim: '#1A7A3A',
  primaryText: '#0A0F0D',
  textPrimary: '#E8F5EC',
  textSecondary: '#7A9E82',
  textMuted: '#3D5942',
  statusActive: '#3DFF7A',
  statusFull: '#FFD23D',
  statusTransit: '#3DB4FF',
  statusRegen: '#A855F7',
  statusInactive: '#4A5550',
  danger: '#FF4D4D',
  warn: '#FFD23D',
  info: '#3DB4FF',
};

export const spacing = {
  xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48,
};

export const radius = {
  sm: 8, md: 12, lg: 18, xl: 24, full: 999,
};

export const STATUS_LABELS: Record<string, string> = {
  active: 'Active',
  full: 'Full',
  in_transit: 'In Transit',
  regenerating: 'Regenerating',
  inactive: 'Inactive',
};

export const STATUS_COLORS: Record<string, string> = {
  active: colors.statusActive,
  full: colors.statusFull,
  in_transit: colors.statusTransit,
  regenerating: colors.statusRegen,
  inactive: colors.statusInactive,
};
