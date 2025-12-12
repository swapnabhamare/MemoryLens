import { FamilyMember, Routine, UserProfile, Memory } from '../types';

const KEYS = {
  CURRENT_USER: 'memorylens_current_user',
  API_KEY: 'memorylens_custom_api_key', // New key for storage
  // Helper to generate user-specific keys. 
  // This ensures data is isolated per user and persists ("loads again") when they log back in.
  getFamilyKey: (username: string) => `memorylens_data_${username}_family`,
  getRoutinesKey: (username: string) => `memorylens_data_${username}_routines`,
  getMemoriesKey: (username: string) => `memorylens_data_${username}_memories`,
};

export const StorageService = {
  // --- Session Management ---

  getUser: (): UserProfile | null => {
    const data = localStorage.getItem(KEYS.CURRENT_USER);
    return data ? JSON.parse(data) : null;
  },

  saveUser: (user: UserProfile) => {
    localStorage.setItem(KEYS.CURRENT_USER, JSON.stringify(user));
  },

  clearUser: () => {
    // Only clear the current session, do not delete the user's data
    localStorage.removeItem(KEYS.CURRENT_USER);
  },

  getCurrentUsername: (): string | null => {
    const user = StorageService.getUser();
    return user ? user.username : null;
  },

  // --- API Key Management ---
  
  getApiKey: (): string | null => {
    return localStorage.getItem(KEYS.API_KEY);
  },

  saveApiKey: (key: string) => {
    localStorage.setItem(KEYS.API_KEY, key);
  },

  // --- Family Data (Scoped to Current User) ---

  getFamily: (): FamilyMember[] => {
    const username = StorageService.getCurrentUsername();
    if (!username) return [];
    
    const data = localStorage.getItem(KEYS.getFamilyKey(username));
    return data ? JSON.parse(data) : [];
  },

  saveFamilyMember: (member: FamilyMember) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getFamily();
    const updated = [...current, member];
    localStorage.setItem(KEYS.getFamilyKey(username), JSON.stringify(updated));
  },

  removeFamilyMember: (id: string) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getFamily();
    const updated = current.filter(m => m.id !== id);
    localStorage.setItem(KEYS.getFamilyKey(username), JSON.stringify(updated));
  },

  // --- Routine Data (Scoped to Current User) ---

  getRoutines: (): Routine[] => {
    const username = StorageService.getCurrentUsername();
    if (!username) return [];

    const data = localStorage.getItem(KEYS.getRoutinesKey(username));
    return data ? JSON.parse(data) : [];
  },

  saveRoutine: (routine: Routine) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getRoutines();
    const updated = [...current, routine];
    localStorage.setItem(KEYS.getRoutinesKey(username), JSON.stringify(updated));
  },

  removeRoutine: (id: string) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getRoutines();
    const updated = current.filter(r => r.id !== id);
    localStorage.setItem(KEYS.getRoutinesKey(username), JSON.stringify(updated));
  },

  // --- Memory Palace Data (Scoped to Current User) ---

  getMemories: (): Memory[] => {
    const username = StorageService.getCurrentUsername();
    if (!username) return [];

    const data = localStorage.getItem(KEYS.getMemoriesKey(username));
    return data ? JSON.parse(data) : [];
  },

  saveMemory: (memory: Memory) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getMemories();
    const updated = [...current, memory];
    localStorage.setItem(KEYS.getMemoriesKey(username), JSON.stringify(updated));
  },

  removeMemory: (id: string) => {
    const username = StorageService.getCurrentUsername();
    if (!username) return;

    const current = StorageService.getMemories();
    const updated = current.filter(m => m.id !== id);
    localStorage.setItem(KEYS.getMemoriesKey(username), JSON.stringify(updated));
  }
};