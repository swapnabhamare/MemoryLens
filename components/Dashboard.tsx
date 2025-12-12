import React, { useRef, useState, useEffect, useCallback } from 'react';
import { analyzeScene } from '../services/geminiService';
import { StorageService } from '../services/storageService';

interface DashboardProps {
    onLogout?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onLogout }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastThought, setLastThought] = useState<string>("Initializing vision...");
  
  const [hasStarted, setHasStarted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [voice, setVoice] = useState<SpeechSynthesisVoice | null>(null);
  
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Initialize consistent voice
  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;

    const loadVoice = () => {
      if (!window.speechSynthesis) return;
      const allVoices = window.speechSynthesis.getVoices();
      if (allVoices.length === 0) return;

      const preferredVoice = 
        allVoices.find(v => v.name === 'Google US English') ||
        allVoices.find(v => v.name === 'Samantha') ||
        allVoices.find(v => v.name.includes('Female')) ||
        allVoices[0];
      
      setVoice(current => {
        if (current && current.name === preferredVoice.name) return current;
        return preferredVoice;
      });
    };

    loadVoice();
    if (window.speechSynthesis.onvoiceschanged !== undefined) {
      window.speechSynthesis.onvoiceschanged = loadVoice;
    }
  }, []);

  // Text-to-Speech Helper
  const speak = useCallback((text: string) => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      utteranceRef.current = utterance;
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      if (voice) utterance.voice = voice;
      
      utterance.onend = () => { utteranceRef.current = null; };
      utterance.onerror = (e) => { 
          console.error("Speech error", e); 
          utteranceRef.current = null; 
      };

      window.speechSynthesis.speak(utterance);
    }
  }, [voice]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Ensure stream is attached to video whenever videoRef becomes available
  useEffect(() => {
    if (hasStarted && videoRef.current && streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
    }
  }, [hasStarted]);

  const performAnalysis = useCallback(async () => {
    if (!videoRef.current || !canvasRef.current || !hasStarted || isAnalyzing) return;
    
    if (videoRef.current.readyState !== 4) return;

    setIsAnalyzing(true);
    try {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        const base64Image = canvas.toDataURL('image/jpeg', 0.7).split(',')[1];
        
        const family = StorageService.getFamily();
        const routines = StorageService.getRoutines();
        const memories = StorageService.getMemories();

        const result = await analyzeScene(base64Image, family, routines, memories);
        
        setLastThought(result);
        speak(result);
      }
    } catch (err) {
      console.error("Analysis failed", err);
    } finally {
      setIsAnalyzing(false);
    }
  }, [hasStarted, isAnalyzing, speak]);

  useEffect(() => {
    if (!hasStarted) return;
    const intervalId = setInterval(() => {
        performAnalysis();
    }, 8000);
    return () => clearInterval(intervalId);
  }, [hasStarted, performAnalysis]);

  const handleStart = async () => {
    setHasStarted(true);
    setError(null);

    // 2. Unlock Audio Context
    if (typeof window !== 'undefined' && window.speechSynthesis) {
        const dummy = new SpeechSynthesisUtterance("Starting camera");
        window.speechSynthesis.speak(dummy);
    }

    const setStream = (stream: MediaStream) => {
        streamRef.current = stream;
        // Attach immediately if ref is ready
        if (videoRef.current) {
            videoRef.current.srcObject = stream;
        }
    };

    try {
        // Attempt 1: Ideal scenario (Environment facing + Audio)
        try {
             const stream = await navigator.mediaDevices.getUserMedia({ 
                 video: { facingMode: 'environment' },
                 audio: true 
             });
             setStream(stream);
             return;
        } catch (e) {
            console.warn("Env+Audio failed", e);
        }

        // Attempt 2: Generic Video + Audio
        try {
             const stream = await navigator.mediaDevices.getUserMedia({ 
                 video: true,
                 audio: true 
             });
             setStream(stream);
             return;
        } catch (e) {
            console.warn("Video+Audio failed", e);
        }

        // Attempt 3: Video Only (Crucial if Microphone permission is denied)
        try {
             const stream = await navigator.mediaDevices.getUserMedia({ 
                 video: { facingMode: 'environment' }
             });
             setStream(stream);
             return;
        } catch (e) {
             console.warn("Env Video only failed", e);
        }

        // Attempt 4: Any Video Only
        const stream = await navigator.mediaDevices.getUserMedia({ 
            video: true
        });
        setStream(stream);

    } catch (finalErr: any) {
         console.error("All camera attempts failed", finalErr);
         
         let msg = "Camera access failed.";
         if (finalErr.name === 'NotAllowedError' || finalErr.name === 'PermissionDeniedError') {
             msg = "Permission denied. Please reset permissions for this site and allow Camera access.";
         } else if (finalErr.name === 'NotFoundError' || finalErr.name === 'DevicesNotFoundError') {
             msg = "No camera found on this device.";
         } else if (finalErr.name === 'NotReadableError' || finalErr.name === 'TrackStartError') {
             msg = "Camera is currently in use by another app.";
         }
         
         setError(msg);
         setHasStarted(false); 
    }
  };

  if (!hasStarted) {
    return (
      <div className="h-full w-full bg-slate-900 flex flex-col items-center justify-center p-8 text-center space-y-6">
         <div className="w-24 h-24 bg-teal-600 rounded-full flex items-center justify-center animate-pulse shadow-[0_0_40px_rgba(13,148,136,0.3)]">
            <svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
         </div>
         <div>
           <h2 className="text-2xl font-bold text-white mb-2">Ready to Start?</h2>
           <p className="text-slate-400">Tap below to activate camera and voice.</p>
         </div>
         <button 
           onClick={handleStart}
           className="bg-white text-teal-900 text-lg font-bold px-10 py-4 rounded-full shadow-xl hover:scale-105 transition-transform"
         >
           Start Companion
         </button>
         
         {error && (
             <div className="bg-red-900/40 border border-red-500/50 p-4 rounded-lg mt-4 max-w-sm">
                 <p className="text-red-200 text-sm font-medium">{error}</p>
                 <p className="text-red-300/60 text-xs mt-2">If you have already allowed permissions, try closing other apps that use the camera and try again.</p>
             </div>
         )}
      </div>
    );
  }

  // Check if we have a critical setup error that needs user intervention
  const isSetupError = lastThought.includes("Setup Error");

  return (
    <div className="relative h-[calc(100vh-80px)] w-full bg-black overflow-hidden flex flex-col">
      {error && (
         <div className="absolute top-0 left-0 right-0 z-50 bg-red-600 p-4 text-white text-center">
             {error}
         </div>
      )}

      {/* Camera Feed */}
      <video 
        ref={videoRef} 
        autoPlay 
        playsInline 
        muted 
        className="absolute inset-0 w-full h-full object-cover opacity-80"
      />
      <canvas ref={canvasRef} className="hidden" />

      {/* Overlay UI */}
      <div className="relative z-10 flex flex-col justify-between h-full p-6">
        
        {/* Top Status */}
        <div className="flex justify-between items-start">
          <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-green-400 flex items-center gap-2 border border-green-500/30">
            <div className={`w-2 h-2 rounded-full ${isAnalyzing ? 'bg-green-400 animate-pulse' : 'bg-green-700'}`}></div>
            <span className="text-xs font-mono uppercase tracking-widest">{isAnalyzing ? 'ANALYZING' : 'MONITORING'}</span>
          </div>
          <div className="bg-black/40 backdrop-blur-md px-3 py-1 rounded-full text-slate-300 text-xs font-mono">
            {new Date().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
          </div>
        </div>

        {/* AI Thought Bubble / Transcription */}
        <div className="mt-auto mb-16 md:mb-8">
          <div className={`backdrop-blur-lg border rounded-2xl p-6 shadow-2xl transition-all duration-500 ease-in-out ${isSetupError ? 'bg-red-900/80 border-red-500' : 'bg-slate-900/80 border-slate-700'}`}>
            <div className="flex items-start gap-4">
              <div className={`min-w-[40px] h-[40px] rounded-full flex items-center justify-center shadow-lg ${isSetupError ? 'bg-red-600 shadow-red-500/20' : 'bg-teal-600 shadow-teal-500/20'}`}>
                {isSetupError ? (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-white"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" x2="12" y1="19" y2="23"/><line x1="8" x2="16" y1="23" y2="23"/></svg>
                )}
              </div>
              <div className="flex-1">
                 <p className="text-slate-400 text-xs font-bold uppercase mb-1 tracking-wider">Memory Companion</p>
                 <p className="text-white text-lg md:text-xl font-medium leading-relaxed font-sans">{lastThought}</p>
                 
                 {isSetupError && onLogout && (
                     <button 
                        onClick={onLogout}
                        className="mt-3 bg-white text-red-700 px-4 py-2 rounded-lg text-sm font-bold shadow-md hover:bg-slate-100"
                     >
                        Update API Key
                     </button>
                 )}
              </div>
            </div>
          </div>
          
          <div className="mt-4 flex justify-center">
            <button 
              onClick={performAnalysis}
              disabled={isAnalyzing || isSetupError}
              className="bg-teal-600 hover:bg-teal-700 text-white px-8 py-3 rounded-full font-semibold shadow-lg active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isAnalyzing ? (
                <>
                  <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Thinking...
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  Identify Now
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};