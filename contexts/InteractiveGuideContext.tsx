import React, { createContext, useState, ReactNode, useRef, useEffect } from 'react';
import * as GeminiService from '../services/geminiService';

// Define the structure for each guide step
interface GuideStep {
    id: string;
    text: string;
    targetElementId?: string; // The ID of the element to highlight
    awaits?: 'change' | 'input' | 'click' | 'none'; // What user action to wait for
}

// Map guide modules to Task IDs in TasksPage
const guideContent: Record<string, GuideStep[]> = {
    trend: [
        {
            id: 'welcome',
            text: `Greetings welcome to Nova Studio, my name is Nova, and I will guide you on how to use our AI Powered productivity studio. We are starting with the Trend Module. Here, you can discover, analyze, and extract intelligence from current trends.`,
            awaits: 'none',
        },
        {
            id: 'module-load-and-intro',
            text: "To begin, please select a specific task from the dropdown menu.",
            targetElementId: 'trend-task-select',
            awaits: 'change',
        },
        {
            id: 'enter-prompt',
            text: "Excellent choice. Now, type a prompt related to your selected task. For example, 'What are the latest advancements in AI?' You can also upload an image to make your prompt multimodal.",
            targetElementId: 'trend-prompt-textarea',
            awaits: 'input',
        },
        {
            id: 'generate',
            text: "All set. Now, click the 'Generate' button and let Gemini find the latest information for you.",
            targetElementId: 'trend-generate-button',
            awaits: 'click',
        },
        {
            id: 'results',
            text: "Great work! Your results are ready. You can explore the generated content, check the sources, and use the download options.",
            targetElementId: 'trend-result-card',
            awaits: 'none',
        }
    ],
    discuss: [
         {
            id: 'discuss-dashboard-welcome',
            text: "This is the 'Discuss with AI' module. It's a powerful workspace where you can write, paste, or load text and even transcribe audio files.",
            targetElementId: 'discuss-editor',
            awaits: 'input',
        },
        {
            id: 'discuss-dashboard-load',
            text: "Use the toolbar buttons to load a text file or transcribe an audio file directly into the editor.",
            targetElementId: 'discuss-load-text-button',
            awaits: 'none',
        },
        {
            id: 'discuss-dashboard-start-convo',
            text: "Ready to talk it over? Click 'Start Conversation' to begin a live voice chat with me about the content in the editor.",
            targetElementId: 'discuss-start-convo-button',
            awaits: 'click',
        }
    ],
    brainstorm: [
        {
            id: 'brainstorm-welcome',
            text: "Welcome to 'Brainstorm (Fly Mode)'! This is your creative launchpad. Just give me a topic, and I'll perform a multi-step analysis and research process.",
            targetElementId: 'brainstorm-topic-textarea',
            awaits: 'input',
        },
        {
            id: 'brainstorm-start',
            text: "Perfect. Now, click 'Start Brainstorming' to kick off the workflow.",
            targetElementId: 'brainstorm-start-button',
            awaits: 'click',
        },
        {
            id: 'brainstorm-results',
            text: "And here we are! The brainstorm is complete. Take a look at the generated content and use the action buttons to transform it.",
            targetElementId: 'brainstorm-result-card',
            awaits: 'none',
        }
    ]
};

const moduleOrder = ['trend', 'discuss', 'brainstorm'];
const moduleNames: Record<string, string> = {
    trend: "Trend Module",
    discuss: "Discuss with AI",
    brainstorm: "Brainstorm (Fly Mode)"
};

export interface InteractiveGuideState {
    isGuideOpen: boolean;
    isGuideActive: boolean; // playing vs paused
    isLoadingSpeech: boolean;
    currentModuleKey: string;
    currentStepIndex: number;
    currentStep: GuideStep | null;
    moduleOrder: string[];
    moduleNames: Record<string, string>;
    
    openGuide: () => void;
    closeGuide: () => void;
    togglePlayPause: () => void;
    
    nextStep: () => void;
    prevStep: () => void;
    
    transitionToModule: (moduleKey: string) => void;
    notifyAction: (elementId: string, actionType: 'change' | 'input' | 'click') => void;
}

export const InteractiveGuideContext = createContext<InteractiveGuideState | undefined>(undefined);

export const InteractiveGuideProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [isGuideOpen, setIsGuideOpen] = useState(false);
    const [isGuideActive, setIsGuideActive] = useState(false);
    const [isLoadingSpeech, setIsLoadingSpeech] = useState(false);
    const [currentModuleIndex, setCurrentModuleIndex] = useState(0);
    const [currentStepIndex, setCurrentStepIndex] = useState(0);

    const isClosedRef = useRef(true);
    const audioContextRef = useRef<AudioContext | null>(null);
    const audioQueueRef = useRef<string[]>([]);
    const isPlayingRef = useRef(false);

    const currentModuleKey = moduleOrder[currentModuleIndex];
    const currentStep = guideContent[currentModuleKey]?.[currentStepIndex] || null;

    const playNextInQueue = async () => {
        if (isPlayingRef.current || audioQueueRef.current.length === 0) {
            setIsLoadingSpeech(false);
            return;
        }
         if (isClosedRef.current) {
            audioQueueRef.current = [];
            setIsLoadingSpeech(false);
            return;
        }
        isPlayingRef.current = true;
        setIsLoadingSpeech(false);
        const base64Audio = audioQueueRef.current.shift();
        if (base64Audio) {
            await GeminiService.playAudio(base64Audio, audioContextRef);
        }
        isPlayingRef.current = false;
        playNextInQueue();
    };
    
    const speak = async (text: string) => {
        if (!isGuideActive || isClosedRef.current) return;
    
        const splitTextIntoChunks = (text: string, maxLength = 300): string[] => {
            const sentences = text.match(/[^.!?\n]+[.!?\n]*/g) || [];
            if (sentences.length === 0 && text.trim()) return [text.trim()];
            const chunks: string[] = [];
            let currentChunk = "";
            for (const sentence of sentences) {
                const trimmedSentence = sentence.trim();
                if (!trimmedSentence) continue;
                if ((currentChunk + ' ' + trimmedSentence).length > maxLength && currentChunk) {
                    chunks.push(currentChunk);
                    currentChunk = trimmedSentence;
                } else {
                    currentChunk = currentChunk ? `${currentChunk} ${trimmedSentence}` : trimmedSentence;
                }
            }
            if (currentChunk) chunks.push(currentChunk);
            return chunks;
        };
    
        const textChunks = splitTextIntoChunks(text);
        if (textChunks.length === 0) return;
    
        setIsLoadingSpeech(true);
        try {
            for (const chunk of textChunks) {
                if (isClosedRef.current) {
                    audioQueueRef.current = [];
                    break;
                }
                const base64Audio = await GeminiService.generateSpeech(chunk);
                 if (isClosedRef.current) {
                    audioQueueRef.current = [];
                    break;
                }
                audioQueueRef.current.push(base64Audio);
                playNextInQueue();
            }
        } catch (error) {
            console.error("Speech generation failed:", error);
            audioQueueRef.current = [];
            setIsLoadingSpeech(false);
        }
    };
    
    useEffect(() => {
        if (isGuideOpen && currentStep && isGuideActive) {
            speak(currentStep.text);
        }
    }, [isGuideOpen, currentStep?.id, isGuideActive]);


    const openGuide = () => {
        isClosedRef.current = false;
        setIsGuideOpen(true);
        setIsGuideActive(true);
        setCurrentModuleIndex(0);
        setCurrentStepIndex(0);
    };

    const closeGuide = () => {
        isClosedRef.current = true;
        setIsGuideOpen(false);
        setIsGuideActive(false);
        audioQueueRef.current = [];
        isPlayingRef.current = false;
        audioContextRef.current?.close().then(() => audioContextRef.current = null);
    };
    
    const togglePlayPause = () => {
        setIsGuideActive(prev => !prev);
    };

    const advanceStep = (direction: 1 | -1) => {
        const newStepIndex = currentStepIndex + direction;
        const currentModuleSteps = guideContent[currentModuleKey];

        if (newStepIndex >= 0 && newStepIndex < currentModuleSteps.length) {
            setCurrentStepIndex(newStepIndex);
        }
    };

    const nextStep = () => advanceStep(1);
    const prevStep = () => advanceStep(-1);

    const transitionToModule = (moduleKey: string) => {
        if (!isGuideOpen) return;
        const newModuleIndex = moduleOrder.indexOf(moduleKey);
        if (newModuleIndex > -1) {
            setCurrentModuleIndex(newModuleIndex);
            setCurrentStepIndex(0);
        }
    };

    const notifyAction = (elementId: string, actionType: 'change' | 'input' | 'click') => {
        if (!isGuideOpen || !currentStep || !isGuideActive) return;
        
        if (currentStep.targetElementId === elementId && currentStep.awaits === actionType) {
            setTimeout(() => {
                nextStep();
            }, 500);
        }
    };

    const value = {
        isGuideOpen,
        isGuideActive,
        isLoadingSpeech,
        currentModuleKey,
        currentStepIndex,
        currentStep,
        moduleOrder,
        moduleNames,
        openGuide,
        closeGuide,
        togglePlayPause,
        nextStep,
        prevStep,
        transitionToModule,
        notifyAction,
    };

    return (
        <InteractiveGuideContext.Provider value={value}>
            {children}
        </InteractiveGuideContext.Provider>
    );
};