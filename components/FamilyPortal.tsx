import React, { useState, useEffect } from 'react';
import { StorageService } from '../services/storageService';
import { FamilyMember, Routine } from '../types';

export const FamilyPortal: React.FC = () => {
  const [family, setFamily] = useState<FamilyMember[]>([]);
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [activeTab, setActiveTab] = useState<'family' | 'routines'>('family');

  // Form States
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRelation, setNewMemberRelation] = useState('');
  const [newMemberNotes, setNewMemberNotes] = useState('');
  const [newMemberPhoto, setNewMemberPhoto] = useState<string | null>(null);
  
  const [newRoutineTime, setNewRoutineTime] = useState('');
  const [newRoutineActivity, setNewRoutineActivity] = useState('');

  useEffect(() => {
    setFamily(StorageService.getFamily());
    setRoutines(StorageService.getRoutines());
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
             setNewMemberPhoto(dataUrl.split(',')[1]);
           }
        };
        img.src = event.target?.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const addFamilyMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMemberName || !newMemberRelation) return;

    const newMember: FamilyMember = {
      id: Date.now().toString(),
      name: newMemberName,
      relation: newMemberRelation,
      photoBase64: newMemberPhoto,
      notes: newMemberNotes
    };

    try {
        StorageService.saveFamilyMember(newMember);
        setFamily(StorageService.getFamily());
        setNewMemberName('');
        setNewMemberRelation('');
        setNewMemberNotes('');
        setNewMemberPhoto(null);
    } catch (err) {
        alert("Failed to save. Storage might be full.");
    }
  };

  const removeFamilyMember = (id: string) => {
    StorageService.removeFamilyMember(id);
    setFamily(StorageService.getFamily());
  };

  const addRoutine = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoutineTime || !newRoutineActivity) return;

    const newRoutine: Routine = {
      id: Date.now().toString(),
      time: newRoutineTime,
      activity: newRoutineActivity,
      description: ''
    };

    StorageService.saveRoutine(newRoutine);
    setRoutines(StorageService.getRoutines());
    setNewRoutineTime('');
    setNewRoutineActivity('');
  };

  const removeRoutine = (id: string) => {
    StorageService.removeRoutine(id);
    setRoutines(StorageService.getRoutines());
  };

  return (
    <div className="max-w-3xl mx-auto p-6 pb-24">
      <header className="mb-8">
        <h1 className="text-3xl font-bold text-slate-800">MemoryLens</h1>
        <p className="text-slate-500">Manage memories and daily structures safely.</p>
        <div className="mt-4 p-4 bg-yellow-50 border-l-4 border-yellow-400 text-sm text-yellow-800">
          <p><strong>Privacy Note:</strong> All data (names, photos, routines) is stored locally on this device. It is only sent to the AI for momentary analysis and is never saved on external servers.</p>
        </div>
      </header>

      <div className="flex border-b border-slate-200 mb-6">
        <button 
          onClick={() => setActiveTab('family')}
          className={`pb-3 px-6 font-medium text-sm transition-colors ${activeTab === 'family' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Family & Faces
        </button>
        <button 
          onClick={() => setActiveTab('routines')}
          className={`pb-3 px-6 font-medium text-sm transition-colors ${activeTab === 'routines' ? 'border-b-2 border-teal-600 text-teal-700' : 'text-slate-500 hover:text-slate-700'}`}
        >
          Daily Routines
        </button>
      </div>

      {activeTab === 'family' && (
        <div className="space-y-8 animate-fade-in">
          {/* Add Member Form */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Add New Person</h3>
            <form onSubmit={addFamilyMember} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Name</label>
                  <input 
                    type="text" 
                    value={newMemberName}
                    onChange={(e) => setNewMemberName(e.target.value)}
                    className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="e.g. Sarah"
                    required 
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Relationship</label>
                  <input 
                    type="text" 
                    value={newMemberRelation}
                    onChange={(e) => setNewMemberRelation(e.target.value)}
                    className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                    placeholder="e.g. Daughter"
                    required
                  />
                </div>
              </div>
              
              <div>
                 <label className="block text-sm font-medium text-slate-700 mb-1">Memory Note / Anecdote (AI will whisper this)</label>
                 <textarea 
                    value={newMemberNotes}
                    onChange={(e) => setNewMemberNotes(e.target.value)}
                    className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none h-20"
                    placeholder="e.g. She loves gardening and brought you those roses."
                  />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Reference Photo (Important for Recognition)</label>
                <div className="flex items-center space-x-4">
                  <label className="cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-600 px-4 py-2 rounded-lg transition-colors border border-slate-300">
                    <span className="flex items-center gap-2">
                       <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                       Choose Photo
                    </span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {newMemberPhoto && <span className="text-green-600 text-sm font-medium flex items-center gap-1"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg> Photo Selected</span>}
                </div>
              </div>
              <button type="submit" className="w-full bg-teal-600 text-white py-2 rounded-lg font-medium hover:bg-teal-700 transition-colors">
                Save to Memory
              </button>
            </form>
          </div>

          {/* List Members */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {family.map(member => (
              <div key={member.id} className="flex items-center p-4 bg-white rounded-xl shadow-sm border border-slate-100 relative group">
                <div className="h-16 w-16 rounded-full bg-slate-200 overflow-hidden flex-shrink-0 border-2 border-white shadow-sm">
                  {member.photoBase64 ? (
                     <img src={`data:image/jpeg;base64,${member.photoBase64}`} alt={member.name} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                    </div>
                  )}
                </div>
                <div className="ml-4 flex-1">
                  <h4 className="font-bold text-slate-800">{member.name}</h4>
                  <p className="text-slate-500 text-xs uppercase font-bold tracking-wider mb-1">{member.relation}</p>
                  {member.notes && <p className="text-slate-400 text-xs italic line-clamp-2">"{member.notes}"</p>}
                </div>
                <button 
                  onClick={() => removeFamilyMember(member.id)}
                  className="absolute top-2 right-2 p-1 text-slate-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all"
                  aria-label="Remove"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                </button>
              </div>
            ))}
            {family.length === 0 && (
              <div className="col-span-full text-center py-10 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No family members added yet. Add a person to help the AI recognize them.
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'routines' && (
        <div className="space-y-8 animate-fade-in">
           {/* Add Routine Form */}
           <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
            <h3 className="text-lg font-semibold text-slate-800 mb-4">Add Routine Reminder</h3>
            <form onSubmit={addRoutine} className="flex gap-4 items-end">
              <div className="flex-1">
                <label className="block text-sm font-medium text-slate-700 mb-1">Time</label>
                <input 
                  type="time" 
                  value={newRoutineTime}
                  onChange={(e) => setNewRoutineTime(e.target.value)}
                  className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  required 
                />
              </div>
              <div className="flex-[2]">
                <label className="block text-sm font-medium text-slate-700 mb-1">Activity</label>
                <input 
                  type="text" 
                  value={newRoutineActivity}
                  onChange={(e) => setNewRoutineActivity(e.target.value)}
                  className="w-full p-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500 focus:outline-none"
                  placeholder="e.g. Take Blood Pressure Medication"
                  required
                />
              </div>
              <button type="submit" className="bg-teal-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-teal-700 transition-colors h-[42px]">
                Add
              </button>
            </form>
          </div>

          <div className="space-y-3">
             {routines
                .sort((a,b) => a.time.localeCompare(b.time))
                .map(routine => (
               <div key={routine.id} className="flex items-center justify-between p-4 bg-white rounded-xl shadow-sm border-l-4 border-teal-500">
                 <div className="flex items-center gap-4">
                   <div className="bg-teal-50 text-teal-700 font-bold px-3 py-1 rounded-md text-sm">
                     {routine.time}
                   </div>
                   <span className="text-slate-700 font-medium">{routine.activity}</span>
                 </div>
                 <button 
                  onClick={() => removeRoutine(routine.id)}
                  className="text-slate-400 hover:text-red-500 p-2"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                 </button>
               </div>
             ))}
             {routines.length === 0 && (
              <div className="text-center py-10 text-slate-400 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No daily routines set. Add reminders for medicine, meals, or rest.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};