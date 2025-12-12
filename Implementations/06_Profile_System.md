# 6. Profile System Implementation

This document details the "User Profiles" feature, which allows users to work with both pre-configured and custom-uploaded AI profiles.

## Overview

The User Profiles tab is divided into two sub-tabs: "Built-in Profiles" and "Upload Profiles". This system is designed to streamline complex, multi-step AI tasks by using structured configuration files (profiles).

---

## 1. Built-in Profiles

This section provides users with a gallery of ready-to-use profiles for common tasks.

### Core Components

-   **`UserProfiles` (in `TasksPage.tsx`)**: The main component that uses `Tabs` to switch between "Built-in" and "Upload".
-   **`ProfileCard` (in `TasksPage.tsx`)**: A UI card to display a single profile's icon, title, and description.
-   **`BUILT_IN_PROFILES` Constant (in `TasksPage.tsx`)**: An array of objects defining the static data for each profile.

### Functionality

-   This is currently a **display-only** feature. It showcases a grid of potential profiles.
-   The "Use Profile" button is `disabled`, indicating that the logic to execute tasks with these profiles is a future implementation.
-   The purpose is to give users ideas and a starting point for what's possible.

---

## 2. Upload Profiles (Profile Runner)

This section provides a complete, multi-step workflow for a user to upload their own custom `.json` profile, provide content, and execute a task.

### Core Components

-   **`components/profile-runner/ProfileRunner.tsx`**: The main component that orchestrates the entire workflow. It manages the state for the current step, profile data, content, and selected task.
-   **`components/profile-runner/Stepper.tsx`**: A visual component that displays the user's progress through the `STEPS` array (`['Upload Profile', 'Add Content', 'Select Task', 'Run Task']`).
-   **`components/profile-runner/GoogleSearchModal.tsx`**: A modal window that allows users to find content using Gemini's Google Search grounding feature.

### Workflow Steps

1.  **Step 0: Upload Profile**
    -   The user is prompted to upload a `.json` file.
    -   `handleProfileUpload` validates the file type.
    -   It uses `FileReader` to read the file content.
    -   It attempts to `JSON.parse` the content and validates that it contains the required `rules` and `logic` keys.
    -   On success, the parsed JSON is stored in the `profileData` state, and the UI displays the rules and logic in a side panel. The `currentStep` advances to 1.

2.  **Step 1: Add Content**
    -   The user is presented with a large `textarea` to provide the prompt or content for the task.
    -   Three helper buttons are provided:
        -   **Paste**: Uses `navigator.clipboard.readText()` to paste content.
        -   **Upload File**: Accepts `.txt` or `.md` files and reads their content into the textarea.
        -   **Search with Google**: Opens the `GoogleSearchModal`.

3.  **Step 2: Select Task**
    -   The user selects the desired AI task (e.g., "Generate Videos") from a dropdown menu.
    -   The component displays contextual warnings for certain tasks (e.g., video duration limits).

4.  **Step 3: Run Task**
    -   This is the final confirmation step.
    -   The "Run Task" button is currently a **placeholder**. In a full implementation, it would gather the `profileData`, `content`, and `selectedTask`, and make a complex call to the `geminiService` to execute the defined workflow.

### Google Search Modal Functionality

-   When opened, it provides an input field for a search query.
-   On search, it calls the `searchWithGoogle` function from `geminiService.ts`.
-   This service function uses the `googleSearch` tool in its `generateContent` call.
-   The modal displays the generated text response and a list of linked sources returned in the API's `groundingMetadata`.
-   When the user clicks "Use this Content", the modal passes the text and formatted sources back to the `ProfileRunner`, which populates the content textarea.
