
import React, { useState } from 'react';
import { generateTextStream } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;

type Tool = 'proofread' | 'translate' | 'summarize';

const LANGUAGES = ['English', 'Spanish', 'French', 'German', 'Japanese', 'Chinese', 'Korean', 'Russian'];

const TextTools: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const [activeTool, setActiveTool] = useState<Tool>('proofread');
    const [inputText, setInputText] = useState('');
    const [outputText, setOutputText] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [sourceLang, setSourceLang] = useState('English');
    const [targetLang, setTargetLang] = useState('Spanish');
    const [copySuccess, setCopySuccess] = useState('');

    const getPrompt = () => {
        switch (activeTool) {
            case 'proofread':
                return `Proofread and correct the following text. In addition to providing the corrected text, briefly explain the changes you made in a separate section below it titled "Changes". Text: "${inputText}"`;
            case 'translate':
                return `Translate the following text from ${sourceLang} to ${targetLang}. Text: "${inputText}"`;
            case 'summarize':
                return `Summarize the following text concisely. Text: "${inputText}"`;
            default:
                return inputText;
        }
    };

    const handleSubmit = async () => {
        if (!inputText.trim()) {
            setError('Please enter some text to process.');
            return;
        }

        setIsLoading(true);
        setError('');
        setOutputText('');

        try {
            const prompt = getPrompt();
            const responseStream = await generateTextStream(prompt);
            for await (const chunk of responseStream) {
                setOutputText(prev => prev + chunk.text);
            }
        } catch (err: any) {
            console.error("Text processing failed:", err);
            setError(err.message || `An error occurred while running the ${activeTool} tool.`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleCopy = () => {
        navigator.clipboard.writeText(outputText).then(() => {
            setCopySuccess('Copied!');
            setTimeout(() => setCopySuccess(''), 2000);
        });
    };
    
    const renderToolOptions = () => {
        if (activeTool === 'translate') {
            return (
                <div className="grid grid-cols-2 gap-4 mb-4">
                    <div>
                        <label htmlFor="sourceLang" className="block text-sm font-medium text-foreground mb-1">From</label>
                        <select id="sourceLang" value={sourceLang} onChange={e => setSourceLang(e.target.value)} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                            {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="targetLang" className="block text-sm font-medium text-foreground mb-1">To</label>
                        <select id="targetLang" value={targetLang} onChange={e => setTargetLang(e.target.value)} className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring">
                            {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                        </select>
                    </div>
                </div>
            )
        }
        return null;
    }

    return (
        <TaskContainer title="Advanced Text Tools" description="Proofread, translate, summarize, and perform other text transformations." onBack={onBack}>
            <div className="border-b border-border mb-6">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {(['proofread', 'translate', 'summarize'] as Tool[]).map((tool) => (
                        <button
                            key={tool}
                            onClick={() => setActiveTool(tool)}
                            className={`whitespace-nowrap py-3 px-1 border-b-2 font-medium text-md capitalize focus:outline-none transition-colors duration-200 ${activeTool === tool ? `border-primary text-primary` : `border-transparent text-muted-foreground hover:text-foreground`}`}
                        >
                            {tool}
                        </button>
                    ))}
                </nav>
            </div>
            
            <div className="space-y-4">
                {renderToolOptions()}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <textarea
                        value={inputText}
                        onChange={(e) => setInputText(e.target.value)}
                        placeholder="Enter text here..."
                        className="w-full bg-input border border-border rounded-md p-3 text-sm min-h-[250px] focus:outline-none focus:ring-2 focus:ring-ring"
                        disabled={isLoading}
                    />
                    <div className="relative bg-background/50 p-3 rounded-md min-h-[250px] border border-border whitespace-pre-wrap text-sm overflow-y-auto">
                        {outputText}
                         {isLoading && !outputText && <span className="animate-pulse">Processing...</span>}
                         {isLoading && outputText && <span className="animate-pulse">▍</span>}
                         {!isLoading && !outputText && <span className="text-muted-foreground">Output will appear here.</span>}
                         {outputText && !isLoading && (
                            <button onClick={handleCopy} className="absolute top-2 right-2 px-2 py-1 text-xs rounded-md bg-secondary text-secondary-foreground hover:opacity-90">
                                {copySuccess || 'Copy'}
                            </button>
                         )}
                    </div>
                </div>

                {error && (
                    <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                        <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                            {error}
                        </p>
                    </div>
                )}

                <div className="flex justify-center pt-4">
                    <button
                        onClick={handleSubmit}
                        disabled={isLoading}
                        className={`inline-flex items-center gap-2 px-8 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${theme.primaryGradientClass}`}
                    >
                        {isLoading ? <LoadingSpinner /> : `Run ${activeTool}`}
                    </button>
                </div>
            </div>
        </TaskContainer>
    );
};

export default TextTools;
