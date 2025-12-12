export interface FamilyMember {
  id: string;
  name: string;
  relation: string;
  photoBase64: string | null; // Base64 string of the reference photo
  notes: string;
}

export interface Routine {
  id: string;
  time: string; // HH:mm format
  activity: string;
  description: string;
}

export interface Memory {
  id: string;
  title: string;
  description: string;
  photoBase64: string;
  date?: string;
}

export interface UserProfile {
  username: string;
  isLoggedIn: boolean;
}

export interface AnalysisResult {
  text: string;
  timestamp: number;
  detectedPeople: string[];
  safetyAlert?: string;
}