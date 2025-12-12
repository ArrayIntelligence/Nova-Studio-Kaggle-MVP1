
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { generateVideo } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

// --- ICONS ---
const IconPlay = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconPause = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>;
const IconStop = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="4" y="4" width="16" height="16"/></svg>;
const IconRewind = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 19 2 12 11 5 11 19"></polygon><polygon points="22 19 13 12 22 5 22 19"></polygon></svg>;
const IconForward = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 19 22 12 13 5 13 19"></polygon><polygon points="2 19 11 12 2 5 2 19"></polygon></svg>;
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IconTrash = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const IconFilm = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>;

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

const VideoGenerator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { theme } = useTheme();
  const [apiKeySelected, setApiKeySelected] = useState(false);
  
  // Inputs
  const [prompt, setPrompt] = useState('');
  const [startImage, setStartImage] = useState<{ file: File, preview: string } | null>(null);
  const [endImage, setEndImage] = useState<{ file: File, preview: string } | null>(null);
  
  // Config
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [resolution, setResolution] = useState('720p');
  const [numberOfVideos, setNumberOfVideos] = useState(1);
  const [hasAudio, setHasAudio] = useState(false);
  
  // Generation State
  const [isLoading, setIsLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [generatedVideos, setGeneratedVideos] = useState<string[]>([]);
  const [selectedVideoIndex, setSelectedVideoIndex] = useState(0);

  // Player State
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  const checkApiKey = useCallback(async () => {
    try {
      const hasKey = await window.aistudio.hasSelectedApiKey();
      setApiKeySelected(hasKey);
    } catch (e) {
      console.error("Error checking for API key:", e);
      setApiKeySelected(false);
    }
  }, []);

  useEffect(() => {
    checkApiKey();
  }, [checkApiKey]);

  const handleSelectKey = async () => {
    try {
      await window.aistudio.openSelectKey();
      setApiKeySelected(true);
    } catch (e) {
      setError("Could not open the API key selection dialog.");
    }
  };

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>, type: 'start' | 'end') => {
    const file = event.target.files?.[0];
    if (file) {
      const imgObj = { file, preview: URL.createObjectURL(file) };
      if (type === 'start') setStartImage(imgObj);
      else setEndImage(imgObj);
    }
  };

  const handleRemoveImage = (type: 'start' | 'end') => {
      if (type === 'start') setStartImage(null);
      else setEndImage(null);
  };

  const handleSubmit = async () => {
    if (!prompt.trim() && !startImage) {
      setError('Please provide a text prompt or a start image.');
      return;
    }
    
    setIsLoading(true);
    setProgress(0);
    setError('');
    setGeneratedVideos([]);

    // Simulate progress
    const interval = setInterval(() => {
        setProgress(prev => (prev < 90 ? prev + 1 : prev));
    }, 1000); // 1% per second-ish, roughly 1.5 mins max

    try {
      const startPayload = startImage ? await readFileAsBase64(startImage.file) : undefined;
      const endPayload = endImage ? await readFileAsBase64(endImage.file) : undefined;
      
      const config = { 
          aspectRatio, 
          resolution,
          numberOfVideos
          // Note: 'hasAudio' is not currently a direct config param for Veo preview in this SDK version,
          // but we capture user intent. Some future models might imply audio.
      };

      const videos = await generateVideo(prompt, startPayload, endPayload, config);
      setGeneratedVideos(videos);
      setSelectedVideoIndex(0);
      setProgress(100);
    } catch (err: any) {
      console.error("Video generation failed:", err);
      let errorMessage = "An unexpected error occurred.";
      if (typeof err.message === 'string') {
          if (err.message.includes("Requested entity was not found")) {
              errorMessage = "Invalid API key. Please select a valid key.";
              setApiKeySelected(false);
          } else {
              errorMessage = err.message;
          }
      }
      setError(errorMessage);
    } finally {
      clearInterval(interval);
      setIsLoading(false);
    }
  };

  // Player Controls
  const togglePlay = () => {
      if (!videoRef.current) return;
      if (isPlaying) videoRef.current.pause();
      else videoRef.current.play();
      setIsPlaying(!isPlaying);
  };

  const stopVideo = () => {
      if (!videoRef.current) return;
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
      setIsPlaying(false);
  };

  const seek = (seconds: number) => {
      if (!videoRef.current) return;
      videoRef.current.currentTime = Math.min(Math.max(videoRef.current.currentTime + seconds, 0), duration);
  };

  const handleTimeUpdate = () => {
      if (videoRef.current) setCurrentTime(videoRef.current.currentTime);
  };
  
  const handleLoadedMetadata = () => {
       if (videoRef.current) setDuration(videoRef.current.duration);
  };

  const formatTime = (time: number) => {
      const minutes = Math.floor(time / 60);
      const seconds = Math.floor(time % 60);
      return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
  };

  // --- Views ---

  if (!apiKeySelected) {
    return (
      <TaskContainer title="Generate Videos" description="Professional AI Video Studio using Veo 3.1." onBack={onBack}>
        <div className="text-center bg-secondary/50 p-8 rounded-lg">
            <h3 className="text-xl font-semibold text-secondary-foreground mb-4">API Key Required</h3>
            <p className="text-muted-foreground mb-6">The Veo model requires a paid API key.</p>
            <button onClick={handleSelectKey} className={`px-6 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg ${theme.primaryGradientClass}`}>Select API Key</button>
        </div>
      </TaskContainer>
    );
  }

  return (
    <TaskContainer title="Generate Videos" description="Professional AI Video Studio using Veo 3.1." onBack={onBack}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* LEFT COLUMN: Controls & Inputs */}
        <div className="lg:col-span-4 space-y-6">

            {/* Multimodal Inputs */}
            <div className="grid grid-cols-2 gap-4">
                {/* Start Frame */}
                <div className="space-y-2">
                    <label className="block text-xs font-bold text-muted-foreground uppercase">Start Frame</label>
                    <div className="relative group aspect-video bg-secondary/30 border-2 border-dashed border-border rounded-lg overflow-hidden flex items-center justify-center hover:border-primary/50 transition-colors">
                        {startImage ? (
                            <>
                                <img src={startImage.preview} className="w-full h-full object-cover" />
                                <button onClick={() => handleRemoveImage('start')} className="absolute top-1 right-1 p-1 bg-destructive text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><IconTrash /></button>
                            </>
                        ) : (
                            <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                                <IconUpload />
                                <span className="text-[10px] mt-1 text-muted-foreground">Upload</span>
                                <input type="file" accept="image/*" onChange={(e) => handleImageChange(e, 'start')} className="hidden" />
                            </label>
                        )}
                    </div>
                </div>
                {/* End Frame */}
                 <div className="space-y-2">
                    <label className="block text-xs font-bold text-muted-foreground uppercase">End Frame (Opt)</label>
                    <div className="relative group aspect-video bg-secondary/30 border-2 border-dashed border-border rounded-lg overflow-hidden flex items-center justify-center hover:border-primary/50 transition-colors">
                        {endImage ? (
                            <>
                                <img src={endImage.preview} className="w-full h-full object-cover" />
                                <button onClick={() => handleRemoveImage('end')} className="absolute top-1 right-1 p-1 bg-destructive text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"><IconTrash /></button>
                            </>
                        ) : (
                            <label className="cursor-pointer w-full h-full flex flex-col items-center justify-center">
                                <IconUpload />
                                <span className="text-[10px] mt-1 text-muted-foreground">Upload</span>
                                <input type="file" accept="image/*" onChange={(e) => handleImageChange(e, 'end')} className="hidden" />
                            </label>
                        )}
                    </div>
                </div>
            </div>
            
            {/* Prompt */}
            <div>
                <label className="block text-sm font-bold text-foreground mb-2">Creative Prompt</label>
                <textarea
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder="Describe the video you want to generate (e.g., A cinematic drone shot of a futuristic city...)"
                    className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-ring"
                />
            </div>

            {/* Configuration */}
            <div className="bg-card p-4 rounded-lg border border-border space-y-4">
                <h4 className="text-sm font-bold text-foreground flex items-center gap-2"><IconFilm /> Settings</h4>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-xs font-medium text-muted-foreground mb-1">Aspect Ratio</label>
                        <select value={aspectRatio} onChange={e => setAspectRatio(e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-sm">
                            <option value="16:9">16:9 Landscape</option>
                            <option value="9:16">9:16 Portrait</option>
                            <option value="1:1">1:1 Square</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-xs font-medium text-muted-foreground mb-1">Resolution</label>
                        <select value={resolution} onChange={e => setResolution(e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-sm">
                            <option value="720p">720p HD</option>
                            <option value="1080p">1080p FHD</option>
                        </select>
                    </div>
                </div>
                
                 <div>
                    <label className="block text-xs font-medium text-muted-foreground mb-1">Outputs to Generate</label>
                    <div className="flex items-center gap-3">
                        <input 
                            type="range" min="1" max="4" step="1" 
                            value={numberOfVideos} 
                            onChange={(e) => setNumberOfVideos(parseInt(e.target.value))}
                            className="flex-1 accent-primary"
                        />
                        <span className="text-sm font-bold w-4 text-center">{numberOfVideos}</span>
                    </div>
                </div>

                <div className="flex items-center justify-between">
                     <label className="text-sm font-medium text-muted-foreground">Generate Audio?</label>
                     <input type="checkbox" checked={hasAudio} onChange={e => setHasAudio(e.target.checked)} className="rounded border-border accent-primary w-4 h-4" />
                </div>
            </div>

            <button
                onClick={handleSubmit}
                disabled={isLoading}
                className={`w-full py-4 text-lg font-bold text-primary-foreground rounded-lg shadow-xl transform transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:transform-none ${theme.primaryGradientClass}`}
            >
                {isLoading ? 'Processing...' : 'Generate Video'}
            </button>
            
            {/* Error Message Display */}
            {error && (
                <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                    <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                        {error}
                    </p>
                </div>
            )}
        </div>


        {/* RIGHT COLUMN: Studio / Player */}
        <div className="lg:col-span-8 flex flex-col h-full min-h-[500px] bg-background border border-border rounded-xl overflow-hidden shadow-2xl relative">
            
            {/* Loading Overlay with Progress */}
            {isLoading && (
                <div className="absolute inset-0 z-50 bg-background/90 backdrop-blur-sm flex flex-col items-center justify-center p-8">
                    <div className="w-full max-w-md space-y-4 text-center">
                        <div className="flex justify-between text-sm font-medium text-muted-foreground">
                            <span>Generating...</span>
                            <span>{progress}%</span>
                        </div>
                        <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                            <div className="h-full bg-primary transition-all duration-300 ease-out" style={{ width: `${progress}%` }}></div>
                        </div>
                        <p className="text-xs text-muted-foreground animate-pulse">Veo is rendering your vision. This may take a minute.</p>
                    </div>
                </div>
            )}

            {/* Main Player Area */}
            <div className="flex-1 bg-black relative flex items-center justify-center group">
                {generatedVideos.length > 0 ? (
                    <video 
                        ref={videoRef}
                        src={generatedVideos[selectedVideoIndex]} 
                        className="max-h-full max-w-full"
                        onTimeUpdate={handleTimeUpdate}
                        onLoadedMetadata={handleLoadedMetadata}
                        onClick={togglePlay}
                    />
                ) : (
                    <div className="text-center text-muted-foreground p-8">
                        <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-secondary/20 flex items-center justify-center">
                            <IconFilm />
                        </div>
                        <h3 className="text-xl font-semibold">Ready to Create</h3>
                        <p>Configure your settings and press Generate.</p>
                    </div>
                )}
            </div>

            {/* Professional Controls */}
            <div className="bg-card border-t border-border p-4">
                 {/* Scrubber */}
                 <div className="flex items-center gap-3 mb-2 text-xs font-mono text-muted-foreground">
                    <span>{formatTime(currentTime)}</span>
                    <input 
                        type="range" 
                        min="0" 
                        max={duration || 100} 
                        value={currentTime}
                        onChange={(e) => {
                             const val = parseFloat(e.target.value);
                             setCurrentTime(val);
                             if (videoRef.current) videoRef.current.currentTime = val;
                        }}
                        className="flex-1 accent-primary h-1 bg-secondary rounded cursor-pointer"
                        disabled={generatedVideos.length === 0}
                    />
                    <span>{formatTime(duration)}</span>
                 </div>

                 <div className="flex items-center justify-between">
                     {/* Playback Buttons */}
                     <div className="flex items-center gap-2">
                         <button onClick={() => seek(-5)} disabled={generatedVideos.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Back 5s"><IconRewind /></button>
                         <button onClick={stopVideo} disabled={generatedVideos.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Stop"><IconStop /></button>
                         <button onClick={togglePlay} disabled={generatedVideos.length === 0} className={`p-3 rounded-full text-white shadow-lg transition-transform hover:scale-110 ${theme.primaryGradientClass}`}>
                             {isPlaying ? <IconPause /> : <IconPlay />}
                         </button>
                         <button onClick={() => seek(5)} disabled={generatedVideos.length === 0} className="p-2 rounded-full hover:bg-secondary text-foreground transition-colors" title="Forward 5s"><IconForward /></button>
                     </div>

                     {/* Actions */}
                     <div className="flex items-center gap-3">
                         {generatedVideos.length > 0 && (
                             <a 
                                href={generatedVideos[selectedVideoIndex]} 
                                download={`generated_video_${selectedVideoIndex + 1}.mp4`}
                                className="flex items-center gap-2 px-4 py-2 text-sm font-bold bg-secondary text-secondary-foreground rounded hover:bg-secondary/80 transition-colors"
                             >
                                 Download
                             </a>
                         )}
                     </div>
                 </div>
            </div>

            {/* Gallery (if multiple) */}
            {generatedVideos.length > 1 && (
                <div className="p-4 border-t border-border bg-background/50 flex gap-4 overflow-x-auto">
                    {generatedVideos.map((vid, idx) => (
                        <div 
                            key={idx} 
                            onClick={() => { setSelectedVideoIndex(idx); setIsPlaying(false); }}
                            className={`w-24 aspect-video bg-black rounded cursor-pointer border-2 overflow-hidden relative ${selectedVideoIndex === idx ? 'border-primary' : 'border-transparent opacity-60 hover:opacity-100'}`}
                        >
                            <video src={vid} className="w-full h-full object-cover" />
                            <div className="absolute top-1 left-1 bg-black/60 text-white text-[10px] px-1 rounded">#{idx+1}</div>
                        </div>
                    ))}
                </div>
            )}
        </div>
      </div>
    </TaskContainer>
  );
};

export default VideoGenerator;
