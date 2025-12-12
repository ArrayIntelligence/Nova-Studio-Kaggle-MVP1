# 10. Presentation Generator Implementation

This document details the "Create Presentation" module, which allows users to generate comprehensive PowerPoint (`.pptx`) decks using AI.

## Overview

The Presentation Generator acts as a robust wizard that guides users through creating a slide deck. It uses Gemini to plan the content structure, Imagen to generate visuals, Veo to generate video (optional), and the TTS model for narration. Finally, it uses `PptxGenJS` to assemble these assets into a downloadable file.

## Architecture

-   **Component**: `components/tasks/PresentationGenerator.tsx`
-   **Service**: `services/geminiService.ts` (specifically `generatePresentationPlan`)
-   **Library**: `PptxGenJS` (injected via CDN in `index.html`)

## Workflow Stages

### 1. Configuration (`config`)
-   Users input the topic (e.g., "History of Jazz"), select a tone/style, and choose the number of slides (3-10).
-   **Video Option**: A checkbox allows users to enable/disable Veo video generation. It includes a warning about generation time (~1 min/video).

### 2. Planning (`planning`)
-   The app calls `generatePresentationPlan` in the service layer.
-   **Model**: `gemini-2.5-pro`
-   **Schema**: The service enforces a strict JSON schema that requires:
    -   Slide Titles
    -   Bullet points (array)
    -   **Visual Prompts**: Highly detailed image prompts optimized for Imagen.
    -   **Speaker Notes**: Conversational scripts for TTS.
    -   **Transitions**: Standard PowerPoint transitions (fade, push, etc.).
    -   **Durations**: Timing suggestions.
-   The user reviews this plan in the UI.

### 3. Asset Generation (`generating`)
-   The app iterates through the generated plan (client-side loop).
-   **Parallel/Sequential Logic**:
    -   **Visuals**:
        -   If `hasVideo` is true (and enabled by user), calls `generateVideo` (Veo). If Veo fails, it falls back to Image generation.
        -   Otherwise, calls `generateImage` (Imagen).
    -   **Audio**: Calls `generateSpeech` (TTS) using the speaker notes.
-   **Progress Log**: A real-time log updates the user on which asset is currently being created (e.g., "Generating Image for Slide 2...").

### 4. Assembly & Download (`done`)
-   Once all assets are fetched (Base64 for images/audio, Blob for video), the `handleDownloadPPTX` function is enabled.
-   It initializes `new PptxGenJS()`.
-   It maps the plan to slides:
    -   Adds Title and Bullets.
    -   Adds Media (Image or Video) to the right side of the layout.
    -   Adds Audio as a hidden, auto-playing media element.
    -   Sets Slide Transitions based on the AI plan.
    -   Sets Speaker Notes metadata.
-   Triggers a browser download of the `.pptx` file.

## Key Technical Decisions

-   **PptxGenJS via CDN**: Used because the library is large and sometimes complex to bundle in certain build environments. It is accessed via `window.PptxGenJS`.
-   **Video Handling**: Since Veo returns a remote URI, we fetch the blob client-side and convert it to Base64/Blob for embedding. This ensures the PPTX is self-contained and doesn't rely on external links.
-   **Fallback Strategy**: If video generation fails (common with strict quotas or timeouts), the system gracefully downgrades to image generation so the user still gets a complete presentation.
