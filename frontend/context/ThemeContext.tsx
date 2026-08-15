'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';

export type ThemeName = 'claude' | 'gemini' | 'cyber' | 'arcade';

export interface ThemeOption {
  id: ThemeName;
  name: string;
  description: string;
  previewColors: [string, string, string]; // [bg, accent, secondary]
  icon: string;
}

export const THEMES: ThemeOption[] = [
  {
    id: 'claude',
    name: 'Claude Dark',
    description: 'Warm charcoal & terracotta terminal',
    previewColors: ['#191816', '#ea7a76', '#f4a261'],
    icon: '🤖',
  },
  {
    id: 'gemini',
    name: 'Gemini Dark',
    description: 'Google deep slate & electric blue/violet',
    previewColors: ['#131314', '#7cacf8', '#c58af9'],
    icon: '✨',
  },
  {
    id: 'cyber',
    name: 'Cyber High Contrast',
    description: 'OLED pure black & neon cyan',
    previewColors: ['#06070a', '#00f2fe', '#ff007f'],
    icon: '⚡',
  },
  {
    id: 'arcade',
    name: '8-Bit Arcade',
    description: 'Classic NES indigo & pixel gold',
    previewColors: ['#1a1c2c', '#f4b41b', '#38b764'],
    icon: '🕹️',
  },
];

interface ThemeContextType {
  theme: ThemeName;
  setTheme: (theme: ThemeName) => void;
}

const ThemeContext = createContext<ThemeContextType>({
  theme: 'claude',
  setTheme: () => {},
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeName>('claude');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('cloudbid_theme') as ThemeName;
      if (saved && THEMES.some(t => t.id === saved)) {
        setThemeState(saved);
        document.documentElement.setAttribute('data-theme', saved);
      } else {
        setThemeState('claude');
        document.documentElement.setAttribute('data-theme', 'claude');
      }
    } catch {
      document.documentElement.setAttribute('data-theme', 'claude');
    }
    setMounted(true);
  }, []);

  const setTheme = (newTheme: ThemeName) => {
    setThemeState(newTheme);
    try {
      localStorage.setItem('cloudbid_theme', newTheme);
      document.documentElement.setAttribute('data-theme', newTheme);
    } catch {
      document.documentElement.setAttribute('data-theme', newTheme);
    }
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <div className={mounted ? '' : 'theme-preload'}>
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
