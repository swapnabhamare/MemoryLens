import React, { useState, useEffect } from 'react';
import { Dashboard } from './components/Dashboard';
import { FamilyPortal } from './components/FamilyPortal';
import { MemoryPalace } from './components/MemoryPalace';
import { Navigation } from './components/Navigation';
import { Login } from './components/Login';
import { StorageService } from './services/storageService';
import { UserProfile } from './types';

const App: React.FC = () => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'family' | 'memories' | 'settings'>('dashboard');

  useEffect(() => {
    // Check for existing session
    const existingUser = StorageService.getUser();
    if (existingUser && existingUser.isLoggedIn) {
      setUser(existingUser);
    }
  }, []);

  const handleLogin = (username: string) => {
    const newUser: UserProfile = { username, isLoggedIn: true };
    StorageService.saveUser(newUser);
    setUser(newUser);
    setActiveTab('dashboard');
  };

  const handleLogout = () => {
    StorageService.clearUser();
    setUser(null);
    setActiveTab('dashboard');
  };

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <main className="flex-1 w-full max-w-4xl mx-auto md:p-4">
        {activeTab === 'dashboard' && <Dashboard onLogout={handleLogout} />}
        {activeTab === 'family' && <FamilyPortal />}
        {activeTab === 'memories' && <MemoryPalace />}
        {activeTab === 'settings' && (
            <div className="p-8 text-center text-slate-500 animate-fade-in">
                <div className="w-20 h-20 bg-teal-600 rounded-full flex items-center justify-center mx-auto mb-6 shadow-xl shadow-teal-500/30">
                     <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                </div>
                <h2 className="text-2xl font-bold mb-2 text-slate-800">MemoryLens</h2>
                <p className="text-slate-400 font-medium mb-8">AI Companion for Dementia Care</p>
                
                <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 text-left max-w-sm mx-auto mb-8">
                    <h3 className="font-semibold text-slate-700 mb-2">About</h3>
                    <p className="text-sm text-slate-500 mb-4">Version 1.1.0</p>
                    <p className="text-sm text-slate-500">
                        All family photos and routine data are stored securely on this device. 
                        Image analysis is performed momentarily by Gemini AI and is not stored externally.
                    </p>
                    <div className="mt-4 pt-4 border-t border-slate-100">
                        <p className="text-sm text-slate-700"><strong>Current User:</strong> {user.username}</p>
                    </div>
                </div>

                <div className="space-y-4">
                  <button 
                    onClick={handleLogout}
                    className="w-full max-w-sm bg-red-50 text-red-600 hover:bg-red-100 font-medium py-3 rounded-xl transition-colors"
                  >
                    Sign Out & Change Settings
                  </button>
                </div>
            </div>
        )}
      </main>
      
      <Navigation 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
      />
    </div>
  );
};

export default App;