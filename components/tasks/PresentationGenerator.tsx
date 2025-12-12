
import React, { useState, useRef, ChangeEvent } from 'react';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import { generatePresentationPlan, generateImage, generateSpeech, generateVideo, PresentationPlan } from '../../services/geminiService';

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;

// Helper to access PptxGenJS from global scope
declare global {
    interface Window {
        PptxGenJS: any;
    }
}

interface SlideAsset {
    index: number;
    image?: string; // Base64
    audio?: string; // Base64
    video?: string; // Blob URL
    videoBlob?: Blob; // Actual blob for adding to pptx
}

// Icons
const IconTrash = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const IconPlus = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>;
const IconRefresh = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IconPlay = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>;
const IconEdit = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>;

const PresentationGenerator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const [step, setStep] = useState<'config' | 'planning' | 'generating' | 'editor'>('config');
    
    // Config State
    const [topic, setTopic] = useState('');
    const [style, setStyle] = useState('Professional');
    const [slideCount, setSlideCount] = useState(5);
    const [includeVideo, setIncludeVideo] = useState(false);
    
    // Data State
    const [plan, setPlan] = useState<PresentationPlan | null>(null);
    const [assets, setAssets] = useState<SlideAsset[]>([]);
    const [progressLog, setProgressLog] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    
    // Editor State
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [regeneratingId, setRegeneratingId] = useState<string | null>(null);

    const addLog = (msg: string) => setProgressLog(prev => [...prev, msg]);

    // --- LOGIC: Planning Phase ---

    const handleCreatePlan = async () => {
        if (!topic.trim()) {
            setError('Please enter a topic.');
            return;
        }
        setIsLoading(true);
        setError('');
        try {
            const generatedPlan = await generatePresentationPlan(topic, slideCount, style);
            if (!includeVideo) {
                generatedPlan.slides.forEach(s => s.hasVideo = false);
            }
            setPlan(generatedPlan);
            setStep('planning');
        } catch (e: any) {
            setError(e.message || 'Failed to generate presentation plan.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleUpdateSlidePlan = (index: number, field: keyof PresentationPlan['slides'][0], value: any) => {
        if (!plan) return;
        const newSlides = [...plan.slides];
        newSlides[index] = { ...newSlides[index], [field]: value };
        setPlan({ ...plan, slides: newSlides });
    };

    const handleAddBullet = (index: number) => {
        if (!plan) return;
        const newSlides = [...plan.slides];
        newSlides[index].bullets.push("New point");
        setPlan({ ...plan, slides: newSlides });
    };

    const handleUpdateBullet = (slideIndex: number, bulletIndex: number, value: string) => {
        if (!plan) return;
        const newSlides = [...plan.slides];
        newSlides[slideIndex].bullets[bulletIndex] = value;
        setPlan({ ...plan, slides: newSlides });
    };

    const handleRemoveBullet = (slideIndex: number, bulletIndex: number) => {
        if (!plan) return;
        const newSlides = [...plan.slides];
        newSlides[slideIndex].bullets.splice(bulletIndex, 1);
        setPlan({ ...plan, slides: newSlides });
    };

    const handleAddSlide = () => {
        if (!plan) return;
        const newSlide = {
            title: "New Slide",
            bullets: ["Point 1", "Point 2"],
            imagePrompt: "A generic professional background image",
            speakerNotes: "Add your narration script here.",
            transition: "fade",
            durationSeconds: 10,
            hasVideo: false
        };
        setPlan({ ...plan, slides: [...plan.slides, newSlide] });
    };

    const handleRemoveSlide = (index: number) => {
        if (!plan) return;
        const newSlides = [...plan.slides];
        newSlides.splice(index, 1);
        setPlan({ ...plan, slides: newSlides });
    };

    // --- LOGIC: Generation Phase ---

    const handleGenerateAssets = async () => {
        if (!plan) return;
        setStep('generating');
        setIsLoading(true);
        setProgressLog([]);
        
        // Initialize assets array with existing assets or empty objects
        const newAssets: SlideAsset[] = plan.slides.map((_, i) => {
            return assets.find(a => a.index === i) || { index: i };
        });

        try {
            for (let i = 0; i < plan.slides.length; i++) {
                const slide = plan.slides[i];
                const assetIndex = newAssets.findIndex(a => a.index === i);
                const asset = newAssets[assetIndex];

                // Skip if already generated (unless forced? For now assume fresh gen)
                // Actually, let's regenerate everything to ensure sync with new plan
                
                addLog(`Processing Slide ${i + 1}: ${slide.title}...`);

                // 1. Visuals
                if (!asset.image && !asset.video) {
                    if (slide.hasVideo) {
                        addLog(`> Generating Video (Veo)...`);
                        try {
                            const videoUrls = await generateVideo(slide.imagePrompt); 
                            const videoUrl = videoUrls[0];
                            const res = await fetch(videoUrl);
                            const blob = await res.blob();
                            asset.video = videoUrl;
                            asset.videoBlob = blob;
                        } catch (e) {
                            addLog(`> Video failed, falling back to Image.`);
                            const imgB64 = await generateImage(slide.imagePrompt);
                            asset.image = `data:image/png;base64,${imgB64}`;
                        }
                    } else {
                        addLog(`> Generating Image...`);
                        const imgB64 = await generateImage(slide.imagePrompt);
                        asset.image = `data:image/png;base64,${imgB64}`;
                    }
                }

                // 2. Audio
                if (!asset.audio) {
                    addLog(`> Generating Narration...`);
                    const audioB64 = await generateSpeech(slide.speakerNotes, 'Kore');
                    asset.audio = `data:audio/mp3;base64,${audioB64}`;
                }
            }
            setAssets(newAssets);
            setStep('editor');
        } catch (e: any) {
            setError(e.message || 'Error generating assets.');
            setStep('planning');
        } finally {
            setIsLoading(false);
        }
    };

    // --- LOGIC: Editor Phase (Regeneration/Uploads) ---

    const handleRegenerateVisual = async (index: number) => {
        if (!plan) return;
        const slide = plan.slides[index];
        setRegeneratingId(`visual-${index}`);
        
        try {
            const newAsset = { ...assets.find(a => a.index === index) || { index: index } };
            
            if (slide.hasVideo) {
                 const videoUrls = await generateVideo(slide.imagePrompt); 
                 const videoUrl = videoUrls[0];
                 const res = await fetch(videoUrl);
                 const blob = await res.blob();
                 newAsset.video = videoUrl;
                 newAsset.videoBlob = blob;
                 newAsset.image = undefined; // clear image if we have video
            } else {
                const imgB64 = await generateImage(slide.imagePrompt);
                newAsset.image = `data:image/png;base64,${imgB64}`;
                newAsset.video = undefined;
            }
            
            updateAsset(index, newAsset);
        } catch (e: any) {
            alert("Failed to regenerate visual: " + e.message);
        } finally {
            setRegeneratingId(null);
        }
    };

    const handleRegenerateAudio = async (index: number) => {
        if (!plan) return;
        const slide = plan.slides[index];
        setRegeneratingId(`audio-${index}`);
        
        try {
            const audioB64 = await generateSpeech(slide.speakerNotes, 'Kore');
            const newAsset = { ...assets.find(a => a.index === index) || { index: index } };
            newAsset.audio = `data:audio/mp3;base64,${audioB64}`;
            updateAsset(index, newAsset);
        } catch (e: any) {
             alert("Failed to regenerate audio: " + e.message);
        } finally {
            setRegeneratingId(null);
        }
    };

    const handleUploadAsset = (index: number, type: 'image' | 'video' | 'audio', e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (ev) => {
            const result = ev.target?.result as string;
            const newAsset = { ...assets.find(a => a.index === index) || { index: index } };

            if (type === 'image') {
                newAsset.image = result;
                newAsset.video = undefined;
                newAsset.videoBlob = undefined;
            } else if (type === 'video') {
                newAsset.video = result; // Data URL for preview
                newAsset.videoBlob = file; // Actual file for PPTX
                newAsset.image = undefined;
            } else if (type === 'audio') {
                newAsset.audio = result;
            }
            updateAsset(index, newAsset);
        };
        reader.readAsDataURL(file);
    };

    const updateAsset = (index: number, asset: SlideAsset) => {
        const newAssets = [...assets];
        const existingIdx = newAssets.findIndex(a => a.index === index);
        if (existingIdx >= 0) {
            newAssets[existingIdx] = asset;
        } else {
            newAssets.push(asset);
        }
        setAssets(newAssets);
    };

    const handleDownloadPPTX = async () => {
        if (!plan || !window.PptxGenJS) return;
        
        try {
            const pres = new window.PptxGenJS();
            pres.layout = 'LAYOUT_16x9';
            pres.title = plan.title;
            pres.author = 'Nova Studio AI';

            for (let i = 0; i < plan.slides.length; i++) {
                const slidePlan = plan.slides[i];
                const slideAssets = assets.find(a => a.index === i);
                
                const slide = pres.addSlide();
                
                if (slidePlan.transition) {
                    slide.transition = { type: slidePlan.transition as any, duration: 1000 };
                }
                slide.background = { color: 'F1F1F1' };

                // Title
                slide.addText(slidePlan.title, { x: 0.5, y: 0.3, w: '90%', h: 0.8, fontSize: 32, bold: true, color: '363636', fontFace: 'Arial' });

                // Bullets
                slide.addText(slidePlan.bullets.map(b => ({ text: b, options: { breakLine: true } })), { x: 0.5, y: 1.3, w: 4.5, h: 4, fontSize: 18, color: '505050', bullet: true, fontFace: 'Arial' });

                // Visuals
                if (slideAssets?.video && slideAssets.videoBlob) {
                     const reader = new FileReader();
                     const base64VideoPromise = new Promise<string>((resolve) => {
                         reader.onloadend = () => resolve(reader.result as string);
                         reader.readAsDataURL(slideAssets.videoBlob!);
                     });
                     const base64Video = await base64VideoPromise;
                     slide.addMedia({ type: 'video', data: base64Video, x: 5.5, y: 1.3, w: 4.5, h: 3.5 });
                } else if (slideAssets?.image) {
                    slide.addImage({ data: slideAssets.image, x: 5.5, y: 1.3, w: 4.5, h: 3.5 });
                }

                // Audio
                slide.addNotes(slidePlan.speakerNotes);
                if (slideAssets?.audio) {
                    slide.addMedia({ type: 'audio', data: slideAssets.audio, x: 0.5, y: 0.5, w: 0.5, h: 0.5, options: { isHidden: true, autoPlay: true } });
                }
            }
            pres.writeFile({ fileName: `${plan.title.replace(/\s+/g, '_')}.pptx` });

        } catch (e: any) {
            console.error(e);
            alert("Error generating PowerPoint file: " + e.message);
        }
    };


    // --- VIEW: Config ---
    const renderConfig = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1">Presentation Topic</label>
                        <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g., How to Clean a Kitchen Efficiently" className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                    <div>
                         <label className="block text-sm font-medium text-foreground mb-1">Style / Tone</label>
                         <select value={style} onChange={(e) => setStyle(e.target.value)} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                             <option value="Professional">Professional</option>
                             <option value="Creative">Creative</option>
                             <option value="Educational">Educational</option>
                             <option value="Fun & Energetic">Fun & Energetic</option>
                         </select>
                    </div>
                </div>
                <div className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-foreground mb-1">Number of Slides</label>
                        <input type="number" min="3" max="15" value={slideCount} onChange={(e) => setSlideCount(parseInt(e.target.value))} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring" />
                    </div>
                    <div className="flex items-center space-x-2 pt-8">
                        <input type="checkbox" id="videoCheck" checked={includeVideo} onChange={(e) => setIncludeVideo(e.target.checked)} className="rounded border-border bg-input" />
                        <label htmlFor="videoCheck" className="text-sm font-medium text-foreground">Include Video (Veo) <span className="text-xs text-muted-foreground ml-1">(Increases generation time)</span></label>
                    </div>
                </div>
            </div>
            {error && (
                <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                    <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                        {error}
                    </p>
                </div>
            )}
            <div className="flex justify-end pt-4">
                 <button onClick={handleCreatePlan} disabled={isLoading} className={`inline-flex items-center gap-2 px-8 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 disabled:opacity-50 ${theme.primaryGradientClass}`}>
                    {isLoading ? <LoadingSpinner /> : 'Create Plan'}
                </button>
            </div>
        </div>
    );

    // --- VIEW: Planning (Editable) ---
    const renderPlanning = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="flex justify-between items-center border-b border-border pb-2">
                <h3 className="text-lg font-semibold">Edit Presentation Plan</h3>
                <button onClick={handleAddSlide} className="flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-md bg-secondary text-secondary-foreground hover:opacity-90">
                    <IconPlus /> Add Slide
                </button>
            </div>
            <div className="space-y-6 max-h-[500px] overflow-y-auto pr-2">
                {plan?.slides.map((slide, idx) => (
                    <div key={idx} className="bg-card/50 p-4 rounded-lg border border-border space-y-4">
                        <div className="flex justify-between items-center gap-4">
                            <h4 className="font-bold text-primary shrink-0">Slide {idx + 1}</h4>
                            <input 
                                type="text" 
                                value={slide.title} 
                                onChange={(e) => handleUpdateSlidePlan(idx, 'title', e.target.value)}
                                className="w-full bg-input border border-border rounded-md px-2 py-1 text-sm font-bold"
                            />
                            <button onClick={() => handleRemoveSlide(idx)} className="text-destructive hover:bg-destructive/10 p-1 rounded"><IconTrash /></button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {/* Left Col: Text */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Bullet Points</label>
                                {slide.bullets.map((bullet, bIdx) => (
                                    <div key={bIdx} className="flex gap-2">
                                        <input 
                                            value={bullet}
                                            onChange={(e) => handleUpdateBullet(idx, bIdx, e.target.value)}
                                            className="w-full bg-input border border-border rounded-md px-2 py-1 text-sm"
                                        />
                                        <button onClick={() => handleRemoveBullet(idx, bIdx)} className="text-muted-foreground hover:text-destructive"><IconTrash /></button>
                                    </div>
                                ))}
                                <button onClick={() => handleAddBullet(idx)} className="text-xs text-primary hover:underline flex items-center gap-1"><IconPlus /> Add Bullet</button>
                                
                                <label className="text-xs font-semibold text-muted-foreground uppercase block mt-3">Speaker Notes</label>
                                <textarea 
                                    value={slide.speakerNotes}
                                    onChange={(e) => handleUpdateSlidePlan(idx, 'speakerNotes', e.target.value)}
                                    className="w-full bg-input border border-border rounded-md px-2 py-1 text-sm min-h-[60px]"
                                />
                            </div>

                            {/* Right Col: Visuals & Settings */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-muted-foreground uppercase">Image/Video Prompt</label>
                                <textarea 
                                    value={slide.imagePrompt}
                                    onChange={(e) => handleUpdateSlidePlan(idx, 'imagePrompt', e.target.value)}
                                    className="w-full bg-input border border-border rounded-md px-2 py-1 text-sm min-h-[60px]"
                                />
                                <div className="grid grid-cols-2 gap-2 mt-2">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground">Transition</label>
                                        <select value={slide.transition} onChange={(e) => handleUpdateSlidePlan(idx, 'transition', e.target.value)} className="w-full bg-input border border-border rounded-md px-2 py-1 text-xs">
                                            <option value="none">None</option>
                                            <option value="fade">Fade</option>
                                            <option value="push">Push</option>
                                            <option value="wipe">Wipe</option>
                                            <option value="zoom">Zoom</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground">Duration (s)</label>
                                        <input type="number" value={slide.durationSeconds} onChange={(e) => handleUpdateSlidePlan(idx, 'durationSeconds', parseInt(e.target.value))} className="w-full bg-input border border-border rounded-md px-2 py-1 text-xs" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 pt-2">
                                    <input type="checkbox" id={`hasVideo-${idx}`} checked={slide.hasVideo} onChange={(e) => handleUpdateSlidePlan(idx, 'hasVideo', e.target.checked)} className="rounded border-border" />
                                    <label htmlFor={`hasVideo-${idx}`} className="text-xs font-medium">Generate Video for this slide</label>
                                </div>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
            <div className="flex justify-between pt-4 border-t border-border">
                <button onClick={() => setStep('config')} className="px-6 py-2 text-sm font-semibold rounded-md bg-secondary text-secondary-foreground hover:opacity-90">Back to Config</button>
                <button onClick={handleGenerateAssets} className={`inline-flex items-center gap-2 px-8 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 ${theme.primaryGradientClass}`}>
                    Generate Assets
                </button>
            </div>
        </div>
    );

    // --- VIEW: Generating ---
    const renderGenerating = () => (
        <div className="flex flex-col items-center justify-center py-12 animate-fade-in">
            <div className="w-16 h-16 mb-6"><div className="animate-spin rounded-full h-full w-full border-b-4 border-primary"></div></div>
            <h3 className="text-xl font-bold mb-2">Generating Assets...</h3>
            <p className="text-muted-foreground mb-6">Creating custom visuals and audio. Please wait.</p>
            <div className="w-full max-w-lg bg-secondary/30 rounded-md p-4 h-48 overflow-y-auto font-mono text-xs border border-border">
                {progressLog.map((log, i) => <div key={i} className="mb-1">{log}</div>)}
            </div>
        </div>
    );

    // --- VIEW: Editor (Post-Gen) ---
    const renderEditor = () => {
        if (!plan) return null;
        const currentSlide = plan.slides[activeSlideIndex];
        const currentAsset = assets.find(a => a.index === activeSlideIndex) || { index: activeSlideIndex };

        return (
            <div className="animate-fade-in flex flex-col h-[700px] border border-border rounded-lg overflow-hidden bg-card/30">
                {/* Header */}
                <div className="p-4 border-b border-border bg-card flex justify-between items-center">
                    <h3 className="font-bold text-lg">Deck Editor</h3>
                    <div className="flex gap-2">
                        <button onClick={() => setStep('planning')} className="px-4 py-2 text-sm rounded bg-secondary text-secondary-foreground hover:opacity-90">Back to Plan</button>
                        <button onClick={handleDownloadPPTX} className={`px-4 py-2 text-sm font-bold text-primary-foreground rounded bg-primary hover:opacity-90 flex items-center gap-2 ${theme.primaryGradientClass}`}>
                             <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg> Download .pptx
                        </button>
                    </div>
                </div>

                <div className="flex flex-1 overflow-hidden">
                    {/* Sidebar Thumbnails */}
                    <div className="w-48 bg-background/50 border-r border-border overflow-y-auto p-2 space-y-2">
                        {plan.slides.map((slide, idx) => (
                            <div 
                                key={idx} 
                                onClick={() => setActiveSlideIndex(idx)}
                                className={`p-2 rounded cursor-pointer border-2 transition-all ${activeSlideIndex === idx ? 'border-primary bg-primary/10' : 'border-transparent hover:bg-secondary'}`}
                            >
                                <div className="text-xs font-bold mb-1 truncate">#{idx+1} {slide.title}</div>
                                <div className="aspect-video bg-muted rounded overflow-hidden relative">
                                    {assets.find(a => a.index === idx)?.image && <img src={assets.find(a => a.index === idx)?.image} className="w-full h-full object-cover" />}
                                    {assets.find(a => a.index === idx)?.video && <video src={assets.find(a => a.index === idx)?.video} className="w-full h-full object-cover" />}
                                </div>
                            </div>
                        ))}
                    </div>

                    {/* Main Editor Canvas */}
                    <div className="flex-1 overflow-y-auto p-6 space-y-6">
                        {/* Slide Title & Text */}
                        <div className="bg-card p-4 rounded-lg border border-border">
                            <h4 className="text-sm font-bold text-muted-foreground uppercase mb-2 flex items-center gap-2"><IconEdit /> Content</h4>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold">Title</label>
                                    <input value={currentSlide.title} onChange={(e) => handleUpdateSlidePlan(activeSlideIndex, 'title', e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 font-bold" />
                                </div>
                                <div>
                                    <label className="text-xs font-semibold">Bullets</label>
                                    {currentSlide.bullets.map((b, i) => (
                                        <div key={i} className="flex gap-2 mb-1">
                                            <input value={b} onChange={(e) => handleUpdateBullet(activeSlideIndex, i, e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-sm" />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Visual Asset */}
                        <div className="bg-card p-4 rounded-lg border border-border">
                            <h4 className="text-sm font-bold text-muted-foreground uppercase mb-2 flex items-center gap-2"><IconEdit /> Visual Asset</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="aspect-video bg-black/5 rounded-lg border border-border flex items-center justify-center overflow-hidden relative group">
                                    {currentAsset.video ? (
                                        <video src={currentAsset.video} controls className="w-full h-full object-contain" />
                                    ) : currentAsset.image ? (
                                        <img src={currentAsset.image} className="w-full h-full object-contain" />
                                    ) : (
                                        <span className="text-muted-foreground text-sm">No Asset</span>
                                    )}
                                    {regeneratingId === `visual-${activeSlideIndex}` && (
                                        <div className="absolute inset-0 bg-background/80 flex items-center justify-center"><LoadingSpinner /></div>
                                    )}
                                </div>
                                <div className="space-y-4">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground">Prompt</label>
                                        <textarea value={currentSlide.imagePrompt} onChange={(e) => handleUpdateSlidePlan(activeSlideIndex, 'imagePrompt', e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-xs min-h-[60px]" />
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button onClick={() => handleRegenerateVisual(activeSlideIndex)} disabled={!!regeneratingId} className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded bg-secondary hover:opacity-90">
                                            <IconRefresh /> Regenerate
                                        </button>
                                        <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded bg-secondary hover:opacity-90 cursor-pointer">
                                            <IconUpload /> Upload Image
                                            <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadAsset(activeSlideIndex, 'image', e)} />
                                        </label>
                                        <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded bg-secondary hover:opacity-90 cursor-pointer">
                                            <IconUpload /> Upload Video
                                            <input type="file" accept="video/*" className="hidden" onChange={(e) => handleUploadAsset(activeSlideIndex, 'video', e)} />
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Audio Asset */}
                        <div className="bg-card p-4 rounded-lg border border-border">
                            <h4 className="text-sm font-bold text-muted-foreground uppercase mb-2 flex items-center gap-2"><IconEdit /> Audio Narration</h4>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="flex items-center gap-2 bg-input p-2 rounded border border-border">
                                    {currentAsset.audio ? (
                                        <audio src={currentAsset.audio} controls className="w-full h-8" />
                                    ) : <span className="text-xs text-muted-foreground">No Audio</span>}
                                    {regeneratingId === `audio-${activeSlideIndex}` && <LoadingSpinner />}
                                </div>
                                <div className="space-y-4">
                                     <div>
                                        <label className="text-xs font-semibold text-muted-foreground">Speaker Notes</label>
                                        <textarea value={currentSlide.speakerNotes} onChange={(e) => handleUpdateSlidePlan(activeSlideIndex, 'speakerNotes', e.target.value)} className="w-full bg-input border border-border rounded px-2 py-1 text-xs min-h-[60px]" />
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                        <button onClick={() => handleRegenerateAudio(activeSlideIndex)} disabled={!!regeneratingId} className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded bg-secondary hover:opacity-90">
                                            <IconRefresh /> Regenerate
                                        </button>
                                         <label className="flex items-center gap-2 px-3 py-2 text-xs font-medium rounded bg-secondary hover:opacity-90 cursor-pointer">
                                            <IconUpload /> Upload Audio
                                            <input type="file" accept="audio/*" className="hidden" onChange={(e) => handleUploadAsset(activeSlideIndex, 'audio', e)} />
                                        </label>
                                    </div>
                                </div>
                            </div>
                        </div>

                    </div>
                </div>
            </div>
        );
    };

    return (
        <TaskContainer title="Create Presentation" description="Generate and edit full PowerPoint decks with AI assets." onBack={onBack}>
            {step === 'config' && renderConfig()}
            {step === 'planning' && renderPlanning()}
            {step === 'generating' && renderGenerating()}
            {step === 'editor' && renderEditor()}
            <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } } .animate-fade-in { animation: fade-in 0.5s ease-out; }`}</style>
        </TaskContainer>
    );
};

export default PresentationGenerator;
