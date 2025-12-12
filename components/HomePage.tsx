
import React from 'react';
import { useTheme } from '../hooks/useTheme';

const FeatureCard: React.FC<{ title: string, description: string, icon: React.ReactNode }> = ({ title, description, icon }) => {
    return (
        <div className="bg-card/50 p-6 rounded-lg border border-border/20 backdrop-blur-sm">
            <div className="flex items-center gap-4 mb-2">
                {icon}
                <h3 className="text-lg font-semibold text-card-foreground">{title}</h3>
            </div>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    );
};

interface HomePageProps {
  onGetStarted: () => void;
}

const HomePage: React.FC<HomePageProps> = ({ onGetStarted }) => {
  const { theme } = useTheme();

  return (
    <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24 text-center">
      <h1 className="text-4xl md:text-6xl font-extrabold tracking-tighter mb-4">
        Dynamic Productivity Suite
      </h1>
      <p className="max-w-3xl mx-auto text-lg md:text-xl text-muted-foreground mb-8">
        An AI-powered platform for creators and developers. Generate content, analyze data, and build with the power of Gemini.
      </p>
      <button
        onClick={onGetStarted}
        className={`inline-block px-8 py-4 text-lg font-bold text-primary-foreground rounded-md shadow-lg transform transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background ${theme.primaryGradientClass}`}
      >
        Get Started
      </button>

      <div className="mt-20 md:mt-28 grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <FeatureCard 
              title="Multi-Modal Generation"
              description="Create stunning videos, images, and audio from simple text prompts. Let your imagination run wild."
              icon={<IconZap />}
          />
          <FeatureCard 
              title="Document Intelligence"
              description="Effortlessly analyze, summarize, and edit complex documents like PDFs, DOCs, and CSV files."
              icon={<IconFileText />}
          />
          <FeatureCard 
              title="Conversational AI"
              description="Engage in natural, real-time voice conversations for support, brainstorming, or just a chat."
              icon={<IconMic />}
          />
      </div>

    </div>
  );
};

const IconZap = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-primary"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
);

const IconFileText = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-primary"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>
);

const IconMic = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6 text-primary"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
);

export default HomePage;