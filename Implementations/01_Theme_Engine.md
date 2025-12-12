# 1. Theme Engine Implementation

This document outlines the architecture and functionality of the theme engine in Nova Studio.

## Overview

The theme engine allows users to dynamically change the application's color scheme and overall appearance. It is designed to be extensible, allowing new themes to be added easily.

## Core Components

-   **`ThemeContext.tsx`**: This is the heart of the engine. It uses React's Context API to provide theme state and a function to update it to all components in the application tree.
    -   It stores the current `themeId` in `localStorage` to ensure persistence across sessions.
    -   It dynamically applies CSS variables to the root HTML element (`:root`) based on the selected theme's color palette.
    -   It also adds a class name corresponding to the theme ID to the root element, allowing for theme-specific CSS rules (like background gradients).

-   **`hooks/useTheme.ts`**: A custom hook that simplifies access to the `ThemeContext`. Any component needing theme information (e.g., `theme.primaryGradientClass`) can use `const { theme } = useTheme();`.

-   **`constants.ts`**: Contains the `THEMES` array, which is the single source of truth for all available themes. Each theme object includes:
    -   `id`: A unique identifier (e.g., 'dark-green').
    -   `name`: A display-friendly name (e.g., 'Black & Green').
    -   `colors`: An object mapping CSS variable names (like `--primary`) to their HSL color values.
    -   `bgGradientClass`: A Tailwind CSS class for the main background gradient.
    -   `primaryGradientClass`: A Tailwind CSS class for primary action gradients.

-   **`components/ThemeSwitcher.tsx`**: The UI component that allows users to select a theme. It's a dropdown menu located in the `Header`.
    -   It uses the `useTheme` hook to get the current theme and the `setThemeId` function.
    -   It displays a color swatch preview for each theme.

## How it Works

1.  **Initialization**: `ThemeProvider` in `index.tsx` wraps the entire `App`. On mount, it reads the saved theme ID from `localStorage` or falls back to a default.
2.  **State Management**: The selected `themeId` is stored in a React state. An effect (`useEffect`) runs whenever the `themeId` changes.
3.  **Applying Styles**: Inside the effect, the provider:
    -   Finds the full theme object from the `THEMES` constant.
    -   Iterates over the `theme.colors` object and applies each color as a CSS variable to the `:root` element using `root.style.setProperty('--color-name', 'hsl-value')`.
    -   Updates the class on the `:root` element to match the theme ID.
4.  **Usage in Components**: Components use the `useTheme` hook to access theme-specific properties, primarily gradient classes for consistent styling on buttons and titles. Tailwind's configuration in `index.html` is set up to use these CSS variables (e.g., `backgroundColor: 'hsl(var(--background))'`).
5.  **User Interaction**: The user clicks the `ThemeSwitcher`, which calls `setThemeId` with a new value, triggering the state update and re-running the style application effect.

## Extending

To add a new theme:
1.  Open `constants.ts`.
2.  Add a new theme object to the `THEMES` array, following the existing structure. Define all required colors and gradient classes.
No other code changes are necessary.
