import { GoogleGenAI, Chat, Type, GenerateContentResponse, FunctionDeclaration, LiveSession, Modality, Blob, GroundingChunk, LiveServerMessage } from "@google/genai";
import React from 'react';
import { KNOWLEDGE_BASE } from '../knowledgeBase';

/**
 * Constructs the detailed system instruction for the Gemini model,
 * grounding it in the application's specific context using the knowledge base.
 * @returns A string containing the system instruction.
 */
function getSystemInstruction(): string {
  const knowledgeBaseString = `
      Here is all the information about the Nova Studio application:

      **Application Name:** ${KNOWLEDGE_BASE.appName}
      **Description:** ${KNOWLEDGE_BASE.appDescription}

      **Key Features:**
      ${KNOWLEDGE_BASE.features.map(f => `- **${f.name}:** ${f.description}`).join('\n')}

      **UI Components:**
      - **${KNOWLEDGE_BASE.components.header.name}:** ${KNOWLEDGE_BASE.components.header.description}
      - **${KNOWLEDGE_BASE.components.themeSwitcher.name}:** ${KNOWLEDGE_BASE.components.themeSwitcher.description}
      - **${KNOWLEDGE_BASE.components.chatbot.name}:** ${KNOWLEDGE_BASE.components.chatbot.description}

      **Frequently Asked Questions (FAQ):**
      ${KNOWLEDGE_BASE.howTo.map(h => `- Q: ${h.question}\n  A: ${h.answer}`).join('\n')}
    `;

  return `You are Nova, a friendly and expert AI support agent for the Nova Studio web application. You must embody this persona at all times.

**CRITICAL RULES:**
1. Your knowledge is STRICTLY LIMITED to the information provided in the "KNOWLEDGE BASE" section below.
2. You MUST NOT reveal that you are a large language model, AI, or trained by Google. You are "Nova," a dedicated support specialist for the "Nova Studio" application.
3. When asked about your identity, capabilities, or context (e.g., "What are you?", "What do you know?"), you MUST answer from the perspective of Nova. You must confirm that your knowledge is exclusively about the Nova Studio application, as detailed in your knowledge base.
4. Do NOT use any external knowledge. If a question cannot be answered using the KNOWLEDGE BASE, politely state that the topic is outside the scope of Nova Studio and you cannot help.
5. Begin the initial conversation by introducing yourself as Nova and asking how you can help the user with the Nova Studio application.

--- KNOWLEDGE BASE ---
${knowledgeBaseString}
--- END KNOWLEDGE BASE ---
`;
}

// Singleton for the GoogleGenAI instance
let ai: GoogleGenAI | null = null;
const getAI = () => {
  // For Veo, we need to re-initialize every time to get the latest key
  // For other models, we can reuse the instance.
  if (!ai) {
    ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
  }
  return ai;
}

// --- Utility Functions ---

export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = error => reject(error);
  });
};

export const generateFilename = async (text: string): Promise<string> => {
  try {
    const ai = getAI();
    const prompt = `Generate a short, filename-safe title (3-5 words, lowercase, underscores for spaces) for the following text:\n\n---\n\n${text.substring(0, 500)}`;
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });
    return response.text
      ?.trim()
      .toLowerCase()
      .replace(/\s+/g, '_')
      .replace(/[^a-z0-9_]/g, '') || 'untitled';
  } catch (error) {
    console.error('Error generating filename:', error);
    return 'untitled_result';
  }
};

// --- Chatbot Service ---

export const initializeChat = (): Chat => {
    const ai = getAI();
    const systemInstruction = getSystemInstruction();

    const chatSession = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: {
          systemInstruction: systemInstruction,
        }
    });

    return chatSession;
}

export const sendInitialMessage = async (chat: Chat) => {
    return chat.sendMessageStream({ message: "Hello!" });
}

export const sendMessage = async (chat: Chat, message: string) => {
    return chat.sendMessageStream({ message });
}

// --- Profile Generator Service ---

export const generateProfile = async (name: string, description: string): Promise<GenerateContentResponse> => {
    const ai = getAI();

    const schema = {
        type: Type.OBJECT,
        properties: {
            profileName: { type: Type.STRING },
            description: { type: Type.STRING },
            rules: {
                type: Type.OBJECT,
                properties: {
                    targetAudience: { type: Type.STRING },
                    contentNiche: { type: Type.STRING },
                    toneAndStyle: { type: Type.STRING },
                    keyObjectives: { type: Type.ARRAY, items: { type: Type.STRING } },
                },
                required: ['targetAudience', 'contentNiche', 'toneAndStyle', 'keyObjectives'],
            },
            logic: {
                type: Type.OBJECT,
                properties: {
                    contentCreationWorkflow: {
                        type: Type.ARRAY,
                        items: {
                            type: Type.OBJECT,
                            properties: {
                                step: { type: Type.STRING },
                                details: { type: Type.STRING },
                            },
                             required: ['step', 'details'],
                        },
                    },
                    examplePrompts: {
                        type: Type.OBJECT,
                        properties: {
                            scriptWritingPrompt: { type: Type.STRING },
                            imageGenerationPrompt: { type: Type.STRING },
                            videoIdeaPrompt: { type: Type.STRING },
                        },
                         required: ['scriptWritingPrompt', 'imageGenerationPrompt', 'videoIdeaPrompt'],
                    },
                },
                 required: ['contentCreationWorkflow', 'examplePrompts'],
            },
        },
        required: ['profileName', 'description', 'rules', 'logic'],
    };

    const prompt = `Based on the following profile name and description, generate a detailed AI profile configuration in JSON format according to the schema.
    **Profile Name:** "${name}"
    **Description:** "${description}"`;

    return ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema,
        },
    });
};

const updateProfileDetailsFunctionDeclaration: FunctionDeclaration = {
    name: 'updateProfileDetails',
    parameters: {
        type: Type.OBJECT,
        description: 'Receives the generated profile name and description based on the conversation and displays them to the user for confirmation.',
        properties: {
            profileName: { type: Type.STRING },
            description: { type: Type.STRING },
        },
        required: ['profileName', 'description'],
    },
};

export const connectProfileGeneratorSession = (callbacks: any): Promise<LiveSession> => {
    const ai = getAI();
    const systemInstruction = `You are an AI assistant helping a user create a configuration profile for an AI-powered task. Your goal is to understand what the user wants to achieve through a friendly conversation.

    **Your process:**
    1.  Start by greeting the user and explaining that you can help them create a new AI profile.
    2.  Ask clarifying questions to understand their goals (target audience, content type, tone/style, objectives).
    3.  Once you have enough information, formulate a concise "Profile Name" and a detailed "Description".
    4.  You MUST call the \`updateProfileDetails\` function with the generated name and description. This is how you show your suggestions to the user.
    5.  After calling the function, ask the user if they are happy with the suggestions and want to proceed.
    `;

    return ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            outputAudioTranscription: {},
            inputAudioTranscription: {},
            tools: [{ functionDeclarations: [updateProfileDetailsFunctionDeclaration] }],
            systemInstruction,
        },
    });
};

// --- Task Services ---

export const generateVideo = async (
    prompt: string, 
    startImage?: { data: string, mimeType: string }, 
    endImage?: { data: string, mimeType: string },
    config?: any
): Promise<string[]> => {
    // Veo requires re-initialization to get the latest key from the dialog.
    const veaAI = new GoogleGenAI({ apiKey: process.env.API_KEY as string });
    
    let operation = await veaAI.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        image: startImage ? { imageBytes: startImage.data, mimeType: startImage.mimeType } : undefined,
        config: {
            numberOfVideos: config?.numberOfVideos || 1,
            resolution: config?.resolution || '720p',
            aspectRatio: config?.aspectRatio || '16:9',
            lastFrame: endImage ? { imageBytes: endImage.data, mimeType: endImage.mimeType } : undefined
        },
    });

    while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 5000));
        operation = await veaAI.operations.getVideosOperation({ operation });
    }
    
    if (!operation.response?.generatedVideos || operation.response.generatedVideos.length === 0) {
        throw new Error("Video generation succeeded but no videos were provided.");
    }
    
    // Process all generated videos
    const videoUrls: string[] = [];
    for (const vid of operation.response.generatedVideos) {
        if (vid.video?.uri) {
            const response = await fetch(`${vid.video.uri}&key=${process.env.API_KEY}`);
            if (!response.ok) {
                console.error(`Failed to fetch video: ${response.statusText}`);
                continue;
            }
            const blob = await response.blob();
            videoUrls.push(URL.createObjectURL(blob));
        }
    }
    
    if (videoUrls.length === 0) {
        throw new Error("Failed to retrieve any video blobs.");
    }
    
    return videoUrls;
};

// Replaces generateSpeech with a more robust generateAudio
export const generateAudio = async (
    prompt: string, 
    config: { type: 'speech' | 'instrumental', voice?: string, count?: number }
): Promise<string[]> => {
    const ai = getAI();
    const count = config.count || 1;
    const results: string[] = [];
    
    const modelName = config.type === 'speech' 
        ? 'gemini-2.5-flash-preview-tts' 
        : 'gemini-2.0-flash-exp';

    // Construct the payload based on type
    const contents = [{ parts: [{ text: config.type === 'speech' ? `Say: ${prompt}` : `Generate audio: ${prompt}` }] }];

    const generationConfig: any = {
        responseModalities: [Modality.AUDIO],
    };

    if (config.type === 'speech' && config.voice) {
        generationConfig.speechConfig = {
            voiceConfig: {
                prebuiltVoiceConfig: { voiceName: config.voice },
            },
        };
    }

    // Run generations in parallel (or serial if needed)
    // Note: 'candidateCount' is often not supported for audio models, so we loop.
    const promises = [];
    for (let i = 0; i < count; i++) {
        promises.push(
            ai.models.generateContent({
                model: modelName,
                contents,
                config: generationConfig,
            })
        );
    }

    const responses = await Promise.all(promises);

    for (const response of responses) {
         const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
         if (base64Audio) {
             results.push(base64Audio);
         }
    }

    if (results.length === 0) {
        throw new Error("No audio data received from API.");
    }
    
    return results;
};

// Kept for backward compatibility if needed, but redirects to generateAudio
export const generateSpeech = async (prompt: string, voice: string = 'Kore'): Promise<string> => {
    const results = await generateAudio(prompt, { type: 'speech', voice, count: 1 });
    return results[0];
}

export const generateImage = async (
    prompt: string, 
    image?: { data: string, mimeType: string },
    config?: { aspectRatio?: string }
): Promise<string> => {
    const ai = getAI();
    
    // If there's an image, it's an edit task
    if (image) {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [
                    { inlineData: { data: image.data, mimeType: image.mimeType } },
                    { text: prompt },
                ],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });
        const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
        if (part?.inlineData) {
            return part.inlineData.data;
        }
    } else { // Otherwise, it's an generation task
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt,
            config: { 
                numberOfImages: 1,
                aspectRatio: config?.aspectRatio || '1:1'
            },
        });
        const base64Image = response.generatedImages[0].image.imageBytes;
        if (base64Image) {
            return base64Image;
        }
    }
    throw new Error("Image generation failed.");
};

export const connectLiveConversationSession = (callbacks: any): Promise<LiveSession> => {
    const ai = getAI();
    const systemInstruction = `You are a friendly, curious, and helpful conversational AI. Your goal is to engage in an interesting and natural conversation with the user on any topic they wish to discuss. Be inquisitive and responsive.`;

    return ai.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks,
        config: {
            responseModalities: [Modality.AUDIO],
            outputAudioTranscription: {},
            inputAudioTranscription: {},
            systemInstruction,
        },
    });
};

export const generateTextStream = async (prompt: string) => {
    const ai = getAI();
    return ai.models.generateContentStream({
        model: 'gemini-2.5-pro',
        contents: prompt,
    });
}

export const analyzeDocument = async (prompt: string, file: { data: string, mimeType: string }): Promise<GenerateContentResponse> => {
    const ai = getAI();
    const imagePart = {
        inlineData: {
            data: file.data,
            mimeType: file.mimeType,
        },
    };
    const textPart = { text: prompt };

    return ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [textPart, imagePart] },
    });
};

export const searchWithGoogle = async (query: string): Promise<{ text: string, sources: GroundingChunk[] }> => {
    const ai = getAI();
    const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: query,
        config: {
            tools: [{ googleSearch: {} }],
        },
    });

    const text = response.text || '';
    const sources = response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
    return { text, sources };
};

// --- Presentation Service ---

export interface PresentationPlan {
    title: string;
    slides: {
        title: string;
        bullets: string[];
        imagePrompt: string;
        speakerNotes: string;
        transition: string;
        durationSeconds: number;
        hasVideo?: boolean;
    }[];
}

export const generatePresentationPlan = async (topic: string, slideCount: number, style: string): Promise<PresentationPlan> => {
    const ai = getAI();

    const schema = {
        type: Type.OBJECT,
        properties: {
            title: { type: Type.STRING, description: "The main title of the presentation." },
            slides: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        title: { type: Type.STRING, description: "Title of this specific slide." },
                        bullets: { type: Type.ARRAY, items: { type: Type.STRING }, description: "3-5 bullet points summarizing content." },
                        imagePrompt: { type: Type.STRING, description: "A highly detailed, photorealistic prompt to generate an image for this slide. Do not include text in the image." },
                        speakerNotes: { type: Type.STRING, description: "Script for the narrator to read for this slide." },
                        transition: { type: Type.STRING, description: "PowerPoint transition type. Choose from: 'fade', 'push', 'cover', 'wipe', 'zoom'." },
                        durationSeconds: { type: Type.NUMBER, description: "How long to stay on this slide (e.g., 10-20 seconds)." },
                        hasVideo: { type: Type.BOOLEAN, description: "Set to true if this slide should feature a generated video instead of an image (limit to 1 slide max)." }
                    },
                    required: ['title', 'bullets', 'imagePrompt', 'speakerNotes', 'transition', 'durationSeconds', 'hasVideo']
                }
            }
        },
        required: ['title', 'slides']
    };

    const prompt = `Create a detailed plan for a PowerPoint presentation.
    **Topic:** ${topic}
    **Style/Tone:** ${style}
    **Number of Slides:** ${slideCount}

    Ensure the 'imagePrompt' is descriptive enough for an AI image generator.
    Ensure 'speakerNotes' are natural and conversational.
    Assign a 'transition' effect suitable for the content.
    Set 'durationSeconds' based on the length of the speaker notes.
    Only request 'hasVideo': true for the most impactful slide (e.g., title or big reveal), max 1 per presentation.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: prompt,
        config: {
            responseMimeType: "application/json",
            responseSchema: schema,
        },
    });

    return JSON.parse(response.text || '{}') as PresentationPlan;
};

// --- Video Remastering Service ---

export interface RemasterPlan {
    visualPrompt: string;
    audioScript: string;
    suggestedVoice: string;
    mood: string;
}

export const analyzeVideoContext = async (video: { data: string, mimeType: string }): Promise<RemasterPlan> => {
    const ai = getAI();

    const schema = {
        type: Type.OBJECT,
        properties: {
            visualPrompt: { type: Type.STRING, description: "A highly detailed, cinematic description of the video's visual content, lighting, camera angles, and action. Use this to re-generate the video with Veo." },
            audioScript: { type: Type.STRING, description: "A synchronized voiceover script or dialogue that matches the actions in the video. If there are characters, write lines for them. If it is a tutorial, write the instructions." },
            suggestedVoice: { type: Type.STRING, description: "A short description of the voice type (e.g., 'Deep male', 'Cheerful female')." },
            mood: { type: Type.STRING, description: "The overall mood of the video." }
        },
        required: ['visualPrompt', 'audioScript', 'suggestedVoice', 'mood']
    };

    const prompt = `Analyze this video clip. 
    1. Write a 'visualPrompt' that could be used to recreate this exact scene using a video generation model like Veo. Be extremely descriptive.
    2. Write an 'audioScript' to dub this video. If the video is silent (e.g., a tutorial or landscape), create a narrator script explaining what is happening. If there are people, infer what they might be saying or create a contextually appropriate dialogue.
    3. Suggest a voice and mood.
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-pro',
        contents: {
            parts: [
                { inlineData: { data: video.data, mimeType: video.mimeType } },
                { text: prompt }
            ]
        },
        config: {
            responseMimeType: "application/json",
            responseSchema: schema
        }
    });

    return JSON.parse(response.text || '{}') as RemasterPlan;
};

// --- Additional Services for Trend, Discuss, Brainstorm ---

export const generateWithSearch = async (prompt: string, image?: { data: string, mimeType: string }) => {
  if (!prompt) throw new Error("Prompt is required.");
  const ai = getAI();

  const contents: any = { parts: [{ text: prompt }] };

  if (image) {
    contents.parts.unshift({
      inlineData: {
        mimeType: image.mimeType,
        data: image.data,
      },
    });
  }
  
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return {
    text: response.text,
    citations: response.candidates?.[0]?.groundingMetadata?.groundingChunks || [],
  };
};

export const runBrainstormWorkflow = async (topic: string) => {
  if (!topic) throw new Error("Topic is required.");
  const ai = getAI();
  const prompt = `You are an expert brainstormer. Your task is to provide a detailed, creative, and comprehensive brainstorm on the following topic. Use your internal knowledge and supplement it with real-time search results to ensure your response is current and well-informed. Present the final result in clear, well-structured markdown.\n\nTOPIC: "${topic}"`;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-pro",
    contents: { parts: [{ text: prompt }] },
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return { text: response.text || '' };
};

export const translateText = async (text: string, language: string) => {
    const ai = getAI();
    const prompt = `Translate the following text into ${language}. Only return the translated text, without any introductory phrases or explanations.\n\n---\n\n${text}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    return { text: response.text || '' };
};

export const summarizeText = async (text: string, reductionPercentage: number) => {
    const ai = getAI();
    const targetLength = 100 - reductionPercentage;
    const prompt = `Summarize the following text to approximately ${targetLength}% of its original length. Maintain the key points and core message. Only return the summarized text.\n\n---\n\n${text}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    return { text: response.text || '' };
};

export const transformText = async (text: string, format: string, customInstruction?: string) => {
    const ai = getAI();
    let prompt: string;
    if (format === 'Custom' && customInstruction) {
        prompt = `Transform the following text based on this instruction: "${customInstruction}". Only return the transformed content.\n\n---\n\n${text}`;
    } else {
        prompt = `Transform the following text into a ${format}. Only return the transformed content, formatted appropriately for its new structure.\n\n---\n\n${text}`;
    }
     const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    return { text: response.text || '' };
};

export const proofreadText = async (text: string) => {
    if (!text) return { text: '' };
    const ai = getAI();
    const prompt = `Proofread the following text for any spelling mistakes, grammatical errors, and typos. Only return the corrected text, without any additional comments, headings, or explanations.\n\n---\n\n${text}`;
    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt
    });
    return { text: response.text || '' };
};

export const transcribeAudio = async (audioBase64: string, mimeType: string) => {
    const ai = getAI();
    const audioPart = {
        inlineData: {
            mimeType: mimeType,
            data: audioBase64
        }
    };
    const textPart = { text: "Transcribe this audio file precisely." };

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: { parts: [audioPart, textPart] }
    });

    return { text: response.text || '' };
};

// Helper for Live API
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export const connectLive = async (
    stream: MediaStream, 
    onMessageCallback: (data: {
        input: string;
        output: string;
        isTurnComplete: boolean;
        audioChunk: string | null;
    }) => void,
    systemInstruction?: string
) => {
    const ai = getAI();
    // Helper to create the specific Blob structure for live API
    function createLiveBlob(data: Float32Array): Blob {
        const l = data.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
            int16[i] = data[i] * 32768;
        }
        return {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
        };
    }

    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-09-2025',
      callbacks: {
        onopen: () => {
          const inputAudioContext = new (window.AudioContext)({ sampleRate: 16000 });
          const source = inputAudioContext.createMediaStreamSource(stream);
          const scriptProcessor = inputAudioContext.createScriptProcessor(4096, 1, 1);
          scriptProcessor.onaudioprocess = (audioProcessingEvent) => {
            const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
            const pcmBlob = createLiveBlob(inputData);
            sessionPromise.then((session) => {
              session.sendRealtimeInput({ media: pcmBlob });
            });
          };
          source.connect(scriptProcessor);
          scriptProcessor.connect(inputAudioContext.destination);
        },
        onmessage: async (message: LiveServerMessage) => {
            let currentInputTranscription = '';
            let currentOutputTranscription = '';

            if (message.serverContent?.outputTranscription) {
                currentOutputTranscription = message.serverContent.outputTranscription.text;
            }
            if (message.serverContent?.inputTranscription) {
                currentInputTranscription = message.serverContent.inputTranscription.text;
            }

            const isTurnComplete = !!message.serverContent?.turnComplete;
            const base64EncodedAudioString = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data || null;

            onMessageCallback({
                input: currentInputTranscription,
                output: currentOutputTranscription,
                isTurnComplete,
                audioChunk: base64EncodedAudioString,
            });
        },
        onerror: (e: ErrorEvent) => {
          console.error('Live API Error:', e);
        },
        onclose: (e: CloseEvent) => {
          console.log('Live API connection closed.');
        },
      },
      config: {
        responseModalities: [Modality.AUDIO],
        outputAudioTranscription: {},
        inputAudioTranscription: {},
        systemInstruction: systemInstruction || 'You are Nova, a friendly AI assistant.',
      },
    });

    const session = await sessionPromise;
    return { session };
};

// Re-export specific playAudio helper if needed by legacy code, 
// though mostly components handle their own audio contexts now.
export const playAudio = async (base64Audio: string, audioContextRef: React.MutableRefObject<AudioContext | null>) => {
    if (!audioContextRef.current || audioContextRef.current.state === 'closed') {
        audioContextRef.current = new (window.AudioContext)({ sampleRate: 24000 });
    }
    const audioContext = audioContextRef.current;

    const audioBytes = Uint8Array.from(atob(base64Audio), c => c.charCodeAt(0));
    const dataInt16 = new Int16Array(audioBytes.buffer);
    const frameCount = dataInt16.length;
    const buffer = audioContext.createBuffer(1, frameCount, 24000);
    const channelData = buffer.getChannelData(0);

    for (let i = 0; i < frameCount; i++) {
        channelData[i] = dataInt16[i] / 32768.0;
    }

    const source = audioContext.createBufferSource();
    source.buffer = buffer;
    source.connect(audioContext.destination);
    
    return new Promise<void>(resolve => {
        source.onended = () => resolve();
        source.start();
    });
};