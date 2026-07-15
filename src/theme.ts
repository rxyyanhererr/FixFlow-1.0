export interface ThemeConfig {
  primaryText: string;
  primaryBg: string;
  primaryHoverBg: string;
  primaryBorder: string;
  primaryDarkBg: string;
  primaryGlow: string;
}

export const THEME_MAP: Record<string, ThemeConfig> = {
  emerald: {
    primaryText: 'text-emerald-400',
    primaryBg: 'bg-emerald-600',
    primaryHoverBg: 'hover:bg-emerald-500',
    primaryBorder: 'border-emerald-500/20',
    primaryDarkBg: 'bg-emerald-950/20',
    primaryGlow: 'shadow-emerald-600/10'
  },
  teal: {
    primaryText: 'text-teal-400',
    primaryBg: 'bg-teal-600',
    primaryHoverBg: 'hover:bg-teal-500',
    primaryBorder: 'border-teal-500/20',
    primaryDarkBg: 'bg-teal-950/20',
    primaryGlow: 'shadow-teal-600/10'
  },
  violet: {
    primaryText: 'text-violet-400',
    primaryBg: 'bg-violet-600',
    primaryHoverBg: 'hover:bg-violet-500',
    primaryBorder: 'border-violet-500/20',
    primaryDarkBg: 'bg-violet-950/20',
    primaryGlow: 'shadow-violet-600/10'
  },
  amber: {
    primaryText: 'text-amber-400',
    primaryBg: 'bg-amber-600',
    primaryHoverBg: 'hover:bg-amber-500',
    primaryBorder: 'border-amber-500/20',
    primaryDarkBg: 'bg-amber-950/20',
    primaryGlow: 'shadow-amber-600/10'
  },
  rose: {
    primaryText: 'text-rose-400',
    primaryBg: 'bg-rose-600',
    primaryHoverBg: 'hover:bg-rose-500',
    primaryBorder: 'border-rose-500/20',
    primaryDarkBg: 'bg-rose-950/20',
    primaryGlow: 'shadow-rose-600/10'
  },
  blue: {
    primaryText: 'text-blue-400',
    primaryBg: 'bg-[#1c4485]',
    primaryHoverBg: 'hover:bg-blue-600',
    primaryBorder: 'border-blue-500/20',
    primaryDarkBg: 'bg-blue-950/20',
    primaryGlow: 'shadow-blue-600/10'
  }
};
