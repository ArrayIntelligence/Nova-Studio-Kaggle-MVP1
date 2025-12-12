import React, { useState } from 'react';
import Header from './components/Header';
import HomePage from './components/HomePage';
import TasksPage from './components/TasksPage';
import SettingsPage from './components/SettingsPage';
import Chatbot from './components/Chatbot';
import InteractiveGuideBar from './components/InteractiveGuideBar';
import { useTheme } from './hooks/useTheme';
import { InteractiveGuideProvider } from './contexts/InteractiveGuideContext';

function App() {
  const { theme } = useTheme();
  const [view, setView] = useState<'home' | 'tasks' | 'settings'>('home');

  const handleGetStarted = () => {
    setView('tasks');
  };

  const handleGoBack = () => {
    setView('home');
  };

  const handleOpenSettings = () => {
      setView('settings');
  };

  return (
    <InteractiveGuideProvider>
      <div className={`min-h-screen text-foreground font-sans antialiased ${theme.bgGradientClass}`}>
        <Header onSettingsClick={handleOpenSettings} />
        <main>
          {view === 'home' && (
            <HomePage onGetStarted={handleGetStarted} />
          )}
          {view === 'tasks' && (
            <TasksPage onGoBack={handleGoBack} />
          )}
          {view === 'settings' && (
            <SettingsPage onBack={handleGoBack} />
          )}
        </main>
        {/* Hidden Elements as requested */}
        <div className="hidden">
            <Chatbot />
            <InteractiveGuideBar />
        </div>
      </div>
    </InteractiveGuideProvider>
  );
}

export default App;