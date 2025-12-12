
import React, { createContext, useState, useEffect, useMemo, ReactNode } from 'react';
import { THEMES, DEFAULT_THEME_ID } from '../constants';
import type { Theme } from '../types';

interface ThemeProviderState {
  theme: Theme;
  themeId: string;
  setThemeId: (themeId: string) => void;
}

// Find the default theme object, or fall back to the first theme if not found.
const defaultTheme = THEMES.find(t => t.id === DEFAULT_THEME_ID) ?? THEMES[0];

const initialState: ThemeProviderState = {
  theme: defaultTheme,
  themeId: DEFAULT_THEME_ID,
  setThemeId: () => null,
};

export const ThemeContext = createContext<ThemeProviderState>(initialState);

interface ThemeProviderProps {
  children?: ReactNode;
}

export const ThemeProvider = ({ children }: ThemeProviderProps) => {
  const [themeId, setThemeId] = useState<string>(() => {
    try {
      const storedTheme = window.localStorage.getItem('app-theme');
      return storedTheme && THEMES.some(t => t.id === storedTheme) ? storedTheme : DEFAULT_THEME_ID;
    } catch (error) {
      // FIX: The 'error' object is of type 'unknown' and must be cast to a string.
      console.error(`Could not access local storage: ${String(error)}`);
      return DEFAULT_THEME_ID;
    }
  });

  const theme = useMemo(() => THEMES.find(t => t.id === themeId) ?? defaultTheme, [themeId]);

  useEffect(() => {
    const root = window.document.documentElement;
    
    // Remove all possible theme classes before adding the new one
    THEMES.forEach(t => root.classList.remove(t.id));
    root.classList.add(theme.id);

    // Apply CSS variables from the selected theme
    Object.entries(theme.colors).forEach(([name, color]) => {
        root.style.setProperty(`--${name}`, color as string);
    });

    try {
      window.localStorage.setItem('app-theme', themeId);
    } catch (error) {
      // FIX: The 'error' object from a catch block is of type 'unknown' and must be cast to a string.
      console.error(`Could not access local storage: ${String(error)}`);
    }
  }, [theme, themeId]);

  const value = useMemo(() => ({ theme, themeId, setThemeId }), [theme, themeId, setThemeId]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};
