# 2. UI and Navigation Implementation

This document describes the main application layout, component structure, and navigation flow of Nova Studio.

## Overview

Nova Studio is a Single Page Application (SPA) built with React. The UI is structured into a few key high-level components that manage the overall layout and view transitions.

## Core Components

-   **`App.tsx`**: The root component of the application.
    -   It manages the primary view state: `'home'` or `'tasks'`.
    -   It renders the `Header` and the `Chatbot`, which are persistent across all views.
    -   It conditionally renders either the `HomePage` or the `TasksPage` based on the current view state.
    -   It passes down handler functions (`handleGetStarted`, `handleGoBack`) to child components to control navigation.

-   **`components/Header.tsx`**: The application's main header.
    -   It is a sticky header that remains at the top of the viewport.
    -   It displays the application logo and name, "Nova Studio".
    -   It includes the `ThemeSwitcher` component.

-   **`components/HomePage.tsx`**: The landing page of the application.
    -   It presents a hero section with a title, description, and a "Get Started" button.
    -   Clicking "Get Started" triggers the `onGetStarted` prop, which changes the view in `App.tsx` to `'tasks'`.
    -   It also displays a set of `FeatureCard` components highlighting the app's key capabilities.

-   **`components/TasksPage.tsx`**: The main productivity hub of the application.
    -   It features a "Go Back to Home" button that triggers the `onGoBack` prop.
    -   It uses a `Tabs` component to organize its main sections: "Task Collection", "User Profiles", and "Profile Generator".

-   **`components/Tabs.tsx`**: A reusable component for creating tabbed navigation.
    -   It takes an array of `tabs`, where each object has a `label` and `content` (a React node).
    -   It manages the state of the active tab internally.

## Navigation Flow

1.  **Initial Load**: The app loads and `App.tsx`'s `view` state is `'home'`. The `HomePage` is displayed.
2.  **Entering the App**: The user clicks the "Get Started" button on the `HomePage`.
3.  **View Change**: The `handleGetStarted` function is called in `App.tsx`, which updates the `view` state to `'tasks'`.
4.  **Task Hub**: The `App` component now renders the `TasksPage`.
5.  **Tab Navigation**: Within `TasksPage`, the user can click on the different tabs ("Task Collection", "User Profiles", etc.) to switch between different content panes. This navigation is handled locally by the `Tabs` component.
6.  **Launching a Task**: In the "Task Collection" tab, clicking "Launch" on a `TaskCard` updates a local state within `TasksPage` (`activeTask`), which replaces the collection view with the specific task component (e.g., `VideoGenerator`).
7.  **Returning**:
    -   From a specific task view, the user clicks "Back to All Tasks", which sets `activeTask` back to `null`, re-displaying the `TaskCollection`.
    -   From the `TasksPage`, the user clicks "Go Back to Home", which calls `handleGoBack` in `App.tsx`, setting the main `view` state back to `'home'`.
