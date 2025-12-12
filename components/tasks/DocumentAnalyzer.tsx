
import React, { useState } from 'react';
import { analyzeDocument } from '../../services/geminiService';
import TaskContainer from './TaskContainer';
import { useTheme } from '../../hooks/useTheme';

const LoadingSpinner = () => <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-foreground"></div>;

const readFileAsBase64 = (file: File): Promise<{ data: string, mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({ data: base64String, mimeType: file.type });
    };
    reader.onerror = (error) => reject(error);
    reader.readAsDataURL(file);
  });
};

const DocumentAnalyzer: React.FC<{ onBack: () => void }> = ({ onBack }) => {
  const { theme } = useTheme();
  const [prompt, setPrompt] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [filePreview, setFilePreview] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (selectedFile) {
        setFile(selectedFile);
        if (selectedFile.type.startsWith('image/')) {
            setFilePreview(URL.createObjectURL(selectedFile));
        } else {
            setFilePreview(null);
        }
    }
  };

  const handleSubmit = async () => {
    if (!prompt.trim() || !file) {
      setError('Please provide a file and a prompt.');
      return;
    }
    
    setIsLoading(true);
    setError('');
    setAnalysisResult(null);

    try {
      const filePayload = await readFileAsBase64(file);
      const response = await analyzeDocument(prompt, filePayload);
      setAnalysisResult(response.text);
    } catch (err: any) {
      console.error("Analysis failed:", err);
      setError(err.message || 'Failed to analyze the document.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <TaskContainer title="Document Intelligence" description="Analyze, summarize, and get insights from your files." onBack={onBack}>
      <div className="space-y-6">
        <div>
          <label className="block text-sm font-medium text-foreground mb-1">Upload File</label>
           <div className="mt-2 flex items-center gap-4">
              <input type="file" id="file-upload" accept="image/*,text/plain,text/markdown" onChange={handleFileChange} className="hidden" />
              <label htmlFor="file-upload" className="cursor-pointer px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-90 transition-opacity">
                Choose File
              </label>
              {file && <span className="text-sm text-muted-foreground">{file.name}</span>}
          </div>
          {filePreview && <img src={filePreview} alt="Preview" className="mt-4 rounded-lg max-h-40 border border-border" />}
        </div>
        
        <div>
          <label htmlFor="prompt" className="block text-sm font-medium text-foreground mb-1">What should I do with this file?</label>
          <textarea
            id="prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Summarize this document in three bullet points."
            className="w-full bg-input border border-border rounded-md px-3 py-2 text-sm min-h-[100px] focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
        
        {error && (
            <div className="mt-4 p-4 bg-red-950/50 border border-red-500/50 rounded-lg backdrop-blur-sm animate-[fade-in_0.3s_ease-out]">
                <p className="text-base text-white text-center font-medium tracking-wide drop-shadow-sm">
                    {error}
                </p>
            </div>
        )}
        
        <div className="flex justify-center pt-4">
          <button
            onClick={handleSubmit}
            disabled={isLoading || !file}
            className={`inline-flex items-center gap-2 px-8 py-3 text-base font-bold text-primary-foreground rounded-md shadow-lg transform transition-all hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed ${theme.primaryGradientClass}`}
          >
            {isLoading ? <LoadingSpinner /> : 'Analyze'}
          </button>
        </div>

        {(isLoading || analysisResult) && (
             <div className="pt-4">
                <h3 className="text-lg font-semibold mb-2">Analysis Result:</h3>
                <div className="bg-background/50 p-4 rounded-md min-h-[150px] max-h-[400px] overflow-y-auto border border-border whitespace-pre-wrap">
                    {isLoading ? <span className="animate-pulse">Analyzing...</span> : analysisResult}
                </div>
            </div>
        )}
      </div>
    </TaskContainer>
  );
};

export default DocumentAnalyzer;
