# 9. Settings and Storage Implementation

This document describes the implementation of the Settings module, which provides system information, local database management via PouchDB, and remote synchronization capabilities.

## Overview

The Settings module allows users to inspect their browser environment, manage a local offline-first database (using PouchDB), and synchronize data with a remote CouchDB instance. It persists configuration details like the remote database URL to ensuring a seamless user experience across sessions.

## Core Components

-   **`components/SettingsPage.tsx`**: The top-level component for the Settings view. It manages the UI for browser detection, database connection, document creation, and synchronization controls.
-   **`services/storageService.ts`**: A service layer that encapsulates the logic for browser detection and direct interactions with the PouchDB library.
-   **`index.html`**: Includes the PouchDB library via CDN (`<script src="https://cdn.jsdelivr.net/npm/pouchdb@8.0.1/dist/pouchdb.min.js"></script>`).

## Features

### 1. Browser Detection

-   **Logic**: Located in `services/storageService.ts` inside `getBrowserInfo()`.
-   **Functionality**:
    -   Parses `navigator.userAgent` or `navigator.userAgentData` to determine the browser name (Chrome, Firefox, Safari, etc.).
    -   Checks for `window.indexedDB` to verify local storage support.
    -   Checks for `window.PouchDB` to ensure the external library was loaded successfully.
-   **UI**: Displays a checklist in the "Browser Environment" panel, showing the detected browser and feature availability.

### 2. Local Database (PouchDB)

-   **Initialization**: The user enters a database name (default: `nova_local_db`). The service initializes a new PouchDB instance using `new PouchDB(dbName)`. This creates an IndexedDB database within the browser.
-   **CRUD Operations**:
    -   **Add**: Users can create simple text-based documents (Title/Content). These are saved locally with a timestamp.
    -   **Read**: The document list is refreshed from the local database using `db.allDocs({ include_docs: true })`.
-   **Offline Capability**: Because PouchDB sits on top of IndexedDB, this data persists even if the user goes offline or refreshes the page.

### 3. Remote Synchronization (CouchDB)

-   **Mechanism**: Uses PouchDB's native replication protocol to sync with a remote CouchDB server.
-   **Persistence**:
    -   The **Remote Database URL** entered by the user is automatically saved to the browser's `localStorage` under the key `nova_remote_db_url`.
    -   On page load, the input field is pre-populated with this stored value.
-   **Safety Checks**:
    -   Before initiating a sync, the application explicitly checks if the URL exists in `localStorage`.
    -   If the URL is missing (e.g., cache cleared), the sync is blocked, and an error message prompts the user to re-save the URL.
-   **CORS**: For synchronization to work, the remote CouchDB server **must** have CORS (Cross-Origin Resource Sharing) enabled to allow requests from the web application's origin.

## Navigation & Architecture

-   **Route**: Added a `'settings'` view state in `App.tsx`.
-   **Access**:
    -   A "Settings" (gear icon) button was added to the `Header`.
    -   Clicking this changes the `App` view state to `'settings'`.
    -   The `SettingsPage` includes a custom "Back to Home" button to return to the main landing page.
-   **Migration**: The functionality was originally built as a Task card but was moved to a dedicated Settings page to separate administrative/system tools from creative AI tasks.