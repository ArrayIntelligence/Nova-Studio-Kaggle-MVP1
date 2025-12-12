import React, { useState, useEffect, useRef } from 'react';
import { generateTextStream } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>;

// Icons
const IconPen = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"></path></svg>;
const IconCopy = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>;
const IconRefresh = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>;

const TONES = ['Professional', 'Casual', 'Enthusiastic', 'Serious', 'Witty', 'Empathetic', 'Persuasive'];
const FORMATS = ['Article', 'Blog Post', 'Email', 'Short Story', 'Essay', 'Script', 'Report', 'Social Media Post'];
const LENGTHS = ['Short (approx. 200 words)', 'Medium (approx. 500 words)', 'Long (approx. 1000 words)'];

const CreativeWriter: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    
    // Inputs
    const [prompt, setPrompt] = useState('');
    const [tone, setTone] = useState('Professional');
    const [format, setFormat] = useState('Article');
    const [length, setLength] = useState(LENGTHS[1]); // Medium default

    // Output & State
    const [generatedText, setGeneratedText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [copySuccess, setCopySuccess] = useState('');
    
    const editorRef = useRef<HTMLTextAreaElement>(null);

    const handleSubmit = async () => {
        if (!prompt.trim()) {
            setError('Please describe what you want to write.');
            return;
        }

        setIsLoading(true);
        setError('');
        setGeneratedText('');

        try {
            // Construct a rich prompt based on settings
            const fullPrompt = `
                Role: Expert ${format} Writer.
                Task: Write a ${format}.
                Topic/Prompt: "${prompt}"
                Tone: ${tone}
                Target Length: ${length}
                
                Instructions:
                - Maintain the requested tone throughout.
                - Use clear, engaging language.
                - Format the output with appropriate headings (Markdown) if applicable.
            `;

            const responseStream = await generateTextStream(fullPrompt);
            for await (const chunk of responseStream) {
                setGeneratedText(prev => prev + chunk.text);
            }
        } catch (err: any) {
            console.error("Text generation failed:", err);
            setError(err.message || "An error occurred while generating the text.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopy = () => {
        navigator.clipboard.writeText(generatedText).then(() => {
            setCopySuccess('Copied!');
            setTimeout(() => setCopySuccess(''), 2000);
        });
    };

    const handleDownload = () => {
        const blob = new Blob([generatedText], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${format.toLowerCase().replace(' ', '_')}_draft.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    };

    return (
        <TaskContainer title="Pro Writer Studio" description="A professional workspace for drafting content with granular control." onBack={onBack}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-full min-h-[600px]">
                
                {/* LEFT: Configuration Panel */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                    <div className="bg-card p-6 rounded-lg border border-border space-y-5 shadow-sm">
                        <h3 className="font-bold text-lg flex items-center gap-2"><IconPen /> Configuration</h3>
                        
                        {/* Topic */}
                        <div>
                            <label htmlFor="prompt" className="block text-sm font-semibold text-foreground mb-2">Topic / Description</label>
                            <textarea
                                id="prompt"
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                placeholder="Describe the content you want to generate (e.g., 'The benefits of remote work for mental health')."
                                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-ring"
                                disabled={isLoading}
                            />
                        </div>

                        {/* Tone */}
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">Tone</label>
                            <div className="flex flex-wrap gap-2">
                                {TONES.map(t => (
                                    <button
                                        key={t}
                                        onClick={() => setTone(t)}
                                        className={`px-3 py-1.5 text-xs font-medium rounded-full border transition-colors ${tone === t ? `bg-primary/20 border-primary text-primary` : 'bg-background border-border text-muted-foreground hover:border-primary/50'}`}
                                    >
                                        {t}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Format */}
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">Format</label>
                            <select 
                                value={format} 
                                onChange={(e) => setFormat(e.target.value)}
                                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            >
                                {FORMATS.map(f => <option key={f} value={f}>{f}</option>)}
                            </select>
                        </div>

                        {/* Length */}
                        <div>
                            <label className="block text-sm font-semibold text-foreground mb-2">Target Length</label>
                            <select 
                                value={length} 
                                onChange={(e) => setLength(e.target.value)}
                                className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                            >
                                {LENGTHS.map(l => <option key={l} value={l}>{l}</option>)}
                            </select>
                        </div>
                    </div>

                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className={`w-full py-4 text-lg font-bold text-primary-foreground rounded-lg shadow-xl transform transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:transform-none ${theme.primaryGradientClass}`}
                    >
                        {isLoading ? <div className="flex items-center justify-center gap-2"><LoadingSpinner /> Writing...</div> : 'Generate Draft'}
                    </button>

                    {error && (
                        <div className="p-4 bg-red-950/50 border border-red-500/50 rounded-lg text-sm text-white text-center">
                            {error}
                        </div>
                    )}
                </div>

                {/* RIGHT: Editor / Output */}
                <div className="lg:col-span-8 flex flex-col h-full bg-background border border-border rounded-xl overflow-hidden shadow-md">
                    {/* Editor Toolbar */}
                    <div className="flex items-center justify-between p-3 border-b border-border bg-muted/20">
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase text-muted-foreground px-2">Draft Editor</span>
                        </div>
                        <div className="flex items-center gap-2">
                            <button 
                                onClick={handleCopy} 
                                disabled={!generatedText} 
                                className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-colors" 
                                title="Copy to Clipboard"
                            >
                                <IconCopy />
                            </button>
                            <button 
                                onClick={handleDownload} 
                                disabled={!generatedText} 
                                className="p-2 text-muted-foreground hover:text-foreground hover:bg-secondary rounded-md transition-colors" 
                                title="Download Text"
                            >
                                <IconDownload />
                            </button>
                            <button 
                                onClick={() => setGeneratedText('')} 
                                disabled={!generatedText} 
                                className="p-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors" 
                                title="Clear Editor"
                            >
                                <IconRefresh />
                            </button>
                        </div>
                    </div>

                    {/* Editor Area */}
                    <div className="relative flex-grow">
                        <textarea
                            ref={editorRef}
                            value={generatedText}
                            onChange={(e) => setGeneratedText(e.target.value)}
                            className="w-full h-full p-8 bg-transparent text-foreground text-base leading-relaxed resize-none focus:outline-none font-serif"
                            placeholder={isLoading ? "Writing your masterpiece..." : "Generated content will appear here. You can also type directly."}
                        />
                        {isLoading && (
                            <div className="absolute bottom-4 right-4 text-xs text-primary bg-background/80 backdrop-blur border border-primary/20 px-3 py-1 rounded-full shadow-sm animate-pulse flex items-center gap-2">
                                <LoadingSpinner /> AI is typing...
                            </div>
                        )}
                        {copySuccess && (
                            <div className="absolute top-4 right-4 text-xs bg-green-500 text-white px-3 py-1 rounded-md shadow-md animate-[fade-in_0.2s_ease-out]">
                                {copySuccess}
                            </div>
                        )}
                    </div>
                    
                    {/* Status Bar */}
                    <div className="p-2 border-t border-border bg-muted/10 text-xs text-muted-foreground flex justify-between px-4">
                        <span>{generatedText ? `${generatedText.split(/\s+/).length} words` : '0 words'}</span>
                        <span>{format} • {tone}</span>
                    </div>
                </div>
            </div>
            <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
        </TaskContainer>
    );
};

export default CreativeWriter;