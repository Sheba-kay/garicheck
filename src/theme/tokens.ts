// The only place color values live (spec 0002, AC-7). Screens read them through useTheme().

export type Tokens = {
  background: string;
  surface: string;
  text: string;
  muted: string;
  border: string;
  accent: string;
  onAccent: string;
  accentText: string;
  danger: string;
  dangerBg: string;
  warning: string;
  warningBg: string;
  info: string;
  infoBg: string;
  ok: string;
  okBg: string;
  simText: string;
  simBg: string;
  simBorder: string;
};

export const light: Tokens = {
  background: '#F6F7F9',
  surface: '#FFFFFF',
  text: '#111827',
  muted: '#4B5563',
  border: '#E5E7EB',
  accent: '#1D4ED8',
  onAccent: '#FFFFFF',
  accentText: '#1D4ED8',
  danger: '#B91C1C',
  dangerBg: '#FEE2E2',
  warning: '#92400E',
  warningBg: '#FEF3C7',
  info: '#1E40AF',
  infoBg: '#DBEAFE',
  ok: '#166534',
  okBg: '#DCFCE7',
  simText: '#78350F',
  simBg: '#FDE68A',
  simBorder: '#B45309',
};

export const dark: Tokens = {
  background: '#0B0F17',
  surface: '#151B26',
  text: '#F9FAFB',
  muted: '#C2C8D2',
  border: '#2D3748',
  accent: '#3B82F6',
  onAccent: '#FFFFFF',
  accentText: '#93C5FD',
  danger: '#FCA5A5',
  dangerBg: '#3B0D0D',
  warning: '#FCD34D',
  warningBg: '#3A2606',
  info: '#93C5FD',
  infoBg: '#14213D',
  ok: '#86EFAC',
  okBg: '#0B2A17',
  simText: '#FDE68A',
  simBg: '#3A2606',
  simBorder: '#D97706',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const radius = { card: 10, pill: 999 } as const;

export const font = {
  body: 16,
  secondary: 13,
  title: 22,
  button: 17,
} as const;
