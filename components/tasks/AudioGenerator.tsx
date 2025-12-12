
import React, { useState, useRef, useEffect } from 'react';
import { generateAudio } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

// --- ICONS ---
const IconPlay = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconPause = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
const IconStop = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16"/></svg>;
const IconRewind = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 19 2 12 11 5 11 19"></polygon><polygon points="22 19 13 12 22 5 22 19"></polygon></svg>;
const IconForward = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 19 22 12 13 5 13 19"></polygon><polygon points="2 19 11 12 2 5 2 19"></polygon></svg>;
const IconMusic = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>;
const IconMic = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>;

const VOICES = ['Kore', 'Puck', 'Charon', 'Zephyr', 'Fenrir'];

// --- WAV CONVERSION HELPERS ---
// Gemini returns raw PCM 24kHz Mono. We must wrap it in a WAV header to be playable in browsers.
const createWavBlob = (base64PCM: string, sampleRate = 24000): Blob => {
    const binaryString = atob(base64PCM);
    const len = binaryString.length;
    const buffer = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        buffer[i] = binaryString.charCodeAt(i);
    }

    const wavHeader = new ArrayBuffer(44);
    const view = new DataView(wavHeader);

    // RIFF chunk descriptor
    writeString(view, 0, 'RIFF');
    view.setUint32(4, 36 + len, true);
    writeString(view, 8, 'WAVE');

    // fmt sub-chunk
    writeString(view, 12, 'fmt ');
    view.setUint32(16, 16, true); // Subchunk1Size (16 for PCM)
    view.setUint16(20, 1, true); // AudioFormat (1 for PCM)
    view.setUint16(22, 1, true); // NumChannels (1 for Mono)
    view.setUint32(24, sampleRate, true); // SampleRate
    view.setUint32(28, sampleRate * 2, true); // ByteRate (SampleRate * BlockAlign)
    view.setUint16(32, 2, true); // BlockAlign (NumChannels * BitsPerSample/8)
    view.setUint16(34, 16, true); // BitsPerSample

    // data sub-chunk
    writeString(view, 36, 'data');
    view.setUint32(40, len, true);

    // Combined Blob
    return new Blob([wavHeader, buffer], { type: 'audio/wav' });
};

const writeString = (view: DataView, offset: number, string: string) => {
    for (let i = 0; i < string.length; i++) {
        view.setUint8(offset + i, string.charCodeAt(i));
    }
};

const AudioGenerator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    
    // Config State
    const [prompt, setPrompt] = useState('');
    const [voice, setVoice] = useState('Kore');
    const [numberOfOutputs, setNumberOfOutputs] = useState(1);
    
    // Generation State
    const [isLoading, setIsLoading] = useState(false);
    const [progress, setProgress] = useState(0);
    const [error, setError] = useState('');
    const [generatedTracks, setGeneratedTracks] = useState<string[]>([]); // Blob URLs
    const [selectedTrackIndex, setSelectedTrackIndex] = useState(0);

    // Player State
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);

    const handleSubmit = async () => {
        if (!prompt.trim()) {
            setError('Please enter text for the speech generation.');
            return;
        }

        setIsLoading(true);
        setProgress(0);
        setError('');
        setGeneratedTracks([]);
        setSelectedTrackIndex(0);

        // Simulate progress
        const interval = setInterval(() => {
            setProgress(prev => (prev < 90 ? prev + 2 : prev));
        }, 300);

        try {
            // Call API - forcing 'speech' type as instrumental is removed
            const base64Results = await generateAudio(prompt, { 
                type: 'speech', 
                voice: voice,
                count: numberOfOutputs
            });

            // Convert all results to playable WAV Blobs
            const trackUrls = base64Results.map(b64 => {
                const blob = createWavBlob(b64, 24000); // Assuming 24kHz from Gemini models
                return URL.createObjectURL(blob);
            });

            setGeneratedTracks(trackUrls);
            setProgress(100);
        } catch (err: any) {
            console.error("Audio generation failed:", err);
            setError(err.message || 'Failed to generate audio. Please try again.');
        } finally {
            clearInterval(interval);
            setIsLoading(false);
        }
    };

    // Player Controls
    const togglePlay = () => {
        if (!audioRef.current) return;
        if (isPlaying) audioRef.current.pause();
        else audioRef.current.play();
        setIsPlaying(!isPlaying);
    };

    const stopAudio = () => {
        if (!audioRef.current) return;
        audioRef.current.pause();
        audioRef.current.currentTime = 0;
        setIsPlaying(false);
    };

    const seek = (seconds: number) => {
        if (!audioRef.current) return;
        audioRef.current.currentTime = Math.min(Math.max(audioRef.current.currentTime + seconds, 0), duration);
    };

    const handleTimeUpdate = () => {
        if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
    };
    
    const handleLoadedMetadata = () => {
         if (audioRef.current) setDuration(audioRef.current.duration);
    };

    const handleEnded = () => {
        setIsPlaying(false);
        if (audioRef.current) audioRef.current.currentTime = 0;
    };

    const formatTime = (time: number) => {
        const minutes = Math.floor(time / 60);
        const seconds = Math.floor(time % 60);
        return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
    };


    return (
        <TaskContainer title="AI Voice Studio" description="Generate lifelike speech and voiceovers from text." onBack={onBack}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* LEFT COLUMN: Controls */}
                <div className="lg:col-span-4 space-y-6">
                    
                    {/* Prompt */}
                    <div>
                        <label className="block text-sm font-bold text-foreground mb-2">Text Script</label>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Enter the text you want the AI to speak..."
                            className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm min-h-[150px] focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                    </div>

                    {/* Dynamic Config */}
                    <div className="bg-card p-4 rounded-lg border border-border space-y-4">
                        <h4 className="text-sm font-bold text-foreground flex items-center gap-2"><IconMusic /> Voice Settings</h4>
                        
                        <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1">Voice Personality</label>
                            <select value={voice} onChange={e => setVoice(e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-sm">
                                {VOICES.map(v => <option key={v} value={v}>{v}</option>)}
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-medium text-muted-foreground mb-1">Outputs to Generate</label>
                            <div className="flex items-center gap-3">
                                <input 
                                    type="range" min="1" max="4" step="1" 
                                    value={numberOfOutputs} 
                                    onChange={(e) => setNumberOfOutputs(parseInt(e.target.value))}
                                    className="flex-1 accent-primary"
                                />
                                <span className="text-sm font-bold w-4 text-center">{numberOfOutputs}</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className={`w-full py-4 text-lg font-bold text-primary-foreground rounded-lg shadow-xl transform transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:transform-none ${theme.primaryGradientClass}`}
                    >
                        {isLoading ? 'Generating Speech...' : 'Generate Voiceover'}
                    </button>
                    
                    {error && (
                        <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                            <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                                {error}
                            </p>
                        </div>
                    )}
                </div>

                {/* RIGHT COLUMN: Player */}
                <div className="lg:col-span-8 flex flex-col h-full min-h-[400px] bg-background border border-border rounded-xl overflow-hidden shadow-2xl relative">
                    
                    {/* Loading Overlay */}
                    {isLoading && (
                        <div className="absolute inset-0 z-50 bg-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-8">
                            <div className="w-full max-w-md space-y-4 text-center">
                                <div className="flex justify-between text-sm font-medium text-muted-foreground">
                                    <span>Synthesizing...</span>
                                    <span>{progress}%</span>
                                </div>
                                <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                                    <div className="h-full bg-primary transition-all duration-300 ease-out" style={{ width: `${progress}%` }}></div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Player Visualizer Area */}
                    <div className="flex-1 bg-black/5 relative flex items-center justify-center group">
                         {generatedTracks.length > 0 ? (
                            <div className="text-center">
                                <div className={`w-32 h-32 mx-auto mb-6 rounded-full flex items-center justify-center bg-gradient-to-br from-primary to-accent shadow-2xl ${isPlaying ? 'animate-pulse' : ''}`}>
                                    <IconMic />
                                </div>
                                <h3 className="text-xl font-bold tracking-tight">Track #{selectedTrackIndex + 1}</h3>
                                <p className="text-muted-foreground text-sm mt-1 capitalize">Speech • {voice}</p>
                                
                                <audio 
                                    ref={audioRef}
                                    src={generatedTracks[selectedTrackIndex]}
                                    onTimeUpdate={handleTimeUpdate}
                                    onLoadedMetadata={handleLoadedMetadata}
                                    onEnded={handleEnded}
                                    className="hidden" // Hidden native player
                                />
                            </div>
                        ) : (
                             <div className="text-center text-muted-foreground p-8">
                                <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-secondary/20 flex items-center justify-center">
                                    <IconMic />
                                </div>
                                <h3 className="text-xl font-semibold">Voice Studio</h3>
                                <p>Configure your settings and press Generate.</p>
                            </div>
                        )}
                    </div>

                    {/* Controls */}
                    <div className="bg-card border-t border-border p-6">
                        {/* Scrubber */}
                        <div className="flex items-center gap-3 mb-4 text-xs font-mono text-muted-foreground">
                            <span>{formatTime(currentTime)}</span>
                            <input 
                                type="range" 
                                min="0" 
                                max={duration || 100} 
                                value={currentTime}
                                onChange={(e) => {
                                        const val = parseFloat(e.target.value);
                                        setCurrentTime(val);
                                        if (audioRef.current) audioRef.current.currentTime = val;
                                }}
                                className="flex-1 accent-primary h-1 bg-secondary rounded cursor-pointer"
                                disabled={generatedTracks.length === 0}
                            />
                            <span>{formatTime(duration)}</span>
                        </div>

                        <div className="flex items-center justify-between">
                            {/* Playback Buttons */}
                            <div className="flex items-center gap-4">
                                <button onClick={() => seek(-5)} disabled={generatedTracks.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Back 5s"><IconRewind /></button>
                                <button onClick={stopAudio} disabled={generatedTracks.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Stop"><IconStop /></button>
                                <button onClick={togglePlay} disabled={generatedTracks.length === 0} className={`p-4 rounded-full text-white shadow-lg transition-transform hover:scale-110 ${theme.primaryGradientClass}`}>
                                    {isPlaying ? <IconPause /> : <IconPlay />}
                                </button>
                                <button onClick={() => seek(5)} disabled={generatedTracks.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Forward 5s"><IconForward /></button>
                            </div>

                            {/* Download Action */}
                            <div className="flex items-center gap-3">
                                {generatedTracks.length > 0 && (
                                    <a 
                                    href={generatedTracks[selectedTrackIndex]} 
                                    download={`generated_speech_${selectedTrackIndex + 1}.wav`}
                                    className="flex items-center gap-2 px-6 py-2.5 text-sm font-bold bg-secondary text-secondary-foreground rounded-md hover:bg-secondary/80 transition-colors"
                                    >
                                        Download .wav
                                    </a>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Gallery */}
                    {generatedTracks.length > 1 && (
                        <div className="p-4 border-t border-border bg-background/50 flex gap-4 overflow-x-auto">
                            {generatedTracks.map((_, idx) => (
                                <button 
                                    key={idx} 
                                    onClick={() => { setSelectedTrackIndex(idx); setIsPlaying(false); }}
                                    className={`px-4 py-2 rounded-md text-sm font-medium border-2 transition-all ${selectedTrackIndex === idx ? 'border-primary bg-primary/10 text-primary' : 'border-transparent bg-secondary text-muted-foreground hover:text-foreground'}`}
                                >
                                    Track #{idx + 1}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </TaskContainer>
    );
};

export default AudioGenerator;
