
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { connectLiveConversationSession } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import type { LiveSession, LiveServerMessage } from '@google/genai';

// --- Audio Utility Functions (reused logic) ---
function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) { binary += String.fromCharCode(bytes[i]); }
  return btoa(binary);
}
function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) { bytes[i] = binaryString.charCodeAt(i); }
  return bytes;
}
async function decodeAudioData(data: Uint8Array, ctx: AudioContext): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

// --- Icons ---
const IconMic = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>;
const IconMicOff = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="1" y1="1" x2="23" y2="23"></line><path d="M9 9v3a3 3 0 0 0 5.12 2.12M15 9.34V4a3 3 0 0 0-5.94-.6"></path><path d="M17 16.95A7 7 0 0 1 5 12v-2m14 0v2a7 7 0 0 1-.11 1.23"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>;

interface TranscriptEntry {
    speaker: 'You' | 'AI';
    text: string;
}

const LiveConversation: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const [isRecording, setIsRecording] = useState(false);
    const [transcript, setTranscript] = useState<TranscriptEntry[]>([]);
    const [error, setError] = useState('');

    const sessionPromise = useRef<Promise<LiveSession> | null>(null);
    const mediaStream = useRef<MediaStream | null>(null);
    const audioContext = useRef<AudioContext | null>(null);
    const scriptProcessor = useRef<ScriptProcessorNode | null>(null);

    const outputAudioContext = useRef<AudioContext | null>(null);
    const nextStartTime = useRef(0);
    const sources = useRef(new Set<AudioBufferSourceNode>());
    const transcriptEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    const handleMessage = useCallback(async (message: LiveServerMessage) => {
        if (message.serverContent) {
            const { inputTranscription, outputTranscription, modelTurn } = message.serverContent;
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
                const audioBuffer = await decodeAudioData(decode(base64Audio), ctx);
                const source = ctx.createBufferSource();
                source.buffer = audioBuffer;
                source.connect(ctx.destination);
                source.addEventListener('ended', () => sources.current.delete(source));
                source.start(nextStartTime.current);
                nextStartTime.current += audioBuffer.duration;
                sources.current.add(source);
            }
        }
    }, []);

    const stopConversation = useCallback(async () => {
        setIsRecording(false);
        if (sessionPromise.current) {
            (await sessionPromise.current).close();
            sessionPromise.current = null;
        }
        mediaStream.current?.getTracks().forEach(track => track.stop());
        mediaStream.current = null;
        if (audioContext.current?.state !== 'closed') {
            await audioContext.current?.close();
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

            sessionPromise.current = connectLiveConversationSession({
                onmessage: handleMessage,
                onerror: (e: ErrorEvent) => {
                    console.error('Session error:', e);
                    setError('A session error occurred. Please try again.');
                    stopConversation();
                },
                onclose: () => console.log('Session closed.'),
            });
            
            audioContext.current = new (window.AudioContext)({ sampleRate: 16000 });
            mediaStream.current = await navigator.mediaDevices.getUserMedia({ audio: true });
            
            const source = audioContext.current.createMediaStreamSource(mediaStream.current);
            scriptProcessor.current = audioContext.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.current.onaudioprocess = (e) => {
                const inputData = e.inputBuffer.getChannelData(0);
                const int16 = new Int16Array(inputData.length);
                for (let i = 0; i < inputData.length; i++) { int16[i] = inputData[i] * 32768; }
                const pcmBlob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
                sessionPromise.current?.then((session) => session.sendRealtimeInput({ media: pcmBlob }));
            };
            source.connect(scriptProcessor.current);
            scriptProcessor.current.connect(audioContext.current.destination);

        } catch (err) {
            console.error('Failed to start conversation:', err);
            setError('Could not access microphone. Please check permissions and try again.');
            setIsRecording(false);
        }
    };

    useEffect(() => {
        return () => { stopConversation(); };
    }, [stopConversation]);

    return (
        <TaskContainer title="Live Conversation" description="Speak directly with a conversational AI in real-time." onBack={onBack}>
            <div className="flex flex-col items-center justify-center">
                <button
                    onClick={isRecording ? stopConversation : startConversation}
                    className={`flex items-center gap-3 px-6 py-3 text-lg font-bold text-primary-foreground rounded-full shadow-lg transform transition-all hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background mb-6 ${theme.primaryGradientClass}`}
                >
                    {isRecording ? <IconMicOff/> : <IconMic/>}
                    {isRecording ? 'Stop Conversation' : 'Start Conversation'}
                </button>
                
                {error && (
                    <div className="mb-6 w-full max-w-lg p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                        <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                            {error}
                        </p>
                    </div>
                )}
                
                <div className="w-full bg-background/50 p-4 rounded-md h-80 overflow-y-auto border border-border">
                    {transcript.length > 0 ? (
                        transcript.map((entry, index) => (
                            <div key={index} className="mb-3">
                                <p className={`font-bold text-sm ${entry.speaker === 'AI' ? 'text-primary' : ''}`}>{entry.speaker}</p>
                                <p className="text-foreground whitespace-pre-wrap">{entry.text}</p>
                            </div>
                        ))
                    ) : (
                         <div className="flex items-center justify-center h-full">
                             <p className="text-muted-foreground italic">
                                {isRecording ? "Listening..." : "Press 'Start Conversation' to begin."}
                            </p>
                         </div>
                    )}
                    <div ref={transcriptEndRef} />
                </div>
            </div>
        </TaskContainer>
    );
};

export default LiveConversation;
