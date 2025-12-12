import React, { useState } from 'react';
import { searchWithGoogle } from '../../services/geminiService';
import type { GroundingChunk } from '@google/genai';

interface GoogleSearchModalProps {
  onClose: () => void;
  onContentSelected: (content: string, sources: GroundingChunk[]) => void;
}

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-current"></div>;

const GoogleSearchModal: React.FC<GoogleSearchModalProps> = ({ onClose, onContentSelected }) => {
    const [query, setQuery] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState<{ text: string, sources: GroundingChunk[] } | null>(null);

    const handleSearch = async () => {
        if (!query.trim()) return;
        setIsLoading(true);
        setError('');
        setResult(null);
        try {
            const searchResult = await searchWithGoogle(query);
            setResult(searchResult);
        } catch (err: any) {
            setError(err.message || 'An error occurred during the search.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleUseContent = () => {
        if (result) {
            onContentSelected(result.text, result.sources);
            onClose();
        }
    };

    return (
        <div className="fixed inset-0 z-[10000] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in">
            <div className="relative bg-card border border-border rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col">
                <div className="p-4 border-b border-border flex justify-between items-center">
                    <h2 className="text-lg font-semibold text-card-foreground">Search with Google</h2>
                    <button onClick={onClose} className="p-1 rounded-full hover:bg-accent focus:outline-none focus:ring-2 focus:ring-ring">
                        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                    </button>
                </div>
                <div className="p-4 flex-grow overflow-y-auto">
                    <div className="flex gap-2 mb-4">
                        <input
                            type="text"
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            placeholder="Enter your search query..."
                            className="flex-1 bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                        />
                        <button onClick={handleSearch} disabled={isLoading} className="px-4 py-2 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50 flex items-center gap-2">
                            {isLoading ? <LoadingSpinner /> : 'Search'}
                        </button>
                    </div>
                    {error && <p className="text-sm text-destructive mb-4">{error}</p>}
                    <div className="space-y-4">
                        {isLoading && !result && (
                             <div className="text-center py-8">
                                <LoadingSpinner />
                                <p className="mt-2 text-muted-foreground">Searching...</p>
                            </div>
                        )}
                        {result && (
                            <div className="bg-background/50 p-4 rounded-md border border-border">
                                <h3 className="font-semibold mb-2 text-foreground">Result:</h3>
                                <p className="text-sm whitespace-pre-wrap">{result.text}</p>
                                {result.sources.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-border">
                                        <h4 className="font-semibold text-sm mb-2 text-foreground">Sources:</h4>
                                        <ul className="list-disc list-inside space-y-1">
                                            {result.sources.map((source, index) => source.web?.uri && (
                                                <li key={index} className="text-xs">
                                                    <a href={source.web.uri} target="_blank" rel="noopener noreferrer" className="text-primary underline hover:opacity-80">
                                                        {source.web.title || source.web.uri}
                                                    </a>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                <div className="p-4 border-t border-border flex justify-end gap-2">
                    <button onClick={onClose} className="px-4 py-2 text-sm rounded-md bg-secondary text-secondary-foreground hover:opacity-90">Close</button>
                    <button onClick={handleUseContent} disabled={!result} className="px-4 py-2 text-sm font-semibold rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50">
                        Use this Content
                    </button>
                </div>
            </div>
             <style>{`
                @keyframes fade-in {
                    from { opacity: 0; }
                    to { opacity: 1; }
                }
                .animate-fade-in { animation: fade-in 0.2s ease-out; }
            `}</style>
        </div>
    );
};

export default GoogleSearchModal;
