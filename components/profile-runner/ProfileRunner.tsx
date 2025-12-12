
import React, { useState, useRef, ChangeEvent } from 'react';
import Stepper from './Stepper';
import GoogleSearchModal from './GoogleSearchModal';
import { useTheme } from '../../hooks/useTheme';
import type { GroundingChunk } from '@google/genai';

type TaskId = 'video' | 'audio' | 'image' | 'live' | 'writing' | 'document' | 'text';
const TASK_OPTIONS: { id: TaskId, title: string }[] = [
    { id: 'video', title: 'Generate Videos' },
    { id: 'audio', title: 'AI Voice Studio' },
    { id: 'image', title: 'Design Images' },
    { id: 'live', title: 'Live Conversation' },
    { id: 'writing', title: 'Creative Writing' },
    { id: 'document', title: 'Document Intelligence' },
    { id: 'text', title: 'Advanced Text Tools' },
];

const STEPS = ['Upload Profile', 'Add Content', 'Select Task', 'Run Task'];

const IconUpload = ({ className }: { className?: string }) => <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="17 8 12 3 7 8"></polyline><line x1="12" y1="3" x2="12" y2="15"></line></svg>;
const IconClipboard = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path><rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect></svg>;
const IconFile = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>;
const IconSearch = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>;
const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;


const ProfileRunner: React.FC = () => {
    const { theme } = useTheme();
    const [currentStep, setCurrentStep] = useState(0);
    const [profileData, setProfileData] = useState<any | null>(null);
    const [content, setContent] = useState('');
    const [selectedTask, setSelectedTask] = useState<TaskId | ''>('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);

    const handleProfileUpload = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        if (file.type !== 'application/json') {
            setError('Invalid file type. Please upload a .json file.');
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const text = e.target?.result;
                if (typeof text !== 'string') throw new Error('Failed to read file');
                const parsedJson = JSON.parse(text);
                // Basic validation
                if (!parsedJson.rules || !parsedJson.logic) {
                    throw new Error('JSON is missing required "rules" or "logic" properties.');
                }
                setProfileData(parsedJson);
                setError('');
                setCurrentStep(1);
            } catch (err: any) {
                setError(`Failed to parse JSON: ${err.message}`);
                setProfileData(null);
            }
        };
        reader.readAsText(file);
    };
    
    const handleContentFileChange = (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            const text = e.target?.result as string;
            setContent(text);
        };
        reader.readAsText(file);
    };

    const handlePaste = async () => {
        try {
            const text = await navigator.clipboard.readText();
            setContent(content + text);
        } catch (err) {
            console.error('Failed to read clipboard contents: ', err);
            setError('Could not paste from clipboard. Please check browser permissions.');
        }
    };
    
    const handleSearchContentSelected = (textContent: string, sources: GroundingChunk[]) => {
        let sourcesText = '\n\n--- Sources ---\n';
        sources.forEach(source => {
            if (source.web?.uri) {
                sourcesText += `- ${source.web.title || 'Untitled'}: ${source.web.uri}\n`;
            }
        });
        setContent(textContent + (sources.length > 0 ? sourcesText : ''));
    };
    
    const handleRunTask = () => {
        // This is where the final API call would be made.
        // For now, it's a placeholder.
        setIsLoading(true);
        setError('');
        console.log({
            profile: profileData,
            content,
            task: selectedTask
        });
        setTimeout(() => {
            alert('This is a placeholder. The task would run now, combining your profile and content.');
            setIsLoading(false);
        }, 2000);
    };

    const renderStepContent = () => {
        switch (currentStep) {
            case 0: // Upload Profile
                return (
                    <div className="text-center py-10 bg-card/50 rounded-lg border-2 border-dashed border-border/50">
                        <input type="file" accept=".json" onChange={handleProfileUpload} className="hidden" id="profile-upload" />
                        <label htmlFor="profile-upload" className="cursor-pointer">
                            <IconUpload className="mx-auto text-primary" />
                            <h3 className="mt-4 text-lg font-semibold text-card-foreground">Upload Profile JSON</h3>
                            <p className="mt-1 text-sm text-muted-foreground">Drag & drop or click to select a .json file.</p>
                        </label>
                    </div>
                );
            case 1: // Add Content
                return (
                     <div>
                        <textarea
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Enter content or prompt here..."
                            className="w-full bg-input border border-border rounded-md p-3 text-sm min-h-[250px] focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        <input type="file" accept=".txt,.md" onChange={handleContentFileChange} ref={fileInputRef} className="hidden" />
                        <div className="flex flex-wrap gap-2 mt-4">
                            <button onClick={handlePaste} className="flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-secondary text-secondary-foreground hover:opacity-90"><IconClipboard /> Paste</button>
                            <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-secondary text-secondary-foreground hover:opacity-90"><IconFile /> Upload File</button>
                            <button onClick={() => setIsSearchModalOpen(true)} className="flex items-center gap-2 px-3 py-2 text-sm rounded-md bg-secondary text-secondary-foreground hover:opacity-90"><IconSearch /> Search with Google</button>
                        </div>
                        <div className="flex justify-end mt-4">
                            <button onClick={() => setCurrentStep(2)} disabled={!content.trim()} className={`px-6 py-2 text-sm font-semibold rounded-md text-primary-foreground ${theme.primaryGradientClass} disabled:opacity-50`}>Next</button>
                        </div>
                    </div>
                );
            case 2: // Select Task
                 return (
                    <div className="space-y-4">
                        <label htmlFor="task-select" className="block text-sm font-medium text-foreground">Select a task to perform</label>
                        <select
                            id="task-select"
                            value={selectedTask}
                            onChange={e => setSelectedTask(e.target.value as TaskId)}
                            className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        >
                            <option value="" disabled>-- Choose a task --</option>
                            {TASK_OPTIONS.map(task => (
                                <option key={task.id} value={task.id}>{task.title}</option>
                            ))}
                        </select>
                        {selectedTask === 'video' && <p className="text-xs text-muted-foreground p-2 bg-secondary/50 rounded-md">Note: Veo video generation is currently limited to short durations (approx. 8 seconds).</p>}
                         <div className="flex justify-between mt-4">
                             <button onClick={() => setCurrentStep(1)} className="px-6 py-2 text-sm font-semibold rounded-md bg-secondary text-secondary-foreground hover:opacity-90">Back</button>
                             <button onClick={() => setCurrentStep(3)} disabled={!selectedTask} className={`px-6 py-2 text-sm font-semibold rounded-md text-primary-foreground ${theme.primaryGradientClass} disabled:opacity-50`}>Next</button>
                         </div>
                    </div>
                 );
            case 3: // Run
                 return (
                    <div className="text-center p-8 space-y-6">
                        <h3 className="text-xl font-bold">Ready to Go!</h3>
                        <p className="text-muted-foreground">You've configured your profile, content, and task. Press 'Run Task' to execute.</p>
                         <button onClick={handleRunTask} disabled={isLoading} className={`inline-flex items-center gap-2 px-8 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 disabled:opacity-50 ${theme.primaryGradientClass}`}>
                            {isLoading ? <LoadingSpinner /> : 'Run Task'}
                        </button>
                        <div className="flex justify-center mt-4">
                             <button onClick={() => setCurrentStep(2)} className="px-6 py-2 text-sm font-semibold rounded-md bg-secondary text-secondary-foreground hover:opacity-90">Back</button>
                        </div>
                    </div>
                 );
            default: return null;
        }
    };
    
    return (
        <div className="bg-card/30 p-6 sm:p-8 rounded-lg border border-border/20 backdrop-blur-sm">
            <div className="mb-12">
                <Stepper steps={STEPS} currentStep={currentStep} />
            </div>
            
            {error && <div className="mb-4 p-3 text-sm text-destructive-foreground bg-destructive rounded-md">{error}</div>}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div>{renderStepContent()}</div>
                <div className="bg-background/50 p-4 rounded-md border border-border min-h-[300px] max-h-[500px] overflow-y-auto">
                    <h3 className="text-lg font-semibold mb-4 border-b border-border pb-2">Profile Details</h3>
                    {profileData ? (
                        <div className="space-y-4 text-sm">
                            <div>
                                <h4 className="font-semibold text-primary">Rules</h4>
                                <pre className="whitespace-pre-wrap p-2 bg-input rounded-md mt-1"><code>{JSON.stringify(profileData.rules, null, 2)}</code></pre>
                            </div>
                             <div>
                                <h4 className="font-semibold text-primary">Logic</h4>
                                <pre className="whitespace-pre-wrap p-2 bg-input rounded-md mt-1"><code>{JSON.stringify(profileData.logic, null, 2)}</code></pre>
                            </div>
                        </div>
                    ) : (
                        <p className="text-muted-foreground italic">Upload a profile to see its rules and logic here.</p>
                    )}
                </div>
            </div>

            {isSearchModalOpen && (
                <GoogleSearchModal
                    onClose={() => setIsSearchModalOpen(false)}
                    onContentSelected={handleSearchContentSelected}
                />
            )}
        </div>
    );
};

export default ProfileRunner;
