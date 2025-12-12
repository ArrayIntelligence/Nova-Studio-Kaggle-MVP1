
import React, { useState, useRef, useEffect, useContext } from 'react';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import { fileToBase64, transcribeAudio, proofreadText, connectLive } from '../../services/geminiService';
import { InteractiveGuideContext } from '../../contexts/InteractiveGuideContext';
import { jsPDF } from 'jspdf';

// --- Audio Utility Functions ---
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
  ctx: AudioContext
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length;
  const buffer = ctx.createBuffer(1, frameCount, 24000);
  const channelData = buffer.getChannelData(0);
  for (let i = 0; i < frameCount; i++) {
    channelData[i] = dataInt16[i] / 32768.0;
  }
  return buffer;
}

// Icons
const IconMic = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>;
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IconFileText = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const LoadingSpinner = () => <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>;

interface TranscriptLine {
    type: 'user' | 'model' | 'system';
    text: string;
    isFinal?: boolean;
}

const DiscussEditor: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const guideContext = useContext(InteractiveGuideContext);
    
    // Editor State
    const [editorContent, setEditorContent] = useState('');
    const editorRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioFileInputRef = useRef<HTMLInputElement>(null);
    const [isTranscribing, setIsTranscribing] = useState(false);
    const [isProofreading, setIsProofreading] = useState(false);
    const [showExportMenu, setShowExportMenu] = useState(false);

    // Live State
    const [isConnecting, setIsConnecting] = useState(false);
    const [isConversing, setIsConversing] = useState(false);
    const [transcript, setTranscript] = useState<TranscriptLine[]>([]);
    const transcriptEndRef = useRef<HTMLDivElement>(null);
    
    // Audio Playback Refs
    const sessionRef = useRef<any>(null);
    const audioStreamRef = useRef<MediaStream | null>(null);
    const outputAudioContextRef = useRef<AudioContext | null>(null);
    const nextStartTimeRef = useRef<number>(0);
    const audioSourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());

    useEffect(() => {
        transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [transcript]);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopLiveConversation();
        };
    }, []);

    // Format Helpers
    const applyFormat = (command: string) => {
        document.execCommand(command, false, undefined);
        editorRef.current?.focus();
    };

    const handleInput = (e: React.FormEvent<HTMLDivElement>) => {
        setEditorContent(e.currentTarget.innerText);
        guideContext?.notifyAction('discuss-editor', 'input');
    };

    const handleLoadText = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            e.target.value = '';
            const reader = new FileReader();
            reader.onload = (ev) => {
                const text = ev.target?.result as string;
                if (editorRef.current) editorRef.current.innerText = text;
                setEditorContent(text);
            };
            reader.readAsText(file);
        }
    };

    const handleLoadAudio = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        e.target.value = '';
        const maxSize = 10 * 1024 * 1024;
        if (file.size > maxSize) {
            alert('File exceeds the 10MB limit. Please upload a smaller audio file.');
            return;
        }

        setIsTranscribing(true);
        try {
            const base64 = await fileToBase64(file);
            const result = await transcribeAudio(base64, file.type);
            const text = result.text;
            const newContent = editorContent ? (editorContent + '\n\n' + text) : text;
            
            if (editorRef.current) editorRef.current.innerText = newContent;
            setEditorContent(newContent);
        } catch (err: any) {
            console.error("Transcription failed:", err);
            alert('Transcription failed: ' + (err.message || 'Unknown error'));
        } finally {
            setIsTranscribing(false);
        }
    };

    const handleExport = (format: 'md' | 'doc' | 'pdf') => {
        const content = editorContent; 
        if (!content) return;
        
        let blob: Blob;
        let filename = 'discuss_export';
        
        if (format === 'md') {
            blob = new Blob([content], { type: 'text/markdown' });
            filename += '.md';
        } else if (format === 'doc') {
            const html = `<html><body><pre>${content}</pre></body></html>`;
            blob = new Blob([html], { type: 'application/msword' });
            filename += '.doc';
        } else {
            const doc = new jsPDF();
            const splitText = doc.splitTextToSize(content, 180);
            doc.text(splitText, 10, 10);
            doc.save(`${filename}.pdf`);
            setShowExportMenu(false);
            return;
        }
        
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setShowExportMenu(false);
    };

    const handleProofread = async () => {
        if (!editorContent.trim()) return;
        setIsProofreading(true);
        guideContext?.notifyAction('discuss-proofread-button', 'click');
        try {
            const result = await proofreadText(editorContent);
            if (editorRef.current) editorRef.current.innerText = result.text;
            setEditorContent(result.text);
        } catch (err) {
            alert('Proofreading failed');
        } finally {
            setIsProofreading(false);
        }
    };

    const stopLiveConversation = () => {
        // Stop Session
        if (sessionRef.current) {
            sessionRef.current.close();
            sessionRef.current = null;
        }
        // Stop Mic
        if (audioStreamRef.current) {
            audioStreamRef.current.getTracks().forEach((t: MediaStreamTrack) => t.stop());
            audioStreamRef.current = null;
        }
        // Stop Playback
        if (outputAudioContextRef.current) {
            outputAudioContextRef.current.close();
            outputAudioContextRef.current = null;
        }
        // Stop Sources
        audioSourcesRef.current.forEach(source => source.stop());
        audioSourcesRef.current.clear();
        
        setIsConversing(false);
    };

    const handleLiveConversation = async () => {
        guideContext?.notifyAction('discuss-start-convo-button', 'click');
        if (isConversing) {
            stopLiveConversation();
            setTranscript(prev => [...prev, { type: 'system', text: 'Session ended.', isFinal: true }]);
            return;
        }

        if (!editorContent.trim()) {
            alert('Please add some content to discuss first.');
            return;
        }
        
        setIsConnecting(true);
        setTranscript([]);
        
        try {
            // Setup Output Context for AI Voice
            outputAudioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
            nextStartTimeRef.current = 0;

            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            audioStreamRef.current = stream;
            
            // STRICT Grounding Prompt
            const contextText = editorContent.substring(0, 8000); // Send reasonable chunk
            const systemInstruction = `
            You are an expert Editor and Writing Consultant named Nova.
            Your task is to discuss the provided text content with the user.
            
            **CRITICAL RULES:**
            1. Your context is STRICTLY limited to the CONTENT provided below. 
            2. Do not discuss unrelated topics. If the user asks about something else, politely steer them back to the text.
            3. Be helpful, concise, and professional.
            4. Speak clearly.
            
            **CONTENT TO DISCUSS:**
            "${contextText}"
            `;
            
            const { session } = await connectLive(stream, async (data) => {
                const { input, output, isTurnComplete, audioChunk } = data;

                // Handle Text Transcript
                setTranscript(prev => {
                    const next = [...prev];
                    if (input) {
                        const lastUser = [...next].reverse().find(l => l.type === 'user');
                        if (lastUser && !lastUser.isFinal) lastUser.text = input;
                        else next.push({ type: 'user', text: input });
                    }
                    if (output) {
                        const lastModel = [...next].reverse().find(l => l.type === 'model');
                        if (lastModel && !lastModel.isFinal) lastModel.text = output;
                        else next.push({ type: 'model', text: output });
                    }
                    if (isTurnComplete) {
                        next.forEach(l => l.isFinal = true);
                    }
                    return next;
                });

                // Handle Audio Playback
                if (audioChunk && outputAudioContextRef.current) {
                    try {
                        const ctx = outputAudioContextRef.current;
                        const audioData = decode(audioChunk);
                        const audioBuffer = await decodeAudioData(audioData, ctx);
                        
                        const source = ctx.createBufferSource();
                        source.buffer = audioBuffer;
                        source.connect(ctx.destination);
                        
                        // Schedule playback
                        const currentTime = ctx.currentTime;
                        // Ensure we don't schedule in the past
                        if (nextStartTimeRef.current < currentTime) {
                            nextStartTimeRef.current = currentTime;
                        }
                        
                        source.start(nextStartTimeRef.current);
                        nextStartTimeRef.current += audioBuffer.duration;
                        
                        // Track source for cleanup
                        audioSourcesRef.current.add(source);
                        source.onended = () => {
                            audioSourcesRef.current.delete(source);
                        };
                    } catch (e) {
                        console.error("Audio playback error:", e);
                    }
                }

            }, systemInstruction);
            
            sessionRef.current = session;
            setIsConversing(true);
        } catch (err) {
            console.error(err);
            alert('Failed to connect to Live API. Please check microphone permissions.');
            stopLiveConversation();
        } finally {
            setIsConnecting(false);
        }
    };

    const description = (
        <div className="space-y-1">
            <p>Write, edit, and discuss content with Gemini using live voice.</p>
            <p>Write, paste, or load content, then start a live conversation with Gemini.</p>
            <p>Paste or load a file that contains 10,000 Words or 20 Pages of Text contents.</p>
            <p>Upload an MP3 Audio file up to 10 minutes long, and 10MB max file size.</p>
        </div>
    );

    return (
        <TaskContainer 
            title="Discuss with AI" 
            description={description} 
            align="left"
            onBack={onBack}
        >
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[650px]">
                {/* Editor Column */}
                <div className="flex flex-col bg-card border border-border rounded-xl overflow-hidden shadow-sm">
                    {/* Toolbar */}
                    <div className="p-2 border-b border-border bg-background/50 flex gap-2 flex-wrap items-center">
                        {/* Formatting Group */}
                        <div className="flex items-center gap-1 border-r border-border pr-2 mr-1">
                            <button onClick={() => applyFormat('bold')} className="w-8 h-8 rounded hover:bg-secondary flex items-center justify-center font-serif font-bold text-sm" title="Bold">B</button>
                            <button onClick={() => applyFormat('italic')} className="w-8 h-8 rounded hover:bg-secondary flex items-center justify-center font-serif italic text-sm" title="Italic">I</button>
                            <button onClick={() => applyFormat('underline')} className="w-8 h-8 rounded hover:bg-secondary flex items-center justify-center font-serif underline text-sm" title="Underline">U</button>
                        </div>

                        <div className="flex-1"></div>

                        {/* Actions */}
                        <button id="discuss-proofread-button" onClick={handleProofread} disabled={isProofreading} className="px-3 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-2 transition-colors border border-border">
                            {isProofreading ? <LoadingSpinner/> : <IconCheck />} Proofread
                        </button>

                        <button id="discuss-load-text-button" onClick={() => fileInputRef.current?.click()} className="px-3 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-2 transition-colors border border-border">
                            <IconFileText /> Load Text File
                        </button>
                        <input type="file" ref={fileInputRef} className="hidden" accept=".txt,.md" onChange={handleLoadText} />
                        
                        <button onClick={() => audioFileInputRef.current?.click()} disabled={isTranscribing} className="px-3 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-2 transition-colors border border-border">
                            {isTranscribing ? <LoadingSpinner/> : <IconUpload />} Load Audio File
                        </button>
                        <input type="file" ref={audioFileInputRef} className="hidden" accept="audio/*" onChange={handleLoadAudio} />

                        {/* Export Dropdown */}
                        <div className="relative">
                            <button onClick={() => setShowExportMenu(!showExportMenu)} className="px-3 py-1.5 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-2 transition-colors border border-border">
                                <IconDownload /> Export As...
                            </button>
                            {showExportMenu && (
                                <div className="absolute right-0 top-full mt-2 w-32 bg-card border border-border rounded shadow-lg z-10 py-1">
                                    <button onClick={() => handleExport('md')} className="w-full text-left px-4 py-2 text-xs hover:bg-secondary">Markdown</button>
                                    <button onClick={() => handleExport('doc')} className="w-full text-left px-4 py-2 text-xs hover:bg-secondary">DOC</button>
                                    <button onClick={() => handleExport('pdf')} className="w-full text-left px-4 py-2 text-xs hover:bg-secondary">PDF</button>
                                </div>
                            )}
                        </div>
                    </div>

                    <div 
                        id="discuss-editor"
                        ref={editorRef}
                        contentEditable
                        onInput={handleInput}
                        className="flex-grow p-6 outline-none overflow-y-auto whitespace-pre-wrap text-sm font-mono leading-relaxed bg-background/30"
                        data-placeholder="Paste or type your content here..."
                    />
                </div>

                {/* Conversation Column */}
                <div className="flex flex-col bg-card border border-border rounded-xl overflow-hidden relative shadow-lg">
                    <div className="p-4 border-b border-border bg-background/50">
                        <h3 className="font-bold text-sm text-foreground">Live Discussion</h3>
                    </div>
                    
                    <div className="flex-grow p-4 space-y-4 overflow-y-auto bg-black/5">
                        {transcript.length === 0 && !isConversing && (
                            <div className="h-full flex flex-col items-center justify-center text-muted-foreground text-center p-8 opacity-60">
                                <IconMic />
                                <p className="mt-2 text-sm">Start a conversation to discuss the content on the left.</p>
                            </div>
                        )}
                        {transcript.map((line, i) => (
                            <div key={i} className={`flex ${line.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                                <div className={`p-3 rounded-2xl text-sm max-w-[85%] shadow-sm ${
                                    line.type === 'user' 
                                        ? `bg-primary text-primary-foreground rounded-br-sm` 
                                        : line.type === 'system' 
                                            ? 'bg-transparent text-muted-foreground text-xs italic text-center w-full' 
                                            : `bg-secondary text-foreground rounded-bl-sm`
                                }`}>
                                    {line.text}
                                </div>
                            </div>
                        ))}
                        <div ref={transcriptEndRef} />
                    </div>
                    
                    <div className="p-4 border-t border-border bg-card/80 backdrop-blur-md flex justify-center">
                        <button 
                            id="discuss-start-convo-button"
                            onClick={handleLiveConversation}
                            disabled={isConnecting}
                            className={`flex items-center gap-2 px-8 py-4 rounded-full font-bold text-white shadow-xl transform transition-all hover:scale-105 active:scale-95 ${isConversing ? 'bg-destructive hover:bg-destructive/90' : theme.primaryGradientClass}`}
                        >
                            {isConnecting ? <LoadingSpinner /> : <IconMic />}
                            {isConversing ? 'End Discussion' : 'Start Conversation'}
                        </button>
                    </div>
                </div>
            </div>
        </TaskContainer>
    );
};

export default DiscussEditor;
