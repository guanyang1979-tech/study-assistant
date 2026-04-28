export function getThemeStyles(isDark: boolean) {
  return {
    bgColor: isDark ? '#0c0c12' : '#f5f5f7',
    cardStyle: {
      background: isDark
        ? 'linear-gradient(145deg, rgba(255,255,255,0.04) 0%, rgba(255,255,255,0.02) 100%)'
        : 'linear-gradient(145deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.8) 100%)',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)'}`,
    },
    inputStyle: {
      background: isDark ? 'rgba(255,255,255,0.04)' : '#ffffff',
      border: `1px solid ${isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.15)'}`,
      color: isDark ? 'rgba(255,255,255,0.8)' : 'rgba(0,0,0,0.85)',
    },
    textColor: isDark ? 'rgba(255,255,255,0.85)' : 'rgba(0,0,0,0.85)',
    textColorSecondary: isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.65)',
    textColorMuted: isDark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.5)',
    textColorFaint: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.35)',
  }
}
