
import React, { useState, useRef, useEffect, useContext } from 'react';
import { InteractiveGuideContext } from '../contexts/InteractiveGuideContext';

// Icons
const CloseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const PlayIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>;
const PauseIcon = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M9 4h-2v16h2V4zm8 0h-2v16h2V4z" /></svg>;

const InteractiveGuideBar: React.FC = () => {
    const guideContext = useContext(InteractiveGuideContext);
    const [showCloseConfirm, setShowCloseConfirm] = useState(false);

    const barRef = useRef<HTMLDivElement>(null);
    const [position, setPosition] = useState({ x: window.innerWidth / 2 - 160, y: window.innerHeight - 250 });
    const [isDragging, setIsDragging] = useState(false);
    const [offset, setOffset] = useState({ x: 0, y: 0 });

    useEffect(() => {
        if (!guideContext?.isGuideOpen) return;

        let currentTarget: HTMLElement | null = null;
        const targetId = guideContext.currentStep?.targetElementId;
        if (targetId) {
            currentTarget = document.getElementById(targetId);
            if (currentTarget) {
                currentTarget.classList.add('guide-highlight');
                currentTarget.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
        
        return () => {
             if (currentTarget) {
                currentTarget.classList.remove('guide-highlight');
            }
        };
    }, [guideContext?.isGuideOpen, guideContext?.currentStep]);


    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (!isDragging) return;
            setPosition({
                x: e.clientX - offset.x,
                y: e.clientY - offset.y,
            });
        };

        const handleMouseUp = () => {
            setIsDragging(false);
        };

        if (isDragging) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, offset]);

    const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
        if (barRef.current) {
            if ((e.target as HTMLElement).closest('button, select')) {
                return;
            }
            setIsDragging(true);
            setOffset({
                x: e.clientX - barRef.current.getBoundingClientRect().left,
                y: e.clientY - barRef.current.getBoundingClientRect().top,
            });
        }
    };

    if (!guideContext || !guideContext.isGuideOpen) return null;
    
    const { 
        isGuideActive, isLoadingSpeech, currentStep, currentModuleKey,
        closeGuide, togglePlayPause, nextStep, prevStep,
        transitionToModule, moduleOrder, moduleNames 
    } = guideContext;

    return (
        <>
             <style>{`
                .guide-highlight {
                    outline: 2px solid #a3e635; /* lime-400 */
                    box-shadow: 0 0 25px rgba(163, 230, 53, 0.6);
                    border-radius: 0.5rem;
                    transition: all 0.3s ease-in-out;
                    z-index: 50;
                    position: relative;
                }
            `}</style>
            <div
                ref={barRef}
                className="fixed z-[99999] cursor-move"
                style={{ left: position.x, top: position.y }}
                onMouseDown={handleMouseDown}
            >
                <div className={`
                    relative flex flex-col items-stretch gap-2 p-4 rounded-xl shadow-2xl w-80
                    bg-zinc-900/95 border border-white/10 backdrop-blur-md
                    text-white
                `}>
                    <button
                        onClick={() => setShowCloseConfirm(true)}
                        className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/20 transition-colors z-10 cursor-pointer"
                        aria-label="Close interactive guide"
                    >
                        <CloseIcon />
                    </button>

                    <div className="flex items-center justify-center relative h-10">
                        <div className="absolute left-1 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            <span className="relative flex h-3 w-3">
                                {isGuideActive && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>}
                                <span className={`relative inline-flex rounded-full h-3 w-3 ${isGuideActive ? 'bg-green-500' : 'bg-yellow-500'}`}></span>
                            </span>
                        </div>
                        
                        <div className="flex items-center gap-2 p-1 rounded-full bg-black/40">
                             <button onClick={prevStep} className="px-3 py-1 text-xs font-semibold rounded-full hover:bg-white/10 transition-colors" aria-label="Previous step">
                                Prev
                            </button>
                            <button 
                                onClick={togglePlayPause} 
                                className="p-1 rounded-full hover:bg-white/10 transition-colors" 
                                aria-label={isGuideActive ? "Pause guide" : "Play guide"}
                            >
                                {isGuideActive ? <PauseIcon /> : <PlayIcon />}
                            </button>
                            <button onClick={nextStep} className="px-3 py-1 text-xs font-semibold rounded-full hover:bg-white/10 transition-colors" aria-label="Next step">
                                Next
                            </button>
                        </div>
                    </div>

                    <div className="w-full h-px bg-white/10"></div>

                    <div className='px-2 py-1 text-center min-h-[100px] max-h-48 overflow-y-auto'>
                        {isLoadingSpeech ? (
                            <div className="flex justify-center items-center h-full">
                                <p className="text-gray-400 animate-pulse text-sm">Nova is speaking...</p>
                            </div>
                        ) : (
                            <p className="text-sm font-medium leading-relaxed">{currentStep?.text}</p>
                        )}
                    </div>
                     <div className="w-full h-px bg-white/10"></div>

                    <div className="flex flex-col items-start gap-1 w-full px-1">
                        <label htmlFor="guide-module-select" className="text-[10px] uppercase font-bold text-gray-500">Jump to Module</label>
                        <select
                            id="guide-module-select"
                            value={currentModuleKey}
                            onChange={(e) => transitionToModule(e.target.value)}
                            className="w-full p-2 text-xs rounded-md bg-black/50 text-white border border-white/20 focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
                        >
                            {moduleOrder.map(key => (
                                <option key={key} value={key} disabled={key === currentModuleKey}>
                                    {moduleNames[key]}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            </div>
            
            {showCloseConfirm && (
                <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-[100000]">
                    <div className="bg-zinc-900 border border-white/10 rounded-lg shadow-xl p-6 w-full max-w-sm mx-4 text-white">
                        <h3 className="text-lg font-semibold">Close Guide?</h3>
                        <p className="mt-2 text-sm text-gray-400">
                            Are you sure you want to exit the Interactive Guide?
                        </p>
                        <div className="mt-6 flex justify-end gap-3">
                            <button
                                onClick={() => setShowCloseConfirm(false)}
                                className="px-4 py-2 text-sm font-medium rounded-md bg-zinc-800 hover:bg-zinc-700"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowCloseConfirm(false);
                                    closeGuide();
                                }}
                                className="px-4 py-2 text-sm font-medium rounded-md bg-red-600 hover:bg-red-700"
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default InteractiveGuideBar;
