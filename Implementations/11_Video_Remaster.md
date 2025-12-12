# 11. Video Remastering & Dubbing Implementation

This document describes the "Video Remastering & Dubbing Studio," a multimodal module that leverages Gemini's visual and audio understanding capabilities to recreate and dub video content.

## Overview

The Video Remastering module allows users to upload an existing video and process it through a pipeline of AI models to achieve two main goals:
1.  **Visual Recreation**: Using Veo to generate a new video that matches the visual context of the original but is fully AI-generated (e.g., changing the style or ensuring high fidelity).
2.  **Audio Dubbing**: Using Gemini 2.5 Pro to understand the context and Gemini TTS to generate a synchronized voiceover or dialogue track.

## Architecture

-   **Component**: `components/tasks/VideoRemaster.tsx`
-   **Service**: `services/geminiService.ts` (specifically `analyzeVideoContext`)
-   **Models**: 
    -   `gemini-2.5-pro` (Analysis/Scripting)
    -   `veo-3.1-fast-generate-preview` (Visual Generation)
    -   `gemini-2.5-flash-preview-tts` (Audio Generation)

## Workflow

### 1. Ingest (Upload)
-   The user uploads a video file.
-   The file is read as a Data URL (Base64) to be displayed in the UI and sent to the API.

### 2. Analysis
-   **Function**: `analyzeVideoContext`
-   **Process**: 
    -   The video data is sent to `gemini-2.5-pro` with a prompt asking for a JSON response.
    -   The model analyzes the visual content and audio (if present).
-   **Output Schema**:
    -   `visualPrompt`: A detailed description suitable for Veo.
    -   `audioScript`: A transcript or new script for the narration.
    -   `suggestedVoice`: A recommendation for the TTS voice.
    -   `mood`: The overall tone of the video.

### 3. Production
-   The user configures the production settings:
    -   **Recreate Visuals**: Toggle. If on, calls Veo using the `visualPrompt`. If off, uses the original video.
    -   **Generate Audio**: Toggle. If on, calls Gemini TTS using the `audioScript` and selected voice.
-   **Parallel Execution**: Both API calls (Veo and TTS) run in parallel to minimize wait time.

### 4. Studio (Playback)
-   **Synchronization**: The module features a custom "Studio Player" that overlays a `<video>` element and an `<audio>` element.
-   **Controls**:
    -   Play/Pause: Triggers both elements simultaneously.
    -   Seek: Updates `currentTime` on both elements to keep them in sync.
-   **Download**: Users can download the generated video track (MP4) and audio track (MP3) separately.

## Technical Considerations

-   **Client-Side Sync**: Merging audio and video into a single file in the browser is resource-intensive and often requires `SharedArrayBuffer` (which needs specific server headers). To ensure compatibility across all hosting environments, this module uses "Soft Sync"—playing separate elements together—and offers separate downloads.
-   **Context Limit**: The analysis step uses Gemini 2.5 Pro, which has a large context window capable of understanding short-to-medium length videos. For extremely long videos, the file would need to be chunked or uploaded via the File API (which requires a backend proxy for security in some cases). The current implementation uses Base64 inline data, suitable for typical "short clip" use cases.