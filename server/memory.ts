import fs from 'fs/promises';
import path from 'path';

// Short-term Memory: A session-based message history
export interface Message {
  role: 'user' | 'model' | 'system';
  content: string;
  timestamp: number;
}

export class SessionMemory {
  private sessions: Map<string, Message[]> = new Map();

  getHistory(sessionId: string): Message[] {
    return this.sessions.get(sessionId) || [];
  }

  addMessage(sessionId: string, message: Message): void {
    const history = this.getHistory(sessionId);
    history.push(message);
    this.sessions.set(sessionId, history);
  }

  clearSession(sessionId: string): void {
    this.sessions.delete(sessionId);
  }
}

// Long-term Memory: A structured storage approach (JSON DB)
export interface UserProfile {
  userId: string;
  studyGoals: string[];
  weakTopics: string[];
  pastPerformance: Record<string, any>;
}

export class LongTermMemory {
  private dbPath: string;

  constructor(dbPath: string = path.join(process.cwd(), 'data', 'users.json')) {
    this.dbPath = dbPath;
    this.initDb();
  }

  private async initDb() {
    try {
      await fs.mkdir(path.dirname(this.dbPath), { recursive: true });
      try {
        await fs.access(this.dbPath);
      } catch {
        await fs.writeFile(this.dbPath, JSON.stringify({}), 'utf-8');
      }
    } catch (error) {
      console.error('Failed to initialize LongTermMemory DB:', error);
    }
  }

  async getUserProfile(userId: string): Promise<UserProfile | null> {
    try {
      const data = await fs.readFile(this.dbPath, 'utf-8');
      const db = JSON.parse(data);
      return db[userId] || null;
    } catch (error) {
      console.error(`Error reading user profile for ${userId}:`, error);
      return null;
    }
  }

  async saveUserProfile(userId: string, profile: Partial<UserProfile>): Promise<void> {
    try {
      const data = await fs.readFile(this.dbPath, 'utf-8');
      const db = JSON.parse(data);
      
      db[userId] = {
        ...(db[userId] || { userId, studyGoals: [], weakTopics: [], pastPerformance: {} }),
        ...profile
      };

      await fs.writeFile(this.dbPath, JSON.stringify(db, null, 2), 'utf-8');
    } catch (error) {
      console.error(`Error saving user profile for ${userId}:`, error);
    }
  }
}

export const sessionMemory = new SessionMemory();
export const longTermMemory = new LongTermMemory();
