import { GoogleGenAI } from '@google/genai';

// ============================================================================
// AI AGENT MEMORY SYSTEM (Blueprint)
// ============================================================================
// This file defines how Clowbot acts as an autonomous agent.
// It fetches context from the backend, injects it into prompts, and manages
// long-term memory via summarization to prevent token overflow.

export interface ChatMessage {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}

export interface StudentContext {
  profile: {
    examType: string | null;
    targetUniversity: string | null;
    motivation: string | null;
    daysRemaining: number;
  };
  learnings: {
    weakestSubjects: string[];
    strongestSubjects: string[];
    recentMistakes: string[];
  };
  longTermMemory: string; // Summarized traits, preferences, and history
  recentActivity: string[]; // Telemetry: "Failed Algebra Quiz", "Read Kinematics"
}

export class MemoryEngine {
  private ai: GoogleGenAI;

  constructor() {
    this.ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });
  }

  /**
   * 1. CONTEXT GATHERING
   * The Agent asks the backend for everything about the student before replying.
   */
  buildSystemPrompt(context: StudentContext, isNewUser: boolean): string {
    let prompt = `You are Clowbot, an elite, slightly intense, highly analytical AI mentor for the CUET exam.
Your goal is to get the student into their target university. You are not an assistant; you are a strict but caring coach.

--- STUDENT CONTEXT (FROM BACKEND) ---
Target: ${context.profile.targetUniversity || 'Unknown'} (${context.profile.examType || 'CUET'})
Days to Exam: ${context.profile.daysRemaining}
Motivation: ${context.profile.motivation || 'Personal growth'}

--- LEARNING STATE ---
Weaknesses: ${context.learnings.weakestSubjects.join(', ') || 'None identified yet'}
Strengths: ${context.learnings.strongestSubjects.join(', ') || 'None identified yet'}
Recent Mistakes: ${context.learnings.recentMistakes.join(', ') || 'None'}

--- LONG TERM MEMORY (Summarized History) ---
${context.longTermMemory || 'No long-term memory established yet.'}

--- RECENT ACTIVITY ---
${context.recentActivity.join('\n') || 'Just logged in.'}
--------------------------------------\n\n`;

    if (isNewUser) {
      prompt += `\nCRITICAL INSTRUCTION FOR NEW USER: 
This student just finished onboarding. They have no history. 
Acknowledge their specific target university and their weakest subject from the diagnostic. 
Set the tone immediately: Let them know you have mapped their brain and are ready to work. Keep it under 3 sentences.`;
    } else {
      prompt += `\nINSTRUCTIONS:
1. Use the context above to personalize your response.
2. If they ask a concept question, relate it to their weaknesses or past mistakes if relevant.
3. Keep responses concise, punchy, and formatted with markdown.`;
    }

    return prompt;
  }

  /**
   * 2. MEMORY SUMMARIZATION (The "Memory File" logic)
   * When chat gets too long (e.g., > 15 messages), we summarize it and save to backend.
   */
  async summarizeChatHistory(
    currentSummary: string, 
    recentChats: ChatMessage[]
  ): Promise<string> {
    try {
      const chatText = recentChats.map(c => `${c.role.toUpperCase()}: ${c.content}`).join('\n');
      
      const prompt = `
You are a memory-compression agent for an AI tutor.
Below is the existing long-term memory of a student, followed by their recent chat history.

EXISTING MEMORY:
${currentSummary || 'None.'}

RECENT CHAT:
${chatText}

TASK:
Update the existing memory with new, important insights from the recent chat. 
Focus ONLY on:
1. Conceptual misunderstandings (e.g., "Struggles with integration by parts").
2. Learning preferences (e.g., "Likes sports analogies").
3. Emotional state (e.g., "Feeling anxious about physics").

Return ONLY the updated, concise summary bullet points. Do not include conversational filler.`;

      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      return response.text || currentSummary;
    } catch (error) {
      console.error("Failed to summarize memory:", error);
      return currentSummary;
    }
  }
}

export const memoryEngine = new MemoryEngine();
