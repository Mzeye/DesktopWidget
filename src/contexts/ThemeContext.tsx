import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { ThemeId } from '../types';
import { applyTheme } from '../themes';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (t: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue>({ theme: 'light', setTheme: () => {} });

export function useTheme() {
  return useContext(ThemeContext);
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>('light');

  useEffect(() => {
    // Load saved theme
    window.electronAPI?.getSettings().then((s: any) => {
      if (s?.theme && ['light', 'dark', 'warm', 'glass'].includes(s.theme)) {
        setThemeState(s.theme);
        applyTheme(s.theme);
      } else {
        applyTheme('light');
      }
    });

    // Listen for theme changes from other widgets
    const unsub = window.electronAPI?.onThemeChanged?.((t: ThemeId) => {
      setThemeState(t);
      applyTheme(t);
    });
    return () => { if (unsub) unsub(); };
  }, []);

  const setTheme = useCallback((t: ThemeId) => {
    setThemeState(t);
    applyTheme(t);
    // Broadcast to main process so other widgets sync
    window.electronAPI?.updateSettings({ theme: t });
    window.electronAPI?.broadcastTheme?.(t);
  }, []);

  return React.createElement(
    ThemeContext.Provider,
    { value: { theme, setTheme } },
    children
  );
}
