import { create } from 'zustand';

interface ThemeState {
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (isDark: boolean) => void;
}

const getInitialTheme = (): boolean => {
  if (typeof window === 'undefined') return false;
  const stored = localStorage.getItem('notalone_theme');
  if (stored) {
    return stored === 'dark';
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export const useThemeStore = create<ThemeState>((set) => ({
  isDark: getInitialTheme(),
  toggleTheme: () =>
    set((state) => {
      const next = !state.isDark;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem('notalone_theme', 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem('notalone_theme', 'light');
      }
      return { isDark: next };
    }),
  setTheme: (isDark: boolean) => {
    if (isDark) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('notalone_theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('notalone_theme', 'light');
    }
    set({ isDark });
  },
}));
