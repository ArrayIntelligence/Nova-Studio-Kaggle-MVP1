
import React, { useState, useContext, useRef, useEffect } from 'react';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import { generateWithSearch, generateFilename } from '../../services/geminiService';
import { InteractiveGuideContext } from '../../contexts/InteractiveGuideContext';

enum TrendTask {
  DiscussEvents = 'Discuss current events',
  CiteNews = 'Cite current news',
  FactCheck = 'Fact-check information',
  FindTrends = 'Find current trends',
  Research = 'Research topics',
}

// Icons
const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IconGlobe = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>;
const IconUpload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>;

const TrendAnalysis: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const guideContext = useContext(InteractiveGuideContext);
    
    // State
    const [task, setTask] = useState<TrendTask>(TrendTask.DiscussEvents);
    const [prompt, setPrompt] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [result, setResult] = useState<any | null>(null);
    const [resultTitle, setResultTitle] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const notifiedOnPrompt = useRef(false);

    useEffect(() => {
        if (!prompt) notifiedOnPrompt.current = false;
    }, [prompt]);

    const handleTaskChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        setTask(e.target.value as TrendTask);
        guideContext?.notifyAction('trend-task-select', 'change');
    };

    const handlePromptInput = (e: React.FormEvent<HTMLTextAreaElement>) => {
        const newPrompt = e.currentTarget.value;
        setPrompt(newPrompt);
        if (!notifiedOnPrompt.current && newPrompt.length > 20) {
            guideContext?.notifyAction('trend-prompt-textarea', 'input');
            notifiedOnPrompt.current = true;
        }
    };

    const readFileAsBase64 = (file: File): Promise<{ data: string, mimeType: string }> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve({ data: (reader.result as string).split(',')[1], mimeType: file.type });
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    const handleGenerate = async () => {
        if (!prompt) return;
        setIsLoading(true);
        setResult(null);
        guideContext?.notifyAction('trend-generate-button', 'click');
        
        try {
            const imagePayload = imageFile ? await readFileAsBase64(imageFile) : undefined;
            const fullPrompt = `Task: ${task}\n\n${prompt}`;
            const response = await generateWithSearch(fullPrompt, imagePayload);
            setResult(response);
            if (response && response.text) {
                generateFilename(response.text).then(setResultTitle);
            }
        } catch (error) {
            console.error("Generation failed:", error);
            setResult({ error: "Failed to generate content. Please try again." });
        } finally {
            setIsLoading(false);
        }
    };

    const handleDownload = (format: 'md' | 'doc' | 'csv') => {
        if (!result || !result.text) return;
        const link = document.createElement('a');
        let content = result.text;
        const filename = `Trend_${resultTitle || 'Result'}.${format}`;
        let type = 'text/plain';

        if (format === 'doc') {
             type = 'application/msword';
             content = `<html><body>${content.replace(/\n/g, '<br/>')}</body></html>`;
        } else if (format === 'csv') {
             type = 'text/csv';
        }

        const blob = new Blob([content], { type: `${type};charset=utf-8;` });
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
    };

    return (
        <TaskContainer title="Trend Module" description="Search for content, information, and sources online using multimodal prompts." onBack={onBack}>
            <div id="trend-module-container" className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* LEFT: Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-card p-4 rounded-lg border border-border space-y-4">
                        <div>
                            <label className="block text-sm font-bold mb-2">Select Task</label>
                            <select id="trend-task-select" value={task} onChange={handleTaskChange} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                                {Object.values(TrendTask).map(t => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-2">Search Prompt</label>
                            <textarea id="trend-prompt-textarea" value={prompt} onInput={handlePromptInput} rows={6} placeholder="e.g., What are the latest trends in AI development?" className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"></textarea>
                        </div>
                        <div>
                            <label className="block text-sm font-bold mb-2 flex items-center gap-2"><IconUpload /> Upload Image (Optional)</label>
                            <input type="file" accept="image/*" onChange={(e) => setImageFile(e.target.files ? e.target.files[0] : null)} className="w-full text-xs text-muted-foreground file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-secondary file:text-secondary-foreground hover:file:bg-secondary/80 cursor-pointer"/>
                        </div>
                    </div>

                    <button id="trend-generate-button" onClick={handleGenerate} disabled={isLoading || !prompt} className={`w-full py-4 font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow-lg hover:scale-[1.02] ${theme.primaryGradientClass} text-primary-foreground disabled:opacity-50`}>
                        {isLoading ? <LoadingSpinner /> : 'Search & Analyze'}
                    </button>
                </div>

                {/* RIGHT: Results */}
                <div id="trend-result-card" className="lg:col-span-8 flex flex-col h-full min-h-[600px] bg-background/30 rounded-xl border border-border overflow-hidden shadow-inner relative">
                    <div className="p-4 border-b border-border bg-card/50 flex justify-between items-center">
                        <h4 className="font-bold text-lg flex items-center gap-2"><IconGlobe /> Insights & Analysis</h4>
                        {result && !result.error && (
                            <div className="flex gap-2">
                                <button onClick={() => handleDownload('md')} className="px-3 py-1.5 text-xs rounded bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-1"><IconDownload/> MD</button>
                                <button onClick={() => handleDownload('doc')} className="px-3 py-1.5 text-xs rounded bg-secondary text-secondary-foreground hover:opacity-90 flex items-center gap-1"><IconDownload/> DOC</button>
                            </div>
                        )}
                    </div>

                    {result ? (
                        result.error ? (
                            <div className="flex-1 flex items-center justify-center p-8">
                                <p className="text-destructive font-medium">{result.error}</p>
                            </div>
                        ) : (
                            <div className="flex-grow flex flex-col overflow-hidden">
                                <div className="flex-grow overflow-y-auto p-6 prose prose-invert max-w-none">
                                    <p className="whitespace-pre-wrap leading-relaxed">{result.text}</p>
                                </div>
                                
                                {result.citations?.length > 0 && (
                                    <div className="p-4 border-t border-border bg-card/30 max-h-[150px] overflow-y-auto">
                                        <h5 className="font-bold text-xs uppercase text-muted-foreground mb-2">Sources</h5>
                                        <div className="flex flex-wrap gap-2">
                                            {result.citations.map((cite: any, i: number) => cite.web?.uri && (
                                                <a key={i} href={cite.web.uri} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-3 py-2 bg-secondary/50 hover:bg-secondary rounded border border-border transition-colors text-xs max-w-[200px]">
                                                    <span className="truncate flex-1 font-medium">{cite.web.title}</span>
                                                    <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="opacity-50"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                                                </a>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    ) : (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground">
                            {isLoading ? (
                                <>
                                    <div className="w-12 h-12 mb-4"><LoadingSpinner /></div>
                                    <p className="animate-pulse">Browsing the web for answers...</p>
                                </>
                            ) : (
                                <>
                                    <IconGlobe />
                                    <p className="mt-2 font-medium">Enter a prompt to start researching.</p>
                                </>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </TaskContainer>
    );
};

export default TrendAnalysis;
