# 7. Profile Generator Implementation

This document outlines the "Profile Generator" module, a sophisticated tool for creating structured AI profile configurations.

## Overview

The Profile Generator helps users create the `.json` profile files that can be used in the "Upload Profiles" runner. It offers two distinct modes of creation: a manual form-based approach and an AI-assisted conversational approach.

## Core Component: `ProfileGenerator.tsx`

This single component manages the entire state and UI for the generator, including mode selection, inputs, API interactions, and results display.

---

### Mode 1: Manual Creation

This is a straightforward, form-based method.

#### Workflow

1.  **Input**: The user is presented with two fields: "Profile Name" and "Description".
2.  **Submission**: The user fills out the form and clicks "Generate Profile".
3.  **API Call**: The `performGeneration` function is called, which in turn calls `generateProfile` from `services/geminiService.ts`.
4.  **Structured Output**: The `generateProfile` service function is specifically configured to return a JSON object. It does this by:
    -   Using a powerful model (`gemini-2.5-pro`).
    -   Providing a detailed `responseSchema` that defines the exact structure of the expected JSON (properties, types, required fields).
    -   Setting `responseMimeType: "application/json"`.
    This forces the model to generate a valid JSON string that conforms to the schema.
5.  **Display**: The `ProfileGenerator` component receives the JSON string, validates it, and then displays it in a formatted `<pre>` block. It also provides "Download" and "Copy" buttons.

---

### Mode 2: Conversational Creation

This mode uses the Gemini Live API with function calling to create a more interactive and guided experience.

#### Workflow

1.  **Initiation**: The user clicks "Start Conversation". This calls `startConversation`.
2.  **Live Session**:
    -   `connectProfileGeneratorSession` from the service layer is called. This establishes a real-time, bidirectional audio stream with the `gemini-2.5-flash-native-audio-preview-09-2025` model.
    -   The session is configured with a specific system instruction that guides the AI to ask questions and formulate a profile name and description.
    -   Crucially, it's also configured with a `tool`—the `updateProfileDetailsFunctionDeclaration`.
3.  **Conversation**:
    -   The user speaks to the AI. The component captures microphone audio, encodes it, and streams it to the model.
    -   The model's audio response is streamed back, decoded, and played in real-time.
    -   Input and output transcriptions are displayed on the screen.
4.  **Function Calling**:
    -   Based on the conversation, the AI (as instructed by its system prompt) will decide it has enough information to suggest a profile name and description.
    -   Instead of just saying them, it will return a `toolCall` message, specifically a `functionCall` for `updateProfileDetails` with `args` containing the `profileName` and `description`.
5.  **UI Update**: The `onmessage` callback in the component detects this function call and updates the `suggestedProfile` state. This causes the suggested name and description to appear in a dedicated panel in the UI.
6.  **Final Generation**: The user reviews the AI's suggestions. If they are satisfied, they click "Looks Good, Generate Profile!". This triggers the same `performGeneration` function as the manual mode, but uses the AI-suggested name and description as input. The final, fully-structured JSON is then generated and displayed.
