import React, { useState, FormEvent, useRef, useEffect, useCallback } from 'react';
import { generateProfile, connectProfileGeneratorSession } from '../services/geminiService';
import { useTheme } from '../hooks/useTheme';
import type { LiveSession, LiveServerMessage } from '@google/genai';

// --- Audio Utility Functions ---
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}


// --- Icons ---
const IconSparkles = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2z"/></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IconCopy = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>;
const IconRefresh = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
const IconMic = () => <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>;
const IconMicOff = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>;
const IconKeyboard = () => <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 8h.01"/><path d="M12 8h.01"/><path d="M14 8h.01"/><path d="M16 8h.01"/><path d="M18 8h.01"/><path d="M6 8h.01"/><path d="M7 12h.01"/><path d="M9 12h.01"/><path d="M11 12h.01"/><path d="M13 12h.01"/><path d="M15 12h.01"/><path d="M17 12h.01"/><path d="M8 16h.01"/><path d="M10 16h.01"/><path d="M12 16h.01"/><path d="M14 16h.01"/><path d="M16 16h.01"/><rect x="4" y="4" width="18" height="18" rx="2"/></svg>;
const IconArrowLeft = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>;
const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;

interface TranscriptEntry {
    speaker: 'You' | 'AI';
    text: string;
}

interface SuggestedProfile {
    profileName: string;
    description: string;
}

const ProfileGenerator: React.FC = () => {
    const { theme } = useTheme();
    
    // Mode selection state
    const [mode, setMode] = useState<'manual' | 'conversational' | null>(null);

    // Manual mode state
    const [profileName, setProfileName] = useState('');
    const [description, setDescription] = useState('');

    // Final generation state
    const [finalProfileName, setFinalProfileName] = useState('');
    const [generatedJson, setGeneratedJson] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState('');

    // Conversation state
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
    const [suggestedProfile, setSuggestedProfile] = useState<SuggestedProfile | null>(null);
    const sessionPromise = useRef<Promise<LiveSession> | null>(null);
    const mediaStream = useRef<MediaStream | null>(null);
    const audioContext = useRef<AudioContext | null>(null);
    const scriptProcessor = useRef<ScriptProcessorNode | null>(null);

    // Audio playback state
    const outputAudioContext = useRef<AudioContext | null>(null);
    const nextStartTime = useRef(0);
    const sources = useRef(new Set<AudioBufferSourceNode>());
    const transcriptEndRef = useRef<HTMLDivElement>(null);


    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    const handleMessage = useCallback(async (message: LiveServerMessage) => {
        if (message.serverContent) {
            const { inputTranscription, outputTranscription, modelTurn, interrupted } = message.serverContent;
            
            if (inputTranscription) {
                setTranscript(prev => {
                    const last = prev[prev.length - 1];
                    if (last?.speaker === 'You') {
                        last.text = inputTranscription.text;
                        return [...prev];
                    }
                    return [...prev, { speaker: 'You', text: inputTranscription.text }];
                });
            }
            if (outputTranscription) {
                 setTranscript(prev => {
                    const last = prev[prev.length - 1];
                    if (last?.speaker === 'AI') {
                        last.text = outputTranscription.text;
                        return [...prev];
                    }
                    return [...prev, { speaker: 'AI', text: outputTranscription.text }];
                });
            }

            const base64Audio = modelTurn?.parts[0]?.inlineData?.data;
            if (base64Audio) {
                if (!outputAudioContext.current) {
                    outputAudioContext.current = new (window.AudioContext)({ sampleRate: 24000 });
                }
                const ctx = outputAudioContext.current;
                nextStartTime.current = Math.max(nextStartTime.current, ctx.currentTime);
                
                const audioBuffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(ctx.destination);
                source.addEventListener('ended', () => {
                  sources.current.delete(source);
                });
                source.start(nextStartTime.current);
                nextStartTime.current += audioBuffer.duration;
                sources.current.add(source);
            }
            if (interrupted) {
                 for (const source of sources.current.values()) {
                    source.stop();
                    sources.current.delete(source);
                 }
                 nextStartTime.current = 0;
            }
        }

        if (message.toolCall?.functionCalls) {
            for (const fc of message.toolCall.functionCalls) {
                if (fc.name === 'updateProfileDetails') {
                    setSuggestedProfile(fc.args as SuggestedProfile);
                }
            }
        }
    }, []);

    const stopConversation = useCallback(async () => {
        setIsRecording(false);
        if (sessionPromise.current) {
            const session = await sessionPromise.current;
            session.close();
            sessionPromise.current = null;
        }
        if (mediaStream.current) {
            mediaStream.current.getTracks().forEach(track => track.stop());
            mediaStream.current = null;
        }
        if (audioContext.current) {
            await audioContext.current.close();
            audioContext.current = null;
        }
        scriptProcessor.current?.disconnect();
        scriptProcessor.current = null;
    }, []);

    const startConversation = async () => {
        try {
            setError('');
            setIsRecording(true);
            setTranscript([]);
            setSuggestedProfile(null);

            sessionPromise.current = connectProfileGeneratorSession({
                onmessage: handleMessage,
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    setError('A session error occurred. Please try again.');
                    stopConversation();
                },
                onclose: () => {
                    console.log('Session closed.');
                },
            });
            
            audioContext.current = new (window.AudioContext)({ sampleRate: 16000 });
            mediaStream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            const source = audioContext.current.createMediaStreamSource(mediaStream.current);
            scriptProcessor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.current.onaudioprocess = (audioProcessingEvent) => {
                const inputData = audioProcessingEvent.inputBuffer.getChannelData(0);
                const l = inputData.length;
                const int16 = new Int16Array(l);
                for (let i = 0; i < l; i++) {
                    int16[i] = inputData[i] * 32768;
                }
                const pcmBlob = {
                    data: encode(new Uint8Array(int16.buffer)),
                    mimeType: 'audio/pcm;rate=16000',
                };
                if (sessionPromise.current) {
                  sessionPromise.current.then((session) => {
                    session.sendRealtimeInput({ media: pcmBlob });
                  });
                }
            };
            source.connect(scriptProcessor.current);
            scriptProcessor.current.connect(audioContext.current.destination);

        } catch (err) {
            console.error('Failed to start conversation:', err);
            setError('Could not access microphone. Please check your browser permissions.');
            setIsRecording(false);
        }
    };

    const handleToggleConversation = () => {
        if (isRecording) {
            stopConversation();
        } else {
            startConversation();
        }
    };
    
    useEffect(() => {
        // Cleanup on component unmount
        return () => {
            stopConversation();
        };
    }, [stopConversation]);

    const performGeneration = async (name: string, desc: string) => {
        setIsLoading(true);
        setError('');
        setGeneratedJson('');
        setFinalProfileName(name);

        try {
            const response = await generateProfile(name, desc);
            const jsonText = response.text;
            JSON.parse(jsonText); // Validate JSON
            setGeneratedJson(jsonText);
            stopConversation();
        } catch (err) {
            console.error("Profile generation failed:", err);
            setError('Failed to generate profile. The response might not be valid JSON.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleManualSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!profileName.trim() || !description.trim()) {
            setError('Please fill in both the profile name and description.');
            return;
        }
        performGeneration(profileName, description);
    };

    const handleConversationalSubmit = async () => {
        if (!suggestedProfile) return;
        performGeneration(suggestedProfile.profileName, suggestedProfile.description);
    };

    const handleDownload = () => {
        const blob = new Blob([generatedJson], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        const fileName = finalProfileName.trim().toLowerCase().replace(/\s+/g, '_') || 'profile';
        a.download = `${fileName}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(generatedJson).then(() => {
            setCopySuccess('Copied!');
            setTimeout(() => setCopySuccess(''), 2000);
        });
    };
    
    const handleReset = () => {
        setMode(null);
        setGeneratedJson('');
        setSuggestedProfile(null);
        setProfileName('');
        setDescription('');
        setFinalProfileName('');
        setTranscript([]);
        setError('');
        setIsLoading(false);
        stopConversation();
    };

    // --- RENDER LOGIC ---

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center text-center p-8 bg-card/50 rounded-lg border border-border/20">
                <LoadingSpinner />
                <h2 className="text-xl font-semibold mt-4">Generating Profile...</h2>
                <p className="text-muted-foreground">The AI is crafting your configuration file. This may take a moment.</p>
            </div>
        );
    }
    
    if (generatedJson) {
        return (
            <div className="bg-card/50 p-6 sm:p-8 rounded-lg border border-border/20 backdrop-blur-sm animate-[fade-in_0.5s_ease-out]">
                <h2 className="text-2xl font-bold mb-2">Profile Generated Successfully!</h2>
                <p className="text-muted-foreground mb-6">You can now download your profile file or copy its content.</p>
                <div className="flex flex-wrap gap-2 mb-6">
                    <button onClick={handleDownload} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity">
                        <IconDownload /> Download .json
                    </button>
                    <button onClick={handleCopy} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity">
                        <IconCopy /> {copySuccess || 'Copy JSON'}
                    </button>
                     <button onClick={handleReset} className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-destructive/80 text-destructive-foreground hover:bg-destructive transition-colors">
                        <IconRefresh /> Create Another Profile
                    </button>
                </div>
                <div className="bg-background/50 p-4 rounded-md max-h-96 overflow-auto border border-border">
                    <pre className="text-sm whitespace-pre-wrap break-words"><code>{JSON.stringify(JSON.parse(generatedJson), null, 2)}</code></pre>
                </div>
                <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
            </div>
        )
    }

    const renderBackButton = () => (
         <button 
            onClick={() => setMode(null)}
            className="flex items-center gap-2 px-4 py-2 mb-8 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors"
            aria-label="Go back to mode selection"
        >
            <IconArrowLeft />
            <span>Back to selection</span>
        </button>
    );

    if (mode === 'manual') {
        return (
             <div className="max-w-4xl mx-auto">
                {renderBackButton()}
                <div className="bg-card/50 p-6 sm:p-8 rounded-lg border border-border/20 backdrop-blur-sm">
                    <div className="mb-6">
                        <h2 className="text-2xl font-bold tracking-tight">Create Profile Manually</h2>
                        <p className="mt-1 text-muted-foreground">Provide the details for your new AI profile.</p>
                    </div>
                     <form onSubmit={handleManualSubmit} className="space-y-6">
                        <div>
                            <label htmlFor="profileName" className="block text-sm font-medium text-foreground mb-1">
                                Profile Name
                            </label>
                            <input
                                id="profileName"
                                type="text"
                                value={profileName}
                                onChange={(e) => setProfileName(e.target.value)}
                                placeholder="e.g., YouTube Content Generator"
                                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                required
                            />
                        </div>
                        <div>
                            <label htmlFor="description" className="block text-sm font-medium text-foreground mb-1">
                                Description
                            </label>
                            <textarea
                                id="description"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe what you want to achieve with this profile. Include details about your target audience, content style, and goals."
                                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm min-h-[120px] focus:outline-none focus:ring-2 focus:ring-ring"
                                required
                            />
                        </div>
                        {error && <p className="text-sm text-destructive">{error}</p>}
                        <div className="flex justify-end">
                            <button
                                type="submit"
                                className={`inline-flex items-center gap-2 px-6 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background ${theme.primaryGradientClass}`}
                            >
                                <IconSparkles />
                                Generate Profile
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        );
    }

    if (mode === 'conversational') {
        return (
            <div className="max-w-4xl mx-auto">
                {renderBackButton()}
                <div className="bg-card/50 p-6 sm:p-8 rounded-lg border border-border/20 backdrop-blur-sm">
                     <div className="text-center mb-6">
                        <h2 className="text-2xl font-bold tracking-tight">Discuss with AI</h2>
                        <p className="mt-1 text-muted-foreground">Start a voice conversation to generate your profile details.</p>
                    </div>
                    <div className="flex justify-center mb-6">
                        <button
                            onClick={handleToggleConversation}
                            className={`inline-flex items-center gap-2 px-6 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background disabled:opacity-50 disabled:cursor-not-allowed disabled:scale-100 ${theme.primaryGradientClass}`}
                        >
                            {isRecording ? <IconMicOff/> : <IconMic/>}
                            {isRecording ? 'Stop Conversation' : 'Start Conversation'}
                        </button>
                    </div>
                    
                    {error && <p className="text-sm text-destructive text-center mb-4">{error}</p>}
                    
                    <div className="space-y-6">
                        {(transcript.length > 0 || isRecording) && (
                            <div className="bg-background/50 p-4 rounded-md h-64 overflow-y-auto border border-border">
                                {transcript.map((entry, index) => (
                                    <div key={index} className="mb-3">
                                        <p className={`font-bold text-sm ${entry.speaker === 'AI' ? 'text-primary' : ''}`}>{entry.speaker}</p>
                                        <p className="text-foreground">{entry.text}</p>
                                    </div>
                                ))}
                                {isRecording && transcript.length === 0 && (
                                    <p className="text-muted-foreground italic">Listening... Start speaking to the AI assistant.</p>
                                )}
                                <div ref={transcriptEndRef} />
                            </div>
                        )}
                        
                        {suggestedProfile && (
                            <div className="bg-secondary/50 p-6 rounded-lg border border-border/50 animate-[fade-in_0.5s_ease-out]">
                                <h3 className="text-lg font-semibold mb-4">AI Suggestions:</h3>
                                <div className="space-y-4">
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1">Profile Name</label>
                                        <p className="bg-input p-2 rounded-md border border-border">{suggestedProfile.profileName}</p>
                                    </div>
                                    <div>
                                        <label className="block text-sm font-medium text-foreground mb-1">Description</label>
                                        <p className="bg-input p-2 rounded-md border border-border">{suggestedProfile.description}</p>
                                    </div>
                                </div>
                                <div className="flex justify-end mt-6">
                                    <button
                                        onClick={handleConversationalSubmit}
                                        className={`inline-flex items-center gap-2 px-6 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background ${theme.primaryGradientClass}`}
                                    >
                                        <IconSparkles />
                                        Looks Good, Generate Profile!
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
            </div>
        );
    }

    // --- Mode Selection View ---
    return (
         <div className="max-w-4xl mx-auto">
            <div className="text-center mb-12">
                <h2 className="text-3xl font-bold tracking-tight">How would you like to create a new profile?</h2>
                <p className="mt-2 text-lg text-muted-foreground">Choose a method that best suits your workflow.</p>
            </div>
            <div className="grid md:grid-cols-2 gap-8">
                <button
                    onClick={() => setMode('manual')}
                    className="group text-left p-6 bg-card/50 rounded-lg border border-border/20 hover:border-primary/50 hover:bg-card transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
                >
                    <div className={`mb-4 text-primary`}>
                        <IconKeyboard />
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-card-foreground">Create Manually</h3>
                    <p className="text-muted-foreground">Fill out a form with your profile's name and a detailed description of its goals.</p>
                </button>
                <button
                    onClick={() => setMode('conversational')}
                    className="group text-left p-6 bg-card/50 rounded-lg border border-border/20 hover:border-primary/50 hover:bg-card transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background"
                >
                    <div className={`mb-4 text-primary`}>
                        <IconMic />
                    </div>
                    <h3 className="text-xl font-semibold mb-2 text-card-foreground">Discuss with AI</h3>
                    <p className="text-muted-foreground">Engage in a voice conversation and let the AI help you craft the perfect profile details.</p>
                </button>
            </div>
        </div>
    );
};

export default ProfileGenerator;
