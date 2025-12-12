# 4. Task Collection Implementation

This document describes the "Task Collection" module, which serves as the central hub for accessing the various AI tools within Nova Studio.

## Overview

The Task Collection is the default view within the "Task Collection" tab on the `TasksPage`. It presents a visually appealing grid of all available AI-powered tasks, allowing the user to easily discover and launch the tool they need.

## Core Components

-   **`components/TasksPage.tsx`**: The parent component that orchestrates the display of the Task Collection or an active task.
    -   It uses a state variable `activeTask: TaskId | null` to determine what to render. If `activeTask` is `null`, `TaskCollection` is shown. If it has a value (e.g., `'video'`), the corresponding task component is shown.
    -   It passes the `onSelectTask` callback to `TaskCollection` to update this state.

-   **`TaskCollection` (functional component inside `TasksPage.tsx`)**: This component is responsible for rendering the main layout of the task hub.
    -   It displays a heading and a descriptive paragraph.
    -   It maps over the `TASKS` constant array and renders a `TaskCard` for each entry.

-   **`TaskCard` (functional component inside `TasksPage.tsx`)**: A reusable card component to display information about a single task.
    -   **Props**: It takes a `task` object and an `onLaunch` function.
    -   **Content**: Displays the task's icon, title, and a short description.
    -   **Action**: Includes a "Launch" button that, when clicked, calls the `onLaunch` function passed from its parent. This function is what ultimately sets the `activeTask` state in `TasksPage`.

## Data Structure

-   **`TASKS` Constant (in `TasksPage.tsx`)**: This is an array of task objects that serves as the single source of truth for the collection. Each object has the following structure:
    ```typescript
    interface Task {
        id: TaskId; // 'video', 'audio', etc.
        title: string;
        description: string;
        icon: React.ReactNode;
        component: React.FC<{ onBack: () => void }>;
    }
    ```
    -   `id`: A unique identifier for the task.
    -   `title` & `description`: Text displayed on the card.
    -   `icon`: The SVG icon for the card.
    -   `component`: A direct reference to the React component that implements the task (e.g., `VideoGenerator`). This is a key part of the architecture.

## Workflow

1.  The user navigates to the `TasksPage`, which defaults to the "Task Collection" tab.
2.  `TasksPage` renders `TaskCollection` because `activeTask` is initially `null`.
3.  `TaskCollection` maps over the `TASKS` array, rendering a grid of `TaskCard` components.
4.  The user clicks the "Launch" button on one of the cards (e.g., "Generate Videos").
5.  This triggers the `onLaunch` prop, which calls `onSelectTask('video')` inside `TaskCollection`.
6.  The `onSelectTask` function in `TasksPage` updates the state: `setActiveTask('video')`.
7.  `TasksPage` re-renders. Now, because `activeTask` is not `null`, it finds the corresponding component from the `TASKS` array (`TASKS.find(t => t.id === 'video')?.component`) and renders it, passing a `onBack` function.
8.  The `VideoGenerator` component is now displayed, replacing the `TaskCollection`.
