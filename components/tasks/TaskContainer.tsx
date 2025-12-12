import React from 'react';

interface TaskContainerProps {
  title: string;
  description: React.ReactNode;
  onBack: () => void;
  backLabel?: string;
  align?: 'left' | 'center';
  children: React.ReactNode;
}

const IconArrowLeft = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="19" y1="12" x2="5" y2="12"></line>
        <polyline points="12 19 5 12 12 5"></polyline>
    </svg>
);

const TaskContainer: React.FC<TaskContainerProps> = ({ title, description, onBack, backLabel = "Back to All Tasks", align = 'center', children }) => {
  return (
    <div className="max-w-5xl mx-auto animate-[fade-in_0.5s_ease-out]">
      <div className="mb-8">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-colors"
          aria-label={backLabel}
        >
          <IconArrowLeft />
          <span>{backLabel}</span>
        </button>
      </div>

      <div className={`mb-10 ${align === 'center' ? 'text-center' : 'text-left'}`}>
        <h2 className="text-3xl font-bold tracking-tight">{title}</h2>
        <div className="mt-2 text-lg text-muted-foreground space-y-1">{description}</div>
      </div>

      <div className="bg-card/50 p-6 sm:p-8 rounded-lg border border-border/20 backdrop-blur-sm">
        {children}
      </div>
      <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }`}</style>
    </div>
  );
};

export default TaskContainer;