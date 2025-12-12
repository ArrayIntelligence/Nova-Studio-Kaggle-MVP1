# 5. AI Task Modules Implementation

This document provides an overview of the individual AI task modules available in the Task Collection.

## Common Architecture

Each task module follows a consistent pattern:

-   **Entry Point**: A React component (e.g., `VideoGenerator.tsx`) that is referenced in the `TASKS` array in `TasksPage.tsx`.
-   **Container**: Each task component is wrapped by `TaskContainer.tsx`. This provides a consistent layout with a title, description, and a "Back to All Tasks" button.
-   **Service Layer**: All communication with the Gemini API is handled through functions in `services/geminiService.ts`. The UI components are responsible for collecting user input and displaying results, not for direct API interaction.
-   **State Management**: Each module manages its own state for user inputs, loading status, errors, and generated results.

---

## Task Module Details

### 1. Video Generator (`tasks/VideoGenerator.tsx`)

-   **Model**: `veo-3.1-fast-generate-preview`
-   **Features**:
    -   **API Key Selection**: Veo models require a user-selected API key with billing enabled. The component uses `window.aistudio.hasSelectedApiKey()` and `window.aistudio.openSelectKey()` to manage this flow. It also handles "entity not found" errors by re-prompting for a key.
    -   **Inputs**: Accepts a text prompt and an optional starting image.
    -   **Configuration**: Allows user to select aspect ratio (`16:9`, `9:16`) and resolution (`720p`, `1080p`).
    -   **Polling**: The `generateVideo` service function polls the long-running operation status until the video is ready.
    -   **Output**: Displays the generated video in an HTML `<video>` tag and provides a download link.

### 2. Audio Generator (`tasks/AudioGenerator.tsx`)

-   **Model**: `gemini-2.5-flash-preview-tts`
-   **Features**:
    -   **Inputs**: Accepts a text prompt for speech synthesis.
    -   **Configuration**: Provides a dropdown to select from a list of pre-built voices (e.g., 'Kore', 'Puck').
    -   **Output**: The `generateSpeech` service returns base64-encoded audio data. The component converts this into a Blob and creates an object URL to be used as the `src` for an HTML `<audio>` element.

### 3. Image Generator (`tasks/ImageGenerator.tsx`)

-   **Models**: `imagen-4.0-generate-001` (generation), `gemini-2.5-flash-image` (editing).
-   **Features**:
    -   **Dual Mode**: The logic adapts based on whether a starting image is provided.
        -   **No Image**: Performs generation with Imagen.
        -   **With Image**: Performs an image edit with the Gemini Flash Image model.
    -   **Inputs**: A text prompt is required. An optional image can be uploaded for editing.
    -   **Output**: Displays the generated image in an `<img>` tag (using a `data:image/png;base64,...` source) and provides a download link.

### 4. Live Conversation (`tasks/LiveConversation.tsx`)

-   **Model**: `gemini-2.5-flash-native-audio-preview-09-2025`
-   **Features**:
    -   **Real-time Audio**: Uses the Gemini Live API (`ai.live.connect`).
    -   **Microphone Handling**: Uses `navigator.mediaDevices.getUserMedia` to capture audio and an `AudioContext` with a `ScriptProcessorNode` to stream PCM audio data to the model.
    -   **Audio Playback**: Receives audio chunks from the model, decodes them, and schedules them for gapless playback using a second `AudioContext`.
    -   **Transcription**: Enables both input and output audio transcription and displays the conversation in a chat-like interface.

### 5. Creative Writer (`tasks/CreativeWriter.tsx`)

-   **Model**: `gemini-2.5-pro`
-   **Features**:
    -   **Streaming Text**: Uses `ai.models.generateContentStream`.
    -   **Inputs**: A textarea for a detailed writing prompt.
    -   **Output**: Appends text chunks to the state as they arrive, creating a real-time "typing" effect in the output area. Provides a copy button for the final text.

### 6. Document Analyzer (`tasks/DocumentAnalyzer.tsx`)

-   **Model**: `gemini-2.5-flash`
-   **Features**:
    -   **Multi-modal Input**: Accepts a file upload (image, txt, md) and a text prompt.
    -   **File Handling**: Reads the uploaded file into a base64 string to be sent to the API.
    -   **Output**: Displays the text response from the model, which contains the analysis based on the file and prompt.

### 7. Text Tools (`tasks/TextTools.tsx`)

-   **Model**: `gemini-2.5-pro`
-   **Features**:
    -   **Multi-Tool UI**: Uses a simple tab-like navigation to switch between "Proofread", "Translate", and "Summarize" modes.
    -   **Dynamic Prompting**: Constructs a specific prompt based on the active tool and user input (e.g., adding "Translate the following text from English to Spanish...").
    -   **Contextual UI**: The "Translate" tool shows additional dropdowns for selecting source and target languages.
    -   **Output**: Displays the processed text in a separate output box with a copy button.
