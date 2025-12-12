# 3. Draggable Chatbot Implementation

This document details the functionality of the AI-powered, draggable chatbot, "Nova Support".

## Overview

The chatbot is a persistent, floating UI element that provides contextual help about the Nova Studio application. It can be dragged around the screen, opened into a full chat window, and closed back into a "chat head" icon. The conversation is powered by the Gemini API in streaming mode.

## Core Components & Files

-   **`components/Chatbot.tsx`**: The main React component for the chatbot UI and logic.
-   **`services/geminiService.ts`**: Contains the logic for initializing and communicating with the Gemini API (`initializeChat`, `sendMessage`).
-   **`knowledgeBase.ts`**: A structured object containing all the information the chatbot is allowed to use. This is used for grounding the model.

## Features

### 1. Draggability

-   **State**: The component uses `position` state (`{x, y}`) to control its location via `style={{ left: ..., top: ... }}`.
-   **Events**:
    -   `onMouseDown`: When the chat head is clicked, it sets an `isDragging` flag to `true` and records the starting mouse coordinates.
    -   `mousemove` (global listener): When dragging, this event calculates the delta from the last position and updates the `position` state. The position is clamped to stay within the window bounds.
    -   `mouseup` (global listener): Sets `isDragging` to `false` and removes the global listeners.
-   **Click vs. Drag**: A `didDrag` ref is used to distinguish between a click (which opens the chat) and a drag. If the mouse moves more than a small threshold, `didDrag` is set to `true`.

### 2. Open/Close State

-   **State**: An `isOpen` boolean state controls whether the chat head or the full chat window is displayed.
-   **Logic**:
    -   If the user performs a click (not a drag) on the chat head, `isOpen` becomes `true`. The component then calculates an ideal position to open the full window so it's fully visible and animates in. The pre-open position of the chat head is saved.
    -   Clicking the "retract" icon in the chat window header sets `isOpen` to `false`. The component then reverts to the saved chat head position.

### 3. Gemini Integration

-   **Initialization**: On initial mount, the `Chatbot` component calls `initializeChat` from `geminiService.ts`.
-   **System Instruction**: `initializeChat` constructs a detailed system prompt using the `knowledgeBase.ts` file. This prompt instructs the model to act as "Nova", a support agent for the app, and strictly limits its knowledge to the provided base. This is a critical grounding technique.
-   **Streaming Conversation**:
    -   When the user sends a message, `sendMessage` is called. This uses the `chat.sendMessageStream()` method from the `@google/genai` SDK.
    -   The component then iterates through the async stream (`for await...of`). With each `chunk` received, it appends the new text to the last message in the `messages` state array. This creates the effect of the AI typing out its response in real-time.
-   **State Management**:
    -   `messages`: An array of `ChatMessage` objects (`{ role: 'user' | 'model', content: string }`) that stores the conversation history.
    -   `isLoading`: A boolean to disable the input field and show a loading indicator while waiting for the model's response.

### 4. Knowledge Grounding

-   **`knowledgeBase.ts`**: This file exports a `KNOWLEDGE_BASE` constant. It's a plain JavaScript object structured with information about the app's name, description, features, and an FAQ.
-   **`getSystemInstruction()` in `geminiService.ts`**: This function is the key to grounding. It programmatically builds a large string from the `KNOWLEDGE_BASE` object and embeds it within a detailed system prompt. This prompt includes strict rules for the AI, such as not breaking character and only using the provided information. This ensures the chatbot remains helpful and on-topic.
