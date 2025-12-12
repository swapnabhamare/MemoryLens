import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storageService';
import { Memory } from '../types';

export const MemoryPalace: React.FC = () => {
  const [memories, setMemories] = useState<Memory[]>([]);
  
  // Form States
  const [newMemoryTitle, setNewMemoryTitle] = useState('');
  const [newMemoryDesc, setNewMemoryDesc] = useState('');
  const [newMemoryPhoto, setNewMemoryPhoto] = useState<string | null>(null);

  useEffect(() => {
    setMemories(StorageService.getMemories());
  }, []);

  // Updated to resize image to avoid LocalStorage quotas (5MB limit)
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const img = new Image();
        img.onload = () => {
           // Create canvas to resize
           const canvas = document.createElement('canvas');
           const MAX_WIDTH = 800;
           const scaleSize = MAX_WIDTH / img.width;
           // Only resize if bigger than max width
           const finalScale = scaleSize < 1 ? scaleSize : 1;
           
           canvas.width = img.width * finalScale;
           canvas.height = img.height * finalScale;
           
           const ctx = canvas.getContext('2d');
           if (ctx) {
             ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
             // Compress to JPEG 0.7
             const dataUrl = canvas.toDataURL('image/jpeg', 0.7);
             // Strip prefix for storage
             setNewMemoryPhoto(dataUrl.split(',')[1]);
           }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemoryTitle || !newMemoryPhoto) return;

    const newMemory: Memory = {
      id: Date.now().toString(),
      title: newMemoryTitle,
      description: newMemoryDesc,
      photoBase64: newMemoryPhoto,
      date: new Date().toISOString()
    };

    try {
        StorageService.saveMemory(newMemory);
        setMemories(StorageService.getMemories());
        setNewMemoryTitle('');
        setNewMemoryDesc('');
        setNewMemoryPhoto(null);
    } catch (err) {
        alert("Failed to save. Storage might be full.");
    }
  };

  const removeMemory = (id: string) => {
    StorageService.removeMemory(id);
    setMemories(StorageService.getMemories());
  };

  return (
    <div className="max-w-3xl mx-auto p-6 pb-24">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">Memory Palace</h1>
        <p className="text-slate-500">Reconstruct important places and moments.</p>
        <div className="mt-4 p-4 bg-purple-50 border-l-4 border-purple-400 text-sm text-purple-800">
          <p>Upload photos of important places (e.g., "Childhood Home", "Wedding Venue"). The AI will use these to help recognize locations and spark memories.</p>
        </div>
      </header>

      <div className="space-y-8 animate-fade-in">
        {/* Add Memory Form */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
          <h3 className="text-lg font-semibold text-slate-800 mb-4">Add New Memory</h3>
          <form onSubmit={addMemory} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Title</label>
              <input 
                type="text" 
                value={newMemoryTitle}
                onChange={(e) => setNewMemoryTitle(e.target.value)}
                className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none"
                placeholder="e.g. My Old Garden"
                required 
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Description (What makes this special?)</label>
              <textarea 
                value={newMemoryDesc}
                onChange={(e) => setNewMemoryDesc(e.target.value)}
                className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:outline-none h-24"
                placeholder="e.g. This is where I planted roses with my mother."
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Photo (Required)</label>
              <div className="flex items-center space-x-4">
                <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg transition-colors border border-slate-300">
                  <span className="flex items-center gap-2">
                     <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                     Choose Photo
                  </span>
                  <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                </label>
                {newMemoryPhoto && <span className="text-green-600 text-sm font-medium flex items-center gap-1"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Photo Selected</span>}
              </div>
            </div>
            <button type="submit" className="w-full bg-purple-600 text-white py-2 rounded-lg font-medium hover:bg-purple-700 transition-colors">
              Save Memory
            </button>
          </form>
        </div>

        {/* List Memories */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {memories.map(memory => (
            <div key={memory.id} className="bg-white rounded-xl shadow-sm border border-slate-100 overflow-hidden group">
              <div className="relative h-48 bg-slate-200">
                 <img src={`data:image/jpeg;base64,${memory.photoBase64}`} alt={memory.title} className="w-full h-full object-cover" />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
                 <div className="absolute bottom-0 left-0 p-4">
                   <h4 className="text-white font-bold text-lg">{memory.title}</h4>
                 </div>
                 <button 
                  onClick={() => removeMemory(memory.id)}
                  className="absolute top-2 right-2 p-2 bg-black/50 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-red-500"
                  aria-label="Remove"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
              <div className="p-4">
                <p className="text-slate-600 text-sm leading-relaxed">{memory.description}</p>
              </div>
            </div>
          ))}
          {memories.length === 0 && (
            <div className="col-span-full text-center py-10 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No memories added yet. Build your memory palace to help the AI guide you.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};