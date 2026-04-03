import { create } from 'zustand';

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}

interface UserState {
  hasCompletedOnboarding: boolean;
  examType: 'CUET UG' | 'CUET PG' | null;
  examDate: string | null;
  dailyStudyHours: string | null;
  targetUniversity: string | null;
  domainSubjects: string[];
  syllabusData: Array<{ subject: string; topics: Array<{ topic: string; subtopics: string[] }> }>;
  selfAssessment: Record<string, number>;
  diagnosticScore: number | null;
  projectedScore: number;
  targetScore: number;
  whatsappOptIn: boolean;
  motivation: string | null;
  completedTopics: string[];
  
  // --- AI AGENT MEMORY SYSTEM (Simulating Backend DB) ---
  chatHistory: ChatMessage[];
  longTermMemory: string; // The summarized memory file
  eventLogs: string[]; // Telemetry data (e.g., "Failed Math Quiz", "Viewed Kinematics")
  
  setExamType: (type: 'CUET UG' | 'CUET PG') => void;
  setExamDate: (date: string) => void;
  setDailyStudyHours: (hours: string) => void;
  setTargetUniversity: (uni: string) => void;
  setDomainSubjects: (subjects: string[]) => void;
  setSyllabusData: (data: Array<{ subject: string; topics: Array<{ topic: string; subtopics: string[] }> }>) => void;
  setSelfAssessment: (subject: string, rating: number) => void;
  setDiagnosticScore: (score: number) => void;
  updateProjectedScore: (score: number) => void;
  setTargetScore: (score: number) => void;
  setWhatsappOptIn: (optIn: boolean) => void;
  setMotivation: (motivation: string) => void;
  completeOnboarding: () => void;
  markTopicComplete: (topic: string) => void;

  // --- AI AGENT ACTIONS ---
  addChatMessage: (msg: Omit<ChatMessage, 'timestamp'>) => void;
  clearChatHistory: () => void;
  updateLongTermMemory: (summary: string) => void;
  logEvent: (event: string) => void;
}

export const useStore = create<UserState>((set) => ({
  hasCompletedOnboarding: false,
  examType: null,
  examDate: null,
  dailyStudyHours: null,
  targetUniversity: null,
  domainSubjects: [],
  syllabusData: [],
  selfAssessment: {},
  diagnosticScore: null,
  projectedScore: 0,
  targetScore: 800,
  whatsappOptIn: false,
  motivation: null,
  completedTopics: [],
  
  // Initial AI Memory State
  chatHistory: [],
  longTermMemory: '',
  eventLogs: [],
  
  setExamType: (type) => set({ examType: type }),
  setExamDate: (date) => set({ examDate: date }),
  setDailyStudyHours: (hours) => set({ dailyStudyHours: hours }),
  setTargetUniversity: (uni) => set({ targetUniversity: uni }),
  setDomainSubjects: (subjects) => set({ domainSubjects: subjects }),
  setSyllabusData: (data) => set({ syllabusData: data }),
  setSelfAssessment: (subject, rating) => set((state) => ({ selfAssessment: { ...state.selfAssessment, [subject]: rating } })),
  setDiagnosticScore: (score) => set({ diagnosticScore: score }),
  updateProjectedScore: (score) => set({ projectedScore: score }),
  setTargetScore: (score) => set({ targetScore: score }),
  setWhatsappOptIn: (optIn) => set({ whatsappOptIn: optIn }),
  setMotivation: (motivation) => set({ motivation }),
  completeOnboarding: () => set({ hasCompletedOnboarding: true }),
  markTopicComplete: (topic) =>
    set((state) => ({
      completedTopics: [...new Set([...state.completedTopics, topic])],
    })),

  // AI Agent Actions
  addChatMessage: (msg) => set((state) => ({ 
    chatHistory: [...state.chatHistory, { ...msg, timestamp: Date.now() }] 
  })),
  clearChatHistory: () => set({ chatHistory: [] }),
  updateLongTermMemory: (summary) => set({ longTermMemory: summary }),
  logEvent: (event) => set((state) => ({ 
    eventLogs: [event, ...state.eventLogs].slice(0, 20) // Keep last 20 events
  })),
}));
