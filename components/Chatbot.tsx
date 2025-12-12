import React, { useState, useEffect, useRef, FormEvent, useCallback } from 'react';
import type { Chat } from '@google/genai';
import { initializeChat, sendInitialMessage, sendMessage } from '../services/geminiService';
import type { ChatMessage } from '../types';
import { useTheme } from '../hooks/useTheme';

// SVG Icons for the UI
const ChatIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
    </svg>
);
const SendIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="22" y1="2" x2="11" y2="13"></line>
        <polygon points="22 2 15 22 11 13 2 9 22 2"></polygon>
    </svg>
);
const RetractIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="6 9 12 15 18 9"></polyline>
    </svg>
);
const LoadingDots = () => (
    <div className="flex items-center space-x-1">
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse [animation-delay:-0.3s]"></div>
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse [animation-delay:-0.15s]"></div>
        <div className="w-2 h-2 bg-muted-foreground rounded-full animate-pulse"></div>
    </div>
);

const CHAT_WINDOW_WIDTH = 384; // Corresponds to sm:w-96
const CHAT_WINDOW_HEIGHT = 512; // Corresponds to h-[32rem]
const CHAT_HEAD_SIZE = 64; // Corresponds to w-16, h-16
const SCREEN_PADDING = 16; // 1rem

const Chatbot: React.FC = () => {
  const { theme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  
  const chatbotRef = useRef<HTMLDivElement>(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const didDrag = useRef(false);
  const lastHeadPosition = useRef({ x: 0, y: 0 });

  const chatRef = useRef<Chat | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initialPos = {
      x: window.innerWidth - 80,
      y: window.innerHeight - 80,
    };
    setPosition(initialPos);
    lastHeadPosition.current = initialPos;

    const init = async () => {
      try {
        const chatSession = initializeChat();
        chatRef.current = chatSession;

        const responseStream = await sendInitialMessage(chatSession);
        let text = '';
        for await (const chunk of responseStream) {
            text += chunk.text;
        }
        setMessages([{ role: 'model', content: text }]);
      } catch(error) {
        console.error("Failed to initialize chatbot:", error);
        setMessages([{ role: 'model', content: 'Sorry, I am currently unavailable. Please try again later.'}]);
      } finally {
        setIsLoading(false);
      }
    };
    init();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isLoading]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (isOpen) return;
    didDrag.current = false;
    dragStartPos.current = { x: e.clientX, y: e.clientY };
    setIsDragging(true);
  };

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!chatbotRef.current) return;
    
    if (Math.abs(e.clientX - dragStartPos.current.x) > 5 || Math.abs(e.clientY - dragStartPos.current.y) > 5) {
        didDrag.current = true;
    }
    
    setPosition(currentPosition => {
        const dx = e.clientX - dragStartPos.current.x;
        const dy = e.clientY - dragStartPos.current.y;

        dragStartPos.current = { x: e.clientX, y: e.clientY };

        const newX = currentPosition.x + dx;
        const newY = currentPosition.y + dy;
        
        const newClampedX = Math.max(0, Math.min(newX, window.innerWidth - chatbotRef.current.offsetWidth));
        const newClampedY = Math.max(0, Math.min(newY, window.innerHeight - chatbotRef.current.offsetHeight));
        
        return { x: newClampedX, y: newClampedY };
    });
  }, []);

  const handleMouseUp = useCallback(() => {
    if (!didDrag.current && !isOpen) {
        lastHeadPosition.current = position;
        setPosition(currentPosition => {
            const idealX = currentPosition.x + CHAT_HEAD_SIZE - CHAT_WINDOW_WIDTH;
            const idealY = currentPosition.y + CHAT_HEAD_SIZE - CHAT_WINDOW_HEIGHT;

            const newX = Math.max(
                SCREEN_PADDING,
                Math.min(idealX, window.innerWidth - CHAT_WINDOW_WIDTH - SCREEN_PADDING)
            );
            const newY = Math.max(
                SCREEN_PADDING,
                Math.min(idealY, window.innerHeight - CHAT_WINDOW_HEIGHT - SCREEN_PADDING)
            );
            return { x: newX, y: newY };
        });
        setIsOpen(true);
    }
    setIsDragging(false);
  }, [isOpen, position]);
  
  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const handleClose = () => {
    setIsOpen(false);
    setPosition(lastHeadPosition.current);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const chat = chatRef.current;
    if (!input.trim() || !chat || isLoading) return;
    
    const userMessage: ChatMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input;
    setInput('');
    setIsLoading(true);

    try {
        const responseStream = await sendMessage(chat, currentInput);
        
        let fullResponse = '';
        setMessages(prev => [...prev, { role: 'model', content: '' }]);

        for await (const chunk of responseStream) {
            fullResponse += chunk.text;
            setMessages(prev => {
                const newMessages = [...prev];
                newMessages[newMessages.length - 1].content = fullResponse;
                return newMessages;
            });
        }
    } catch (error) {
        console.error("Error sending message:", error);
        setMessages(prev => [...prev, { role: 'model', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div
      ref={chatbotRef}
      className="fixed z-[9999] transition-all"
      style={{
        left: `${position.x}px`,
        top: `${position.y}px`,
        cursor: isOpen ? 'default' : (isDragging ? 'grabbing' : 'grab'),
      }}
    >
      {!isOpen && (
        <div 
          onMouseDown={handleMouseDown}
          className={`w-16 h-16 rounded-full flex items-center justify-center text-primary-foreground shadow-lg cursor-pointer hover:scale-110 transition-transform ${theme.primaryGradientClass}`}
          aria-label="Open Chat"
        >
          <ChatIcon />
        </div>
      )}

      {isOpen && (
        <div className="w-80 sm:w-96 h-[32rem] bg-card text-card-foreground rounded-lg shadow-2xl flex flex-col transition-all duration-300 ease-in-out origin-bottom-right animate-[slide-in_0.3s_ease-out] will-change-transform backdrop-blur-sm">
            <div className="flex justify-between items-center p-3 border-b border-border flex-shrink-0">
                <h3 className="font-bold">Nova Support</h3>
                <button onClick={handleClose} className="p-1 rounded-full hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring" aria-label="Retract Chat">
                    <RetractIcon />
                </button>
            </div>
            <div className="flex-1 p-4 overflow-y-auto">
                {messages.map((msg, index) => (
                    <div key={index} className={`flex items-end gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
                        <div className={`max-w-[85%] rounded-lg px-3 py-2 text-sm ${msg.role === 'user' ? `text-primary-foreground rounded-br-none ${theme.primaryGradientClass}` : 'bg-secondary text-secondary-foreground rounded-bl-none'}`}>
                           {msg.content}
                        </div>
                    </div>
                ))}
                {isLoading && (
                     <div className="flex justify-start mb-4">
                         <div className="rounded-lg px-3 py-2 bg-secondary text-secondary-foreground rounded-bl-none">
                            <LoadingDots />
                         </div>
                     </div>
                )}
                <div ref={messagesEndRef} />
            </div>
            <form onSubmit={handleSubmit} className="p-3 border-t border-border flex items-center gap-2 flex-shrink-0">
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Ask something..."
                    aria-label="Chat input"
                    className="flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring disabled:opacity-50"
                    disabled={isLoading}
                />
                <button type="submit" className={`p-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 focus:ring-offset-background transition-opacity ${theme.primaryGradientClass}`} disabled={isLoading || !input.trim()} aria-label="Send Message">
                    <span className="text-primary-foreground"><SendIcon /></span>
                </button>
            </form>
            <style>{`
                @keyframes slide-in {
                    from { opacity: 0; transform: translateY(20px) scale(0.95); }
                    to { opacity: 1; transform: translateY(0) scale(1); }
                }
            `}</style>
        </div>
      )}
    </div>
  );
};

export default Chatbot;