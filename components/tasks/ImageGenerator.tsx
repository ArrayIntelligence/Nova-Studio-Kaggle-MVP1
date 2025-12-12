
import React, { useState } from 'react';
import { generateImage } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

// Icons
const IconWand = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2.5a2.121 2.121 0 0 1 3 3L7 16l-4 1 1-4 10.5-10.5z"/><path d="M10 8l4 4"/><line x1="2" y1="22" x2="22" y2="22"/></svg>;
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;
const IconRefresh = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;
const IconImage = () => <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-muted-foreground opacity-50"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
const IconTrash = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IconSettings = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>;

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>;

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

const ImageGenerator: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { theme } = useTheme();
  const [prompt, setPrompt] = useState('');
  const [image, setImage] = useState<{ file: File, preview: string } | null>(null);
  const [aspectRatio, setAspectRatio] = useState('1:1');
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [generatedImage, setGeneratedImage] = useState<string | null>(null);
  
  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setGeneratedImage(null);
      setImage({
        file,
        preview: URL.createObjectURL(file),
      });
    }
  };

  const handleRemoveImage = () => {
      setImage(null);
      setGeneratedImage(null);
  };

  const handleSubmit = async () => {
    if (!prompt.trim()) {
      setError('Please provide a description for the image you want to create or edit.');
      return;
    }
    
    setIsLoading(true);
    setError('');
    setGeneratedImage(null);

    try {
      const imagePayload = image ? await readFileAsBase64(image.file) : undefined;
      // Pass the aspect ratio config
      const base64Image = await generateImage(prompt, imagePayload, { aspectRatio });
      setGeneratedImage(`data:image/png;base64,${base64Image}`);
    } catch (err: any) {
      console.error("Image generation failed:", err);
      setError(err.message || 'Failed to generate image. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
      setPrompt('');
      setImage(null);
      setGeneratedImage(null);
      setError('');
      setAspectRatio('1:1');
  };

  return (
    <TaskContainer title="Design & Edit Images" description="Professional Image Studio powered by Imagen and Gemini." onBack={onBack}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* LEFT COLUMN: Controls */}
            <div className="lg:col-span-5 space-y-6">
                
                {/* Prompt Section */}
                <div>
                    <label htmlFor="prompt" className="block text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                         <IconWand /> {image ? 'Editing Instruction' : 'Creative Prompt'}
                    </label>
                    <textarea
                        id="prompt"
                        value={prompt}
                        onChange={(e) => setPrompt(e.target.value)}
                        placeholder={image ? 'e.g., Add a futuristic city background...' : 'e.g., A photorealistic portrait of a cat astronaut...'}
                        className="w-full bg-input border border-border rounded-lg px-4 py-3 text-sm min-h-[120px] focus:outline-none focus:ring-2 focus:ring-ring shadow-sm transition-shadow"
                    />
                </div>

                {/* Settings Section (Aspect Ratio) */}
                <div className="bg-card p-4 rounded-lg border border-border space-y-3 shadow-sm">
                    <label className="block text-sm font-bold text-foreground flex items-center gap-2">
                        <IconSettings /> Image Settings
                    </label>
                    <div>
                         <label className="block text-xs font-medium text-muted-foreground mb-1">Aspect Ratio</label>
                         <select 
                            value={aspectRatio} 
                            onChange={(e) => setAspectRatio(e.target.value)} 
                            className="w-full bg-input border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                         >
                             <option value="1:1">Square (1:1)</option>
                             <option value="16:9">Landscape (16:9)</option>
                             <option value="9:16">Portrait (9:16)</option>
                             <option value="4:3">Standard (4:3)</option>
                             <option value="3:4">Portrait Standard (3:4)</option>
                         </select>
                    </div>
                </div>

                {/* Upload Section (Nana Banana) */}
                <div className="bg-card p-4 rounded-lg border border-border space-y-3 shadow-sm">
                    <label className="block text-sm font-bold text-foreground">
                        Image Editing with Nana Banana (Optional for editing)
                    </label>
                    
                    {!image ? (
                        <label className="cursor-pointer group flex flex-col items-center justify-center border-2 border-dashed border-border rounded-lg p-6 hover:border-primary/50 hover:bg-secondary/30 transition-all">
                            <div className="bg-secondary rounded-full p-3 mb-3 group-hover:scale-110 transition-transform">
                                <IconUpload />
                            </div>
                            <span className="text-sm font-semibold text-primary">Choose File</span>
                            <span className="text-xs text-muted-foreground mt-1">JPG or PNG</span>
                            <input type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
                        </label>
                    ) : (
                        <div className="relative group rounded-lg overflow-hidden border border-border">
                            <img src={image.preview} alt="Upload preview" className="w-full h-48 object-cover" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                <button 
                                    onClick={handleRemoveImage}
                                    className="bg-destructive text-white px-4 py-2 rounded-full text-sm font-bold flex items-center gap-2 shadow-lg hover:scale-105 transition-transform"
                                >
                                    <IconTrash /> Remove Image
                                </button>
                            </div>
                        </div>
                    )}
                </div>

                {/* Buttons */}
                <div className="space-y-3 pt-2">
                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className={`w-full inline-flex justify-center items-center gap-2 px-6 py-4 text-lg font-bold text-primary-foreground rounded-lg shadow-xl transform transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:transform-none ${theme.primaryGradientClass}`}
                    >
                        {isLoading ? (
                            <>
                                <LoadingSpinner /> Processing...
                            </>
                        ) : 'Generate Image'}
                    </button>
                    
                    <button 
                        onClick={handleReset} 
                        disabled={isLoading}
                        className="w-full inline-flex justify-center items-center gap-2 px-6 py-3 text-sm font-bold text-foreground bg-secondary border border-border rounded-lg hover:bg-secondary/80 hover:text-primary transition-colors disabled:opacity-50"
                    >
                        <IconRefresh /> Reset All
                    </button>
                </div>

                {/* Robust Error Feedback */}
                {error && (
                    <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                        <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                            {error}
                        </p>
                    </div>
                )}
            </div>

            {/* RIGHT COLUMN: Display / Studio */}
            <div className="lg:col-span-7">
                <div className="h-full min-h-[500px] bg-background/30 rounded-xl border border-border overflow-hidden shadow-inner flex items-center justify-center relative">
                    
                    {/* Background Pattern */}
                    <div className="absolute inset-0 opacity-10 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #888 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>

                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center z-10">
                            <div className="w-16 h-16 mb-4 relative">
                                <div className="absolute inset-0 rounded-full border-4 border-secondary opacity-30"></div>
                                <div className="absolute inset-0 rounded-full border-4 border-t-primary animate-spin"></div>
                            </div>
                            <p className="text-lg font-medium text-foreground">Creating Masterpiece...</p>
                            <p className="text-sm text-muted-foreground animate-pulse">This might take a few seconds.</p>
                        </div>
                    ) : generatedImage ? (
                        <div className="w-full h-full p-4 flex flex-col items-center justify-center animate-[fade-in_0.5s_ease-out]">
                            <img src={generatedImage} alt="Generated result" className="max-w-full max-h-[600px] rounded-lg shadow-2xl object-contain border border-border/50" />
                            <div className="mt-6 flex gap-4">
                                <a 
                                    href={generatedImage} 
                                    download="nova_generated_image.png" 
                                    className={`inline-flex items-center gap-2 px-6 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transition-transform hover:scale-105 ${theme.primaryGradientClass}`}
                                >
                                   <IconDownload /> Download Image
                                </a>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center p-8 z-10">
                            <div className="flex justify-center mb-4">
                                <IconImage />
                            </div>
                            <h3 className="text-xl font-bold text-foreground">Canvas Empty</h3>
                            <p className="text-muted-foreground max-w-xs mx-auto mt-2">
                                Enter a prompt and optionally upload an image to start creating visuals.
                            </p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    </TaskContainer>
  );
};

export default ImageGenerator;
