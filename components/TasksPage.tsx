import React, { useState, useContext, useEffect } from 'react';
import { useTheme } from '../hooks/useTheme';
import Tabs from './Tabs';
import ProfileGenerator from './ProfileGenerator';
import VideoGenerator from './tasks/VideoGenerator';
import AudioGenerator from './tasks/AudioGenerator';
import ImageGenerator from './tasks/ImageGenerator';
import CreativeWriter from './tasks/CreativeWriter';
import TrendAnalysis from './tasks/TrendAnalysis';
import DiscussEditor from './tasks/DiscussEditor';
import BrainstormFlyMode from './tasks/BrainstormFlyMode';
import ProfileRunner from './profile-runner/ProfileRunner';
import { InteractiveGuideContext } from '../contexts/InteractiveGuideContext';

// --- ICONS ---
const IconArrowLeft = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"></line><polyline points="12 19 5 12 12 5"></polyline></svg>;
const IconVideo = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 8l-6 4 6 4V8z"/><rect x="2" y="6" width="14" height="12" rx="2" ry="2"/></svg>;
const IconAudio = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/></svg>;
const IconImage = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>;
const IconBook = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20v2H6.5a2.5 2.5 0 0 1 0 5H20V22H6.5A2.5 2.5 0 0 1 4 19.5z"/><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H20v2H6.5a2.5 2.5 0 0 1 0 5H20V12H6.5A2.5 2.5 0 0 1 4 9.5z"/></svg>;
const IconTrending = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>;
const IconMessageSquare = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>;
const IconZap = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>;

// --- Profile Icons (Kept for future use) ---
const IconShare = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="18" cy="5" r="3"></circle><circle cx="6" cy="12" r="3"></circle><circle cx="18" cy="19" r="3"></circle><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line></svg>;
const IconFilm = () => <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="2" width="20" height="20" rx="2.18" ry="2.18"/><line x1="7" y1="2" x2="7" y2="22"/><line x1="17" y1="2" x2="17" y2="22"/><line x1="2" y1="12" x2="22" y2="12"/><line x1="2" y1="7" x2="7" y2="7"/><line x1="2" y1="17" x2="7" y2="17"/><line x1="17" y1="17" x2="22" y2="17"/><line x1="17" y1="7" x2="22" y2="7"/></svg>;


type TaskId = 'trend' | 'discuss' | 'brainstorm' | 'video' | 'audio' | 'image' | 'writing';

interface Task {
    id: TaskId;
    title: string;
    description: string;
    icon: React.ReactNode;
    component: React.FC<{ onBack: () => void }>;
}

const TASKS: Task[] = [
    { id: 'trend', title: 'Trend Module', description: 'Search and analyze current events with real-time grounding.', icon: <IconTrending />, component: TrendAnalysis },
    { id: 'discuss', title: 'Discuss with AI', description: 'Collaborative editor and voice chat for content creation.', icon: <IconMessageSquare />, component: DiscussEditor },
    { id: 'brainstorm', title: 'Brainstorm (Fly Mode)', description: 'Multi-step research and ideation workflow.', icon: <IconZap />, component: BrainstormFlyMode },
    { id: 'video', title: 'Generate Videos', description: 'Create stunning, high-quality videos from text prompts or images using the Veo model.', icon: <IconVideo />, component: VideoGenerator },
    { id: 'audio', title: 'AI Voice Studio', description: 'Generate lifelike speech and voiceovers from text.', icon: <IconAudio />, component: AudioGenerator },
    { id: 'image', title: 'Design Images', description: 'Bring your ideas to life by creating photorealistic images and art from text prompts.', icon: <IconImage />, component: ImageGenerator },
    { id: 'writing', title: 'Pro Writer Studio', description: 'Professional workspace for authoring content with granular control over tone and style.', icon: <IconBook />, component: CreativeWriter },
];


const TaskCard: React.FC<{ task: Task; onLaunch: () => void; }> = ({ task, onLaunch }) => {
    const { theme } = useTheme();
    return (
        <div className="flex flex-col p-6 bg-card border border-border rounded-lg shadow-sm hover:shadow-lg hover:border-primary/50 transition-all duration-300 backdrop-blur-sm">
            <div className="flex-grow">
                <div className={`flex items-center justify-center h-12 w-12 rounded-md text-primary-foreground mb-4 ${theme.primaryGradientClass}`}>
                    {task.icon}
                </div>
                <h3 className="text-xl font-semibold mb-2 text-card-foreground">{task.title}</h3>
                <p className="text-muted-foreground text-sm">{task.description}</p>
            </div>
            <button 
                onClick={onLaunch}
                className={`mt-6 w-full px-4 py-2 text-sm text-primary-foreground font-semibold rounded-md shadow-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-opacity ${theme.primaryGradientClass}`}
            >
                Launch
            </button>
        </div>
    );
};

const TaskCollection: React.FC<{ onSelectTask: (id: TaskId) => void }> = ({ onSelectTask }) => {
    const { theme } = useTheme();
    return (
        <>
            <section className="text-center mb-16 md:mb-24">
                <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter mb-4">
                   What will you <span className={`bg-clip-text text-transparent ${theme.primaryGradientClass}`}>create</span> today?
                </h1>
                <p className="max-w-3xl mx-auto text-lg md:text-xl text-muted-foreground">
                    Select a tool from your AI-powered suite to begin. Generate videos, music, images, stories, and analyze trends.
                </p>
            </section>
            <section>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {TASKS.map(task => (
                        <TaskCard key={task.id} task={task} onLaunch={() => onSelectTask(task.id)} />
                    ))}
                </div>
            </section>
            <footer className="text-center mt-24 pt-8 border-t border-border">
                <p className="text-muted-foreground">&copy; {new Date().getFullYear()} Nova Studio. All rights reserved.</p>
            </footer>
        </>
    );
};

// --- BUILT-IN PROFILES (Hidden in this view but kept in code for future) ---
const BUILT_IN_PROFILES: any[] = []; // Intentionally empty for now as requested

interface TasksPageProps {
  onGoBack: () => void;
}

const TasksPage: React.FC<TasksPageProps> = ({ onGoBack }) => {
    const [activeTask, setActiveTask] = useState<TaskId | null>(null);
    const guideContext = useContext(InteractiveGuideContext);
    
    // Connect guide navigation to active task state
    useEffect(() => {
        if (guideContext?.isGuideOpen && guideContext.currentModuleKey) {
            const taskId = guideContext.currentModuleKey as TaskId;
            // Only switch if it's a valid task and different from current
            if (TASKS.some(t => t.id === taskId) && taskId !== activeTask) {
                setActiveTask(taskId);
            }
        }
    }, [guideContext?.currentModuleKey, guideContext?.isGuideOpen]);

    const ActiveTaskComponent = activeTask ? TASKS.find(t => t.id === activeTask)?.component : null;

    // Only one tab now - Task Collection
    const tabs = [
        {
            label: 'Task Collection',
            content: ActiveTaskComponent 
                ? <ActiveTaskComponent onBack={() => setActiveTask(null)} /> 
                : <TaskCollection onSelectTask={(id) => setActiveTask(id)} />
        }
    ];

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
             <div className="flex justify-between items-center mb-8">
                <button 
                    onClick={onGoBack}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors"
                    aria-label="Go back to home page"
                >
                    <IconArrowLeft />
                    <span>Go Back to Home</span>
                </button>
                {/* Guide Button Hidden via CSS class */}
                <button
                    onClick={guideContext?.openGuide}
                    className="hidden flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors"
                >
                    Start Interactive Guide
                </button>
            </div>
            
            <Tabs tabs={tabs} />
        </div>
    );
};

export default TasksPage;