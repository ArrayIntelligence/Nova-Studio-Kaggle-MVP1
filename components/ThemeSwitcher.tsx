
import React, { useState, useRef, useEffect } from 'react';
import { useTheme } from '../hooks/useTheme';
import { THEMES } from '../constants';
import type { ThemeColors } from '../types';

const ThemeSwitcher: React.FC = () => {
  const { themeId, setThemeId } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const selectedTheme = THEMES.find(t => t.id === themeId) ?? THEMES[0];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const handleThemeChange = (newThemeId: string) => {
    setThemeId(newThemeId);
    setIsOpen(false);
  };

  const swatchColors: (keyof ThemeColors)[] = ['primary', 'secondary', 'accent', 'background'];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-48 px-3 py-2 text-sm font-medium text-foreground bg-secondary rounded-md border border-border focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
      >
        <div className="flex items-center gap-2">
           <div className="flex -space-x-1 overflow-hidden">
                {swatchColors.map(colorKey => (
                     <div key={colorKey} className="inline-block h-4 w-4 rounded-full border-2 border-background" style={{ backgroundColor: `hsl(${selectedTheme.colors[colorKey]})` }}></div>
                ))}
            </div>
            <span>{selectedTheme.name}</span>
        </div>
        <svg
          className={`w-4 h-4 ml-2 transition-transform duration-200 ${isOpen ? 'transform rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7"></path>
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-popover border border-border rounded-md shadow-lg z-20">
          <ul className="py-1">
            {THEMES.map((theme) => (
              <li key={theme.id}>
                <button
                  onClick={() => handleThemeChange(theme.id)}
                  className="flex items-center w-full px-3 py-2 text-sm text-left text-popover-foreground hover:bg-accent hover:text-accent-foreground"
                >
                  <div className="flex items-center gap-2">
                    <div className="flex -space-x-1 overflow-hidden">
                        {swatchColors.map(colorKey => (
                            <div key={colorKey} className="inline-block h-4 w-4 rounded-full border-2 border-popover" style={{ backgroundColor: `hsl(${theme.colors[colorKey]})` }}></div>
                        ))}
                    </div>
                    <span>{theme.name}</span>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default ThemeSwitcher;
