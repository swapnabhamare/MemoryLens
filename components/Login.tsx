import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storageService';

interface LoginProps {
  onLogin: (username: string) => void;
}

export const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  useEffect(() => {
    // Check if the environment variable is present
    const envKey = process.env.API_KEY;
    
    // If no environment key is securely injected, we allow the user to manage it
    if (!envKey || envKey.trim() === '') {
        setShowKeyInput(true);
        const storedKey = StorageService.getApiKey();
        if (storedKey) {
            setApiKey(storedKey);
        }
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (username.trim()) {
      // If we are showing the key input, save whatever is in there
      if (showKeyInput && apiKey.trim()) {
          StorageService.saveApiKey(apiKey.trim());
      }
      onLogin(username);
    }
  };

  const toggleKeyInput = () => {
      setShowKeyInput(!showKeyInput);
      // If opening and empty, fill with default from storage if available
      if (!showKeyInput && !apiKey) {
          const stored = StorageService.getApiKey();
          if (stored) {
            setApiKey(stored);
          }
      }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
      <div className="bg-white max-w-md w-full rounded-2xl shadow-xl p-8 border border-slate-100">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-teal-600 rounded-full flex items-center justify-center mx-auto mb-4 shadow-lg shadow-teal-500/30">
             <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
          </div>
          <h1 className="text-3xl font-bold text-slate-900">MemoryLens</h1>
          <p className="text-slate-500 mt-2">AI Companion for Dementia Care</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="username" className="block text-sm font-medium text-slate-700 mb-2">
              Who is using this device?
            </label>
            <input
              type="text"
              id="username"
              required
              className="w-full px-4 py-3 bg-white text-slate-900 rounded-lg border border-slate-300 focus:ring-2 focus:ring-teal-500 focus:outline-none transition-all"
              placeholder="Enter name (e.g. John)"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
            />
          </div>

          {showKeyInput ? (
              <div className="animate-fade-in bg-yellow-50 p-4 rounded-xl border border-yellow-200">
                <div className="flex justify-between items-center mb-2">
                    <label htmlFor="apiKey" className="block text-sm font-bold text-yellow-800">
                      Gemini API Key
                    </label>
                    <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-xs text-teal-600 underline">Get Key</a>
                </div>
                <input
                  type="text"
                  id="apiKey"
                  required
                  className="w-full px-4 py-2 bg-white text-slate-900 rounded-lg border border-yellow-300 focus:ring-2 focus:ring-yellow-500 focus:outline-none transition-all text-sm font-mono"
                  placeholder="Paste AI Studio Key here"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <p className="text-[10px] text-yellow-700 mt-2">
                   This key will be stored securely on this device.
                </p>
              </div>
          ) : (
             <div className="text-center">
                 <button type="button" onClick={toggleKeyInput} className="text-xs text-slate-400 hover:text-teal-600 underline">
                     Update API Key
                 </button>
             </div>
          )}

          <button
            type="submit"
            className="w-full bg-teal-600 text-white py-3 rounded-xl font-semibold hover:bg-teal-700 focus:ring-4 focus:ring-teal-500/20 transition-all shadow-lg shadow-teal-600/20"
          >
            Start Companion
          </button>
        </form>
        
        <div className="mt-8 text-center">
            <p className="text-xs text-slate-400">
                Data is stored locally on your device for privacy.
            </p>
        </div>
      </div>
    </div>
  );
};