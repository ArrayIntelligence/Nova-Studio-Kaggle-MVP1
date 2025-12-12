import React, { useState, useEffect } from 'react';
import TaskContainer from './tasks/TaskContainer';
import { useTheme } from '../hooks/useTheme';
import { getBrowserInfo, BrowserInfo, initDB, addDocument, getAllDocuments, syncDatabase } from '../services/storageService';

const IconCheck = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-primary"><polyline points="20 6 9 17 4 12"></polyline></svg>;
const IconX = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-destructive"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>;
const IconDatabase = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><ellipse cx="12" cy="5" rx="9" ry="3"></ellipse><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"></path><path d="M3 5v14c0 1.66 4 3 9 3s 9-1.34 9-3V5"></path></svg>;
const IconCloud = () => <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>;
const LoadingSpinner = () => <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground"></div>;

const SettingsPage: React.FC<{ onBack: () => void }> = ({ onBack }) => {
    const { theme } = useTheme();
    const [info, setInfo] = useState<BrowserInfo | null>(null);
    const [dbName, setDbName] = useState('nova_local_db');
    const [isConnected, setIsConnected] = useState(false);
    const [documents, setDocuments] = useState<any[]>([]);
    const [pouchLoaded, setPouchLoaded] = useState(true);
    
    // Add Doc Form
    const [newDocTitle, setNewDocTitle] = useState('');
    const [newDocContent, setNewDocContent] = useState('');
    
    // Sync Form
    const [remoteUrl, setRemoteUrl] = useState(() => {
        // Initialize from localStorage if available
        return localStorage.getItem('nova_remote_db_url') || '';
    });
    const [syncStatus, setSyncStatus] = useState<'idle' | 'active' | 'error'>('idle');
    const [syncErrorMessage, setSyncErrorMessage] = useState('');

    useEffect(() => {
        setInfo(getBrowserInfo());
        // Check if PouchDB is actually available globally
        if (!(window as any).PouchDB) {
            setPouchLoaded(false);
        }
    }, []);

    // Persist remoteUrl to localStorage whenever it changes
    useEffect(() => {
        localStorage.setItem('nova_remote_db_url', remoteUrl);
    }, [remoteUrl]);

    const handleConnectDB = () => {
        try {
            initDB(dbName);
            setIsConnected(true);
            refreshDocs();
        } catch (e) {
            console.error(e);
            alert("Failed to initialize PouchDB. Please check if the library is loaded.");
        }
    };

    const refreshDocs = async () => {
        try {
            const docs = await getAllDocuments();
            setDocuments(docs);
        } catch (e) {
            console.error(e);
        }
    };

    const handleAddDoc = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newDocTitle.trim()) return;
        try {
            await addDocument({ 
                title: newDocTitle, 
                content: newDocContent, 
                createdAt: new Date().toISOString() 
            });
            setNewDocTitle('');
            setNewDocContent('');
            refreshDocs();
        } catch (e) {
            console.error(e);
            alert("Failed to add document.");
        }
    };

    const handleSync = () => {
        setSyncErrorMessage('');
        setSyncStatus('idle');

        // CHECKER: Verify if URL exists in Local Storage before proceeding
        const storedUrl = localStorage.getItem('nova_remote_db_url');

        if (!storedUrl) {
            setSyncStatus('error');
            setSyncErrorMessage("Remote Database URL is missing from Local Storage. Please re-enter the URL to save it again.");
            return;
        }

        try {
            // Use the stored URL to ensure we are using the persisted source of truth
            const sync = syncDatabase(storedUrl);
            setSyncStatus('active');
            
            sync.on('error', (err: any) => {
                console.error("Sync error", err);
                setSyncStatus('error');
                setSyncErrorMessage('Sync failed: ' + (err.message || 'Unknown error'));
            });
            sync.on('change', (info: any) => {
               refreshDocs(); // Update UI on incoming changes
            });
        } catch (e: any) {
            console.error(e);
            setSyncStatus('error');
            setSyncErrorMessage('Failed to initiate sync: ' + e.message);
        }
    };

    return (
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-20">
            <TaskContainer 
                title="Settings" 
                description="Detect browser capabilities, manage local storage, and configure remote synchronization." 
                onBack={onBack}
                backLabel="Back to Home"
            >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Browser Detection Panel */}
                    <div className="space-y-6">
                        <div className="bg-background/50 p-6 rounded-lg border border-border">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <IconCheck /> Browser Environment
                            </h3>
                            {info ? (
                                <div className="space-y-3 text-sm">
                                    <div className="flex justify-between items-center py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">Browser:</span>
                                        <span className="font-medium text-foreground">{info.browserName}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">IndexedDB Support:</span>
                                        <span className="flex items-center gap-1">{info.hasIndexedDB ? <><IconCheck/> Yes</> : <><IconX/> No</>}</span>
                                    </div>
                                    <div className="flex justify-between items-center py-2 border-b border-border/50">
                                        <span className="text-muted-foreground">PouchDB Available:</span>
                                        <span className="flex items-center gap-1">{info.hasPouchDB ? <><IconCheck/> Yes</> : <><IconX/> No</>}</span>
                                    </div>
                                    <div className="pt-2">
                                        <span className="text-muted-foreground block mb-1">User Agent:</span>
                                        <code className="block bg-input p-2 rounded text-xs break-all">{info.userAgent}</code>
                                    </div>
                                </div>
                            ) : (
                                <LoadingSpinner />
                            )}
                        </div>

                        {/* Remote Sync Panel */}
                        <div className="bg-background/50 p-6 rounded-lg border border-border">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <IconCloud /> Remote Sync (CouchDB)
                            </h3>
                            <div className="space-y-4">
                                <div>
                                    <label className="block text-sm font-medium text-foreground mb-1">Remote Database URL</label>
                                    <input 
                                        type="text" 
                                        value={remoteUrl}
                                        onChange={(e) => setRemoteUrl(e.target.value)}
                                        placeholder="http://admin:password@localhost:5984/my_db" 
                                        className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                    />
                                    <p className="text-xs text-muted-foreground mt-1">This URL is saved to your browser's local storage.</p>
                                </div>
                                <div>
                                    <div className="flex items-center justify-between">
                                        <button 
                                            onClick={handleSync}
                                            disabled={!isConnected || syncStatus === 'active'}
                                            className="px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 disabled:opacity-50"
                                        >
                                            {syncStatus === 'active' ? 'Syncing...' : 'Start Sync'}
                                        </button>
                                        <span className={`text-sm font-medium ${syncStatus === 'active' ? 'text-primary' : syncStatus === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
                                            Status: {syncStatus.toUpperCase()}
                                        </span>
                                    </div>
                                    {syncErrorMessage && (
                                        <div className="mt-3 p-2 bg-destructive/10 border border-destructive/20 rounded text-xs text-destructive">
                                            <strong>Alert:</strong> {syncErrorMessage}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Database Management Panel */}
                    <div className="flex flex-col h-full">
                        <div className="bg-background/50 p-6 rounded-lg border border-border flex-grow flex flex-col">
                            <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                                <IconDatabase /> Local Database (PouchDB)
                            </h3>

                            {!pouchLoaded ? (
                                <div className="p-4 bg-destructive/10 border border-destructive/50 rounded-md text-destructive text-sm">
                                    <strong>Error:</strong> PouchDB library is not loaded. Please ensure you have internet access to load the library from CDN or check your browser extensions (like ad blockers) that might be blocking scripts.
                                </div>
                            ) : (
                                <>
                                    {!isConnected ? (
                                        <div className="flex items-end gap-2 mb-6">
                                            <div className="flex-1">
                                                <label className="block text-sm font-medium text-foreground mb-1">Database Name</label>
                                                <input 
                                                    type="text" 
                                                    value={dbName}
                                                    onChange={(e) => setDbName(e.target.value)}
                                                    className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                                />
                                            </div>
                                            <button 
                                                onClick={handleConnectDB}
                                                className={`px-4 py-2 text-sm font-bold text-primary-foreground rounded-md shadow-sm ${theme.primaryGradientClass}`}
                                            >
                                                Connect
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="mb-6 flex justify-between items-center bg-secondary/30 p-2 rounded-md">
                                            <span className="text-sm font-medium">Connected to: <span className="text-primary">{dbName}</span></span>
                                            <span className="text-xs bg-green-500/20 text-green-500 px-2 py-1 rounded-full">Active</span>
                                        </div>
                                    )}

                                    {/* Add Doc Form */}
                                    <form onSubmit={handleAddDoc} className="space-y-3 mb-6 p-4 border border-border/50 rounded-md bg-card/30">
                                        <h4 className="text-sm font-semibold text-muted-foreground">Add Document</h4>
                                        <input 
                                            type="text" 
                                            placeholder="Title / Key"
                                            value={newDocTitle}
                                            onChange={(e) => setNewDocTitle(e.target.value)}
                                            className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            disabled={!isConnected}
                                        />
                                        <input 
                                            type="text" 
                                            placeholder="Content / Value"
                                            value={newDocContent}
                                            onChange={(e) => setNewDocContent(e.target.value)}
                                            className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                            disabled={!isConnected}
                                        />
                                        <div className="flex justify-end">
                                            <button 
                                                type="submit" 
                                                disabled={!isConnected}
                                                className="px-3 py-1 text-xs font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 disabled:opacity-50"
                                            >
                                                Save Document
                                            </button>
                                        </div>
                                    </form>

                                    {/* Doc List */}
                                    <div className="flex-grow overflow-y-auto max-h-[300px] space-y-2">
                                        <h4 className="text-sm font-semibold text-muted-foreground mb-2">Stored Documents ({documents.length})</h4>
                                        {documents.length === 0 ? (
                                            <p className="text-sm text-muted-foreground italic text-center py-4">No documents found.</p>
                                        ) : (
                                            documents.map((doc: any) => (
                                                <div key={doc._id} className="p-3 bg-card border border-border rounded-md hover:border-primary/50 transition-colors">
                                                    <div className="flex justify-between items-start">
                                                        <span className="font-medium text-sm text-foreground">{doc.title || doc._id}</span>
                                                        <span className="text-[10px] text-muted-foreground bg-secondary px-1 rounded">{doc._id.slice(0, 8)}...</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground mt-1">{doc.content}</p>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>
            </TaskContainer>
        </div>
    );
};

export default SettingsPage;