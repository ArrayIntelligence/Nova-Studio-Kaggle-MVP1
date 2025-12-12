import React, { useState, useContext } from 'react';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';
import { runBrainstormWorkflow, translateText, summarizeText, transformText } from '../../services/geminiService';
import { InteractiveGuideContext } from '../../contexts/InteractiveGuideContext';
import { jsPDF } from 'jspdf';

// Icons
const LoadingSpinner = () => <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>;
const IconDownload = () => <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>;
const IconZap = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;
const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const IconRefresh = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>;

const BrainstormFlyMode: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const guideContext = useContext(InteractiveGuideContext);

    // Workflow State
    const [topic, setTopic] = useState('');
    const [workflowStep, setWorkflowStep] = useState(0); 
    const [isLoading, setIsLoading] = useState(false);
    
    // Result State
    const [originalResult, setOriginalResult] = useState('');
    const [result, setResult] = useState('');
    
    // Action State
    const [activeAction, setActiveAction] = useState<string | null>(null);
    const [showCustomInput, setShowCustomInput] = useState(false);
    const [customPrompt, setCustomPrompt] = useState('');
    const [selectedLanguage, setSelectedLanguage] = useState('');

    const handleTopicInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        setTopic(e.target.value);
        if (e.target.value.length > 10) {
            guideContext?.notifyAction('brainstorm-topic-textarea', 'input');
        }
    };

    const handleStart = async () => {
        if (!topic.trim()) return;
        guideContext?.notifyAction('brainstorm-start-button', 'click');
        setIsLoading(true);
        setWorkflowStep(1); // Analyzing
        try {
            await new Promise(r => setTimeout(r, 1000));
            setWorkflowStep(2); // Searching
            const response = await runBrainstormWorkflow(topic);
            setWorkflowStep(3); // Synthesizing
            await new Promise(r => setTimeout(r, 1000));
            setOriginalResult(response.text);
            setResult(response.text);
            setWorkflowStep(4); // Done
        } catch (e) {
            alert("Brainstorm failed");
            setWorkflowStep(0);
        } finally {
            setIsLoading(false);
        }
    };

    // --- ACTIONS ---

    const handleResetResult = () => {
        setResult(originalResult);
        setCustomPrompt('');
        setShowCustomInput(false);
        setSelectedLanguage('');
    };

    const handleStartOver = () => {
        setWorkflowStep(0);
        setTopic('');
        setResult('');
        setOriginalResult('');
        handleResetResult();
    };

    const handleDownload = (format: 'txt' | 'md' | 'doc' | 'pdf') => {
        const link = document.createElement('a');
        let content = result;
        let filename = 'Brainstorm_Result';
        let mimeType = 'text/plain';

        if (format === 'txt') {
            filename += '.txt';
        } else if (format === 'md') {
            filename += '.md';
            mimeType = 'text/markdown';
        } else if (format === 'doc') {
            filename += '.doc';
            mimeType = 'application/msword';
            content = `<html><body>${result.replace(/\n/g, '<br/>')}</body></html>`;
        } else if (format === 'pdf') {
            const doc = new jsPDF();
            const splitText = doc.splitTextToSize(result, 180);
            doc.text(splitText, 10, 10);
            doc.save('Brainstorm_Result.pdf');
            return;
        }

        const blob = new Blob([content], { type: mimeType });
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
    };

    const performAction = async (actionType: string, param?: any) => {
        if (!result) return;
        setActiveAction(actionType);
        
        try {
            let res;
            if (actionType === 'translate') {
                if (!param) return; // No language selected
                res = await translateText(result, param);
            }
            else if (actionType === 'summarize') {
                res = await summarizeText(result, param); // param is percentage
            }
            else if (actionType === 'transform') {
                res = await transformText(result, param); // param is format
            }
            else if (actionType === 'custom') {
                if (!customPrompt.trim()) return;
                res = await transformText(result, 'Custom', customPrompt);
            }
            
            if (res) setResult(res.text);
        } catch(e) {
            console.error(e);
        } finally {
            setActiveAction(null);
        }
    };

    // --- RENDERERS ---

    const renderStepper = () => (
        <div className="flex flex-col items-center justify-center h-full min-h-[400px] animate-fade-in">
            <div className="w-full max-w-2xl px-8">
                <div className="flex items-center justify-between relative mb-12">
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-full h-1 bg-secondary rounded-full -z-10"></div>
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 h-1 bg-primary rounded-full -z-10 transition-all duration-700 ease-out" 
                         style={{ width: `${(Math.max(0, workflowStep - 1) / 3) * 100}%` }}></div>
                    
                    {['Idea', 'Analyze', 'Search', 'Synthesize'].map((label, idx) => {
                        const stepNum = idx + 1;
                        const isActive = workflowStep === stepNum;
                        const isCompleted = workflowStep > stepNum;
                        
                        return (
                            <div key={label} className="flex flex-col items-center relative">
                                <div className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-300 bg-background ${
                                    isActive ? 'border-primary scale-110 shadow-[0_0_20px_rgba(var(--primary),0.5)]' : 
                                    isCompleted ? 'border-primary bg-primary text-primary-foreground' : 'border-secondary text-muted-foreground'
                                }`}>
                                    {isCompleted ? <IconCheck /> : isActive ? <LoadingSpinner /> : <span className="font-bold text-lg">{stepNum}</span>}
                                </div>
                                <span className={`absolute -bottom-8 text-sm font-medium transition-colors ${isActive || isCompleted ? 'text-primary' : 'text-muted-foreground'}`}>{label}</span>
                            </div>
                        )
                    })}
                </div>
                
                <div className="text-center mt-12">
                    <h3 className="text-2xl font-bold animate-pulse text-foreground">
                        {workflowStep === 1 && "Analyzing your request..."}
                        {workflowStep === 2 && "Searching for trends & facts..."}
                        {workflowStep === 3 && "Synthesizing intelligence..."}
                    </h3>
                </div>
            </div>
        </div>
    );

    const LANGUAGES = ['Spanish', 'French', 'German', 'Italian', 'Portuguese', 'Chinese', 'Japanese', 'Russian', 'Arabic', 'Hindi'];

    return (
        <TaskContainer title="Brainstorm (Fly Mode)" description="Execute a multi-step research and ideation workflow." onBack={onBack}>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                
                {/* LEFT: Controls */}
                <div className="lg:col-span-4 space-y-6">
                    <div>
                        <label className="block text-sm font-bold text-foreground mb-2 flex items-center gap-2">
                            <IconZap /> Brainstorm Topic
                        </label>
                        <textarea
                            id="brainstorm-topic-textarea"
                            value={topic}
                            onChange={handleTopicInput}
                            placeholder="What do you want to brainstorm? (e.g., Marketing strategy for a sustainable coffee brand)"
                            className="w-full bg-input border border-border rounded-lg px-4 py-3 text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-ring shadow-sm"
                            disabled={isLoading || workflowStep === 4}
                        />
                    </div>

                    {workflowStep !== 4 && (
                        <button 
                            id="brainstorm-start-button"
                            onClick={handleStart}
                            disabled={isLoading || !topic}
                            className={`w-full py-4 text-lg font-bold text-primary-foreground rounded-lg shadow-xl transform transition-all hover:scale-[1.02] disabled:opacity-50 disabled:transform-none ${theme.primaryGradientClass}`}
                        >
                            {isLoading ? 'Brainstorming...' : 'Start Workflow'}
                        </button>
                    )}

                    {/* Post-Processing Actions (Matches Screenshot) */}
                    {workflowStep === 4 && (
                        <div className="space-y-4">
                            
                            {/* Reset / Start Over Row */}
                            <div className="flex gap-2">
                                <button onClick={handleStartOver} className="flex-1 py-2 text-sm font-semibold rounded-md bg-secondary text-secondary-foreground hover:opacity-90 flex items-center justify-center gap-2">
                                    <IconRefresh /> Start Over
                                </button>
                            </div>

                            <div className="bg-card p-5 rounded-lg border border-border space-y-5 animate-fade-in shadow-sm">
                                <div className="flex justify-between items-center border-b border-border pb-2">
                                    <h4 className="text-base font-bold text-foreground">Actions</h4>
                                    <button onClick={handleResetResult} disabled={result === originalResult} className="text-xs px-3 py-1.5 font-medium bg-secondary rounded hover:opacity-80 disabled:opacity-50 transition-opacity">
                                        Reset
                                    </button>
                                </div>

                                {/* Download */}
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-2 uppercase">Download as:</label>
                                    <div className="flex gap-2">
                                        {['Text', 'Markdown', 'DOC', 'PDF'].map((fmt) => (
                                            <button 
                                                key={fmt}
                                                onClick={() => handleDownload(fmt.toLowerCase() as any)}
                                                className="flex-1 px-2 py-2 text-xs font-semibold rounded bg-secondary hover:bg-secondary/80 text-foreground border border-border flex items-center justify-center gap-1"
                                            >
                                                <IconDownload /> {fmt}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Translate */}
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-2 uppercase">Translate to:</label>
                                    <select 
                                        value={selectedLanguage}
                                        onChange={(e) => {
                                            setSelectedLanguage(e.target.value);
                                            if (e.target.value) performAction('translate', e.target.value);
                                        }}
                                        disabled={!!activeAction}
                                        className="w-full bg-input border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                    >
                                        <option value="">Select Language...</option>
                                        {LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}
                                    </select>
                                    {activeAction === 'translate' && <div className="text-xs text-primary mt-1 flex items-center gap-1"><LoadingSpinner/> Translating...</div>}
                                </div>

                                {/* Summarize */}
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-2 uppercase">Summarize:</label>
                                    <div className="flex gap-2">
                                        {[25, 50, 75].map(pct => (
                                            <button 
                                                key={pct}
                                                onClick={() => performAction('summarize', pct)}
                                                disabled={!!activeAction}
                                                className="flex-1 px-2 py-2 text-xs font-medium rounded bg-secondary hover:bg-secondary/80 border border-border"
                                            >
                                                {activeAction === 'summarize' ? <LoadingSpinner /> : `${pct}% Reduction`}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Transform */}
                                <div>
                                    <label className="text-xs font-bold text-muted-foreground block mb-2 uppercase">Transform to:</label>
                                    <div className="flex flex-wrap gap-2">
                                        {['A Meeting agenda', 'A Blog Article', 'A Short Story', 'A YouTube Content Script'].map(fmt => (
                                            <button 
                                                key={fmt}
                                                onClick={() => performAction('transform', fmt)}
                                                disabled={!!activeAction}
                                                className="px-3 py-2 text-xs font-medium rounded bg-secondary hover:bg-secondary/80 border border-border grow text-center"
                                            >
                                                {fmt}
                                            </button>
                                        ))}
                                        <button 
                                            onClick={() => setShowCustomInput(!showCustomInput)}
                                            className={`px-3 py-2 text-xs font-bold rounded border border-border grow text-center transition-colors ${showCustomInput ? 'bg-primary text-primary-foreground' : 'bg-secondary hover:bg-secondary/80'}`}
                                        >
                                            Custom
                                        </button>
                                    </div>
                                    {activeAction === 'transform' && <div className="text-xs text-primary mt-1 flex items-center gap-1"><LoadingSpinner/> Transforming...</div>}
                                </div>

                                {/* Custom Input */}
                                {showCustomInput && (
                                    <div className="flex gap-2 animate-fade-in">
                                        <input 
                                            type="text" 
                                            value={customPrompt}
                                            onChange={(e) => setCustomPrompt(e.target.value)}
                                            placeholder="e.g., a tweet thread"
                                            className="flex-1 bg-input border border-border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                        />
                                        <button 
                                            onClick={() => performAction('custom')}
                                            disabled={!!activeAction || !customPrompt.trim()}
                                            className="px-4 py-2 text-sm font-bold rounded bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
                                        >
                                            {activeAction === 'custom' ? <LoadingSpinner /> : 'Apply'}
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* RIGHT: Canvas/Stepper */}
                <div className="lg:col-span-8 flex flex-col h-full min-h-[600px] bg-background/30 rounded-xl border border-border overflow-hidden shadow-inner relative">
                    
                    {/* State 1: Idle */}
                    {workflowStep === 0 && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-muted-foreground p-8">
                            <div className="w-20 h-20 bg-secondary/30 rounded-full flex items-center justify-center mb-4">
                                <IconZap className="w-10 h-10 opacity-50" />
                            </div>
                            <p className="text-lg font-medium">Ready to Brainstorm</p>
                            <p className="text-sm">Enter a topic and start the workflow.</p>
                        </div>
                    )}

                    {/* State 2: Processing (Stepper) */}
                    {workflowStep > 0 && workflowStep < 4 && renderStepper()}

                    {/* State 3: Result */}
                    {workflowStep === 4 && (
                        <div id="brainstorm-result-card" className="flex flex-col h-full animate-fade-in">
                            <div className="flex justify-between items-center p-4 border-b border-border bg-card/50">
                                <h3 className="font-bold text-lg">Brainstorm Results</h3>
                                <div className="text-xs text-muted-foreground">
                                    {result !== originalResult ? 'Modified' : 'Original'}
                                </div>
                            </div>
                            <div className="flex-1 overflow-y-auto p-8">
                                <div className="prose prose-invert max-w-none whitespace-pre-wrap leading-relaxed text-foreground/90">
                                    {result}
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
            <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } } .animate-fade-in { animation: fade-in 0.5s ease-out; }`}</style>
        </TaskContainer>
    );
};

export default BrainstormFlyMode;