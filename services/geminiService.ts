import { GoogleGenAI } from "@google/genai";
import { FamilyMember, Routine, Memory } from '../types';
import { StorageService } from './storageService';

export const analyzeScene = async (
  currentFrameBase64: string,
  familyMembers: FamilyMember[],
  routines: Routine[],
  memories: Memory[] = []
): Promise<string> => {
  try {
    // 1. Key Resolution Strategy
    // Order: Stored Key (User override) -> Environment Var
    let apiKey = StorageService.getApiKey();
    
    if (!apiKey || apiKey.trim() === '') {
        apiKey = process.env.API_KEY;
    }

    if (!apiKey || apiKey.trim() === '') {
      console.error("Gemini Service: API Key is missing.");
      return "Setup Error: API Key is missing. Please enter it on Login screen.";
    }

    // 2. Initialize Client
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';

    const parts: any[] = [];
    
    // Track image indices to strictly separate Reference Data from Live Input in the prompt
    let imageIndex = 1;
    let referenceContext = "--- REFERENCE DATABASE (USE FOR MATCHING ONLY) ---\n";

    // Add Family Reference Images
    familyMembers.forEach((member) => {
      if (member.photoBase64) {
        referenceContext += `IMAGE ${imageIndex}: Reference Person - ${member.name} (${member.relation}). Note: "${member.notes || ''}"\n`;
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: member.photoBase64
          }
        });
        imageIndex++;
      }
    });

    // Add Memory Reference Images
    memories.forEach((memory) => {
      if (memory.photoBase64) {
        referenceContext += `IMAGE ${imageIndex}: Reference Place - ${memory.title}. Note: "${memory.description}"\n`;
        parts.push({
          inlineData: {
            mimeType: 'image/jpeg',
            data: memory.photoBase64
          }
        });
        imageIndex++;
      }
    });

    const totalReferences = imageIndex - 1;
    const currentViewIndex = imageIndex; // The next image added will be the current view

    // 3. Robust Time Handling
    const now = new Date();
    const localTime = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
    let timeZone = 'UTC';
    try {
      timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch (e) {
      console.warn("Could not determine timezone", e);
    }
    
    // Format routines for easier AI consumption
    const routineList = routines.length > 0 
      ? routines.map(r => `Time: ${r.time}, Activity: ${r.activity}`).join('; ')
      : "No routines scheduled.";

    // Building a strictly structured prompt
    let promptText = `
      ${referenceContext}

      --- LIVE INPUT ---
      IMAGE ${currentViewIndex} (The LAST Image): CURRENT CAMERA VIEW (The scene currently in front of the user).

      --- INSTRUCTIONS ---
      Role: You are "MemoryLens", a gentle AI companion for someone with dementia.
      Context: Current Time: ${localTime} (${timeZone}). Routines: [${routineList}].

      TASK:
      1. FOCUS ONLY on IMAGE ${currentViewIndex} (The Current Camera View).
      2. IGNORE the content of Images 1 to ${totalReferences} except for matching purposes. Do NOT describe them.

      DECISION LOGIC (Execute in order):
      
      1. **SAFETY WARNING**: 
         - Look at IMAGE ${currentViewIndex}. If immediate danger (fire, fall, weapon) is visible, say: "Warning: [Danger detected]."
      
      2. **IDENTIFICATION (Highest Priority)**:
         - Does a person in IMAGE ${currentViewIndex} match a person in Images 1-${totalReferences}?
         - IF MATCH: Say: "That is your [Relation], [Name]. [Memory Note]"
         - Does the place in IMAGE ${currentViewIndex} match a place in Images 1-${totalReferences}?
         - IF MATCH: Say: "You are at [Title]. [Description]"
      
      3. **ROUTINE REMINDER**: 
         - If NO identification match, check if Current Time is within 30 mins of a Routine.
         - IF MATCH: Say: "It is [Time]. It is time to [Activity]."
      
      4. **GENERAL DESCRIPTION**:
         - If none of the above, describe IMAGE ${currentViewIndex} simply and warmly.
         - Keep it under 35 words.

      Output ONLY the spoken sentence.
    `;

    // Add prompt text
    parts.push({ text: promptText });

    // Add Current Frame (Must be the last image to match the prompt index)
    parts.push({
      inlineData: {
        mimeType: 'image/jpeg',
        data: currentFrameBase64
      }
    });

    const response = await ai.models.generateContent({
      model: model,
      contents: { parts: parts },
      config: {
        temperature: 0.4,
        thinkingConfig: { thinkingBudget: 0 } 
      }
    });

    return response.text || "I am looking around.";

  } catch (error: any) {
    console.error("Gemini Vision Error:", error);
    
    // Detailed error reporting
    const errorMessage = error.message || error.toString();
    
    if (errorMessage.includes("API key")) {
        const cleanMsg = errorMessage.replace(/https?:\/\/[^\s]+/, '[URL]');
        return `Setup Error: Invalid API Key. (${cleanMsg})`;
    }
    if (errorMessage.includes("Failed to fetch") || errorMessage.includes("NetworkError")) {
        return "Network Error: Check internet connection.";
    }
    if (errorMessage.includes("403")) {
        return "Access Denied: API Key restriction.";
    }
    
    return `System Error: ${errorMessage.substring(0, 40)}...`;
  }
};