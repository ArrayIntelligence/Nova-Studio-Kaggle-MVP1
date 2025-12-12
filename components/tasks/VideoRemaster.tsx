
import React, { useState, useRef, useEffect } from 'react';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import { analyzeVideoContext, generateVideo, generateSpeech, RemasterPlan } from '../../services/geminiService';

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;

// Icons
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IconPlay = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconPause = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
const IconFilm = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>;
const IconVolume2 = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;

const readFileAsBase64 = (file: File): Promise<{ data: string, mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({ data: base64String, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const VideoRemaster: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const [step, setStep] = useState<'upload' | 'analysis' | 'production' | 'studio'>('upload');
    
    // Data State
    const [originalVideoFile, setOriginalVideoFile] = useState<File | null>(null);
    const [originalVideoUrl, setOriginalVideoUrl] = useState<string | null>(null);
    const [remasterPlan, setRemasterPlan] = useState<RemasterPlan | null>(null);
    
    // Config State
    const [doRecreateVideo, setDoRecreateVideo] = useState(false);
    const [doGenerateAudio, setDoGenerateAudio] = useState(true);
    const [selectedVoice, setSelectedVoice] = useState('Kore');

    // Generated Assets
    const [newVideoUrl, setNewVideoUrl] = useState<string | null>(null);
    const [newAudioUrl, setNewAudioUrl] = useState<string | null>(null);

    // UI State
    const [isLoading, setIsLoading] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [error, setError] = useState('');

    // Studio Player State
    const [isPlaying, setIsPlaying] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const audioRef = useRef<HTMLAudioElement>(null);

    // --- Step 1: Upload ---
    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setOriginalVideoFile(file);
            setOriginalVideoUrl(URL.createObjectURL(file));
        }
    };

    const handleAnalyze = async () => {
        if (!originalVideoFile) return;
        setStep('analysis');
        setIsLoading(true);
        setLoadingMessage('Gemini is watching your video to understand context...');
        
        try {
            const videoData = await readFileAsBase64(originalVideoFile);
            const plan = await analyzeVideoContext(videoData);
            setRemasterPlan(plan);
        } catch (e: any) {
            setError(e.message || 'Analysis failed.');
            setStep('upload');
        } finally {
            setIsLoading(false);
        }
    };

    // --- Step 3: Production ---
    const handleStartProduction = async () => {
        if (!remasterPlan) return;
        setStep('production');
        setIsLoading(true);
        setError('');

        try {
            // 1. Video Recreation (Optional)
            if (doRecreateVideo) {
                setLoadingMessage('Veo is reimagining the video based on Gemini\'s description...');
                // Fix: Correct argument order for generateVideo and handle array return type
                const videoUrls = await generateVideo(remasterPlan.visualPrompt, undefined, undefined, { resolution: '720p', aspectRatio: '16:9' });
                setNewVideoUrl(videoUrls[0]);
            } else {
                // Use original video
                setNewVideoUrl(originalVideoUrl);
            }

            // 2. Audio Generation (Optional)
            if (doGenerateAudio) {
                setLoadingMessage('Gemini TTS is recording the voiceover script...');
                const audioB64 = await generateSpeech(remasterPlan.audioScript, selectedVoice);
                const audioBlob = new Blob([Uint8Array.from(atob(audioB64), c => c.charCodeAt(0))], { type: 'audio/pcm' });
                setNewAudioUrl(URL.createObjectURL(audioBlob));
            } else {
                setNewAudioUrl(null);
            }

            setStep('studio');
        } catch (e: any) {
            setError(e.message || 'Production failed.');
            setStep('analysis');
        } finally {
            setIsLoading(false);
        }
    };

    // --- Studio Controls ---
    const togglePlay = () => {
        if (videoRef.current && audioRef.current) {
            if (isPlaying) {
                videoRef.current.pause();
                audioRef.current.pause();
            } else {
                // Resync
                audioRef.current.currentTime = videoRef.current.currentTime;
                videoRef.current.play();
                audioRef.current.play().catch(() => {}); // Audio might fail if no interaction
            }
            setIsPlaying(!isPlaying);
        } else if (videoRef.current) {
             // Only video case
             if (isPlaying) videoRef.current.pause();
             else videoRef.current.play();
             setIsPlaying(!isPlaying);
        }
    };

    const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
        const time = parseFloat(e.target.value);
        if (videoRef.current) videoRef.current.currentTime = time;
        if (audioRef.current) audioRef.current.currentTime = time;
    };

    const handleVideoEnded = () => {
        setIsPlaying(false);
        if (videoRef.current) videoRef.current.currentTime = 0;
        if (audioRef.current) {
            audioRef.current.pause();
            audioRef.current.currentTime = 0;
        }
    };


    // --- RENDERERS ---

    const renderUpload = () => (
        <div className="flex flex-col items-center justify-center p-12 bg-card/50 rounded-lg border-2 border-dashed border-border/50 animate-fade-in">
             <input type="file" accept="video/*" onChange={handleFileUpload} className="hidden" id="video-upload" />
             {!originalVideoFile ? (
                <label htmlFor="video-upload" className="cursor-pointer text-center">
                    <IconUpload />
                    <h3 className="mt-4 text-xl font-semibold">Upload Source Video</h3>
                    <p className="mt-2 text-muted-foreground">Select a video file (max 20MB recommended) to begin remastering.</p>
                </label>
             ) : (
                 <div className="w-full max-w-lg text-center">
                     <video src={originalVideoUrl!} className="w-full rounded-lg mb-4" controls />
                     <p className="font-semibold mb-4">{originalVideoFile.name}</p>
                     <div className="flex gap-4 justify-center">
                         <button onClick={() => { setOriginalVideoFile(null); setOriginalVideoUrl(null); }} className="px-4 py-2 text-sm font-medium rounded bg-secondary text-secondary-foreground">Change File</button>
                         <button onClick={handleAnalyze} className={`px-6 py-2 text-sm font-bold text-primary-foreground rounded shadow-lg ${theme.primaryGradientClass}`}>Analyze Video</button>
                     </div>
                 </div>
             )}
             {isLoading && (
                 <div className="absolute inset-0 bg-background/80 backdrop-blur-sm flex flex-col items-center justify-center">
                     <LoadingSpinner />
                     <p className="mt-4 font-medium">{loadingMessage}</p>
                 </div>
             )}
        </div>
    );

    const renderAnalysis = () => (
        <div className="space-y-6 animate-fade-in">
             <div className="bg-card/50 p-6 rounded-lg border border-border">
                 <h3 className="text-xl font-bold mb-4 flex items-center gap-2"><IconFilm /> Director's Plan</h3>
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                     <div className="space-y-2">
                         <label className="text-sm font-semibold text-muted-foreground">Visual Description (for Veo)</label>
                         <textarea 
                            value={remasterPlan?.visualPrompt} 
                            onChange={(e) => setRemasterPlan(prev => prev ? ({...prev, visualPrompt: e.target.value}) : null)}
                            className="w-full bg-input border border-border rounded-md p-3 min-h-[150px] text-sm"
                         />
                         <div className="flex items-center gap-2 pt-2">
                             <input type="checkbox" id="recreateCheck" checked={doRecreateVideo} onChange={(e) => setDoRecreateVideo(e.target.checked)} className="rounded border-border" />
                             <label htmlFor="recreateCheck" className="text-sm font-medium">Recreate Visuals with Veo</label>
                         </div>
                     </div>
                     <div className="space-y-2">
                         <label className="text-sm font-semibold text-muted-foreground">Audio Script (for Dubbing)</label>
                         <textarea 
                            value={remasterPlan?.audioScript}
                            onChange={(e) => setRemasterPlan(prev => prev ? ({...prev, audioScript: e.target.value}) : null)}
                            className="w-full bg-input border border-border rounded-md p-3 min-h-[150px] text-sm"
                         />
                         <div className="flex items-center gap-2 pt-2">
                             <input type="checkbox" id="audioCheck" checked={doGenerateAudio} onChange={(e) => setDoGenerateAudio(e.target.checked)} className="rounded border-border" />
                             <label htmlFor="audioCheck" className="text-sm font-medium">Generate New Audio Dub</label>
                         </div>
                         {doGenerateAudio && (
                             <div className="pt-2">
                                 <label className="text-xs font-semibold block mb-1">Voice Selection</label>
                                 <select value={selectedVoice} onChange={(e) => setSelectedVoice(e.target.value)} className="w-full bg-input border border-border rounded p-1 text-sm">
                                     <option value="Kore">Kore (Female, Soothing)</option>
                                     <option value="Puck">Puck (Male, Energetic)</option>
                                     <option value="Charon">Charon (Male, Deep)</option>
                                     <option value="Fenrir">Fenrir (Male, Intense)</option>
                                 </select>
                                 <p className="text-xs text-muted-foreground mt-1">Suggested: {remasterPlan?.suggestedVoice} ({remasterPlan?.mood})</p>
                             </div>
                         )}
                     </div>
                 </div>
             </div>
             <div className="flex justify-end pt-4">
                 <button onClick={handleStartProduction} className={`px-8 py-3 text-base font-bold text-primary-foreground rounded shadow-lg transform transition-all hover:scale-105 ${theme.primaryGradientClass}`}>
                     Start Production
                 </button>
             </div>
        </div>
    );

    const renderProduction = () => (
         <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
            <div className="w-20 h-20 mb-6"><div className="animate-spin rounded-full h-full w-full border-b-4 border-primary"></div></div>
            <h3 className="text-2xl font-bold mb-2">Production in Progress</h3>
            <p className="text-muted-foreground text-lg mb-8">{loadingMessage}</p>
            <div className="bg-secondary/30 p-4 rounded-lg max-w-md text-sm text-left border border-border">
                <p><strong>Note:</strong> Video generation can take up to a minute. Audio generation is faster. Please do not close this tab.</p>
            </div>
        </div>
    );

    const renderStudio = () => (
        <div className="space-y-8 animate-fade-in">
            <div className="bg-black/90 rounded-xl overflow-hidden shadow-2xl border border-border relative group">
                {/* Video Layer */}
                <video 
                    ref={videoRef}
                    src={newVideoUrl!}
                    className="w-full aspect-video object-contain bg-black"
                    onEnded={handleVideoEnded}
                    // If we generated audio, we mute the video so we can play the audio track separately
                    muted={!!newAudioUrl} 
                />
                
                {/* Audio Layer (Hidden) */}
                {newAudioUrl && (
                    <audio ref={audioRef} src={newAudioUrl} />
                )}

                {/* Controls Overlay */}
                <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-black/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="flex items-center gap-4">
                        <button onClick={togglePlay} className="text-white hover:text-primary transition-colors">
                            {isPlaying ? <IconPause /> : <IconPlay />}
                        </button>
                        <input 
                            type="range" 
                            min="0" 
                            max={videoRef.current?.duration || 100} 
                            step="0.1"
                            onChange={handleSeek}
                            className="flex-1 h-1 bg-white/30 rounded-lg appearance-none cursor-pointer"
                        />
                    </div>
                </div>
            </div>

            {/* EXPORT SECTION: Consolidated and Clear */}
            <div className="bg-card/50 p-6 rounded-lg border border-border">
                <h3 className="text-xl font-bold mb-2">Export Studio Assets</h3>
                <p className="text-muted-foreground text-sm mb-6">
                    Download your processed tracks individually. You can merge them in any external video editor (Premiere Pro, DaVinci Resolve, CapCut, etc.) to finalize your project.
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Visual Track Export */}
                    <div className="bg-background p-5 rounded-lg border border-border flex flex-col">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="p-2 bg-primary/10 rounded-md text-primary"><IconFilm /></div>
                            <div>
                                <h4 className="font-bold text-sm">Visual Track</h4>
                                <p className="text-xs text-muted-foreground">{doRecreateVideo ? "AI-Recreated (Veo)" : "Original Source"}</p>
                            </div>
                        </div>
                        <div className="flex-grow">
                             {doRecreateVideo && <p className="text-xs italic text-muted-foreground mb-4">"{remasterPlan?.visualPrompt.substring(0, 100)}..."</p>}
                        </div>
                        <a 
                            href={newVideoUrl!} 
                            download={doRecreateVideo ? "remastered_video_veo.mp4" : (originalVideoFile?.name || "video.mp4")} 
                            className={`flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold rounded-md shadow-sm transition-all hover:opacity-90 ${theme.primaryGradientClass} text-primary-foreground`}
                        >
                            <IconDownload /> Download Video
                        </a>
                    </div>

                    {/* Audio Track Export */}
                    <div className="bg-background p-5 rounded-lg border border-border flex flex-col">
                        <div className="flex items-center gap-3 mb-4">
                             <div className="p-2 bg-secondary rounded-md text-secondary-foreground"><IconVolume2 /></div>
                             <div>
                                <h4 className="font-bold text-sm">Audio Track</h4>
                                <p className="text-xs text-muted-foreground">{doGenerateAudio ? "AI-Generated Dubbing" : "Original Audio"}</p>
                             </div>
                        </div>
                        <div className="flex-grow">
                            {doGenerateAudio ? (
                                <p className="text-xs italic text-muted-foreground mb-4">"{remasterPlan?.audioScript.substring(0, 100)}..."</p>
                            ) : (
                                <p className="text-xs italic text-muted-foreground mb-4">No new audio generated. The original audio is embedded in the video file.</p>
                            )}
                        </div>
                        
                        {doGenerateAudio ? (
                             <a 
                                href={newAudioUrl!} 
                                download="generated_dubbing_audio.mp3" 
                                className="flex items-center justify-center gap-2 w-full py-2.5 text-sm font-bold rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80 transition-colors"
                            >
                                <IconDownload /> Download Audio (.mp3)
                            </a>
                        ) : (
                            <button disabled className="w-full py-2.5 text-sm font-medium rounded-md bg-muted text-muted-foreground cursor-not-allowed opacity-50">
                                Download Unavailable
                            </button>
                        )}
                    </div>
                </div>
            </div>

            <div className="flex justify-center pt-8">
                <button onClick={() => { setStep('upload'); setRemasterPlan(null); }} className="px-6 py-2 text-sm font-medium rounded bg-secondary text-secondary-foreground hover:opacity-90">Start New Remaster</button>
            </div>
        </div>
    );

    return (
        <TaskContainer title="Video Remastering Studio" description="Reimagine video visuals and generate synchronized dubbing using Gemini 2.5." onBack={onBack}>
            {error && (
                <div className="mb-6 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                    <div className="flex items-center justify-between">
                         <p className="text-base text-white font-medium tracking-wide drop-shadow-sm flex-1 text-center">
                            {error}
                        </p>
                        <button onClick={() => setError('')} className="text-white/70 hover:text-white text-sm underline ml-4">Dismiss</button>
                    </div>
                </div>
            )}
            
            {step === 'upload' && renderUpload()}
            {step === 'analysis' && renderAnalysis()}
            {step === 'production' && renderProduction()}
            {step === 'studio' && renderStudio()}
            
            <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } } .animate-fade-in { animation: fade-in 0.5s ease-out; }`}</style>
        </TaskContainer>
    );
};

export default VideoRemaster;
