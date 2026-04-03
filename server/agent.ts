import { GoogleGenAI, Content, Part } from "@google/genai";
import { allTools, toolHandlers } from "./tools";
import { sessionMemory, longTermMemory } from "./memory";

const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || process.env.GEMINI_API_KEY });

export class AgentRuntime {
  private modelName = "gemini-3.1-pro-preview";

  async handleChatRequest(sessionId: string, userId: string, message: string, onChunk: (chunk: string) => void) {
    try {
      const userProfile = await longTermMemory.getUserProfile(userId);
      const history = sessionMemory.getHistory(sessionId);

      const systemInstruction = this.buildSystemInstruction(userProfile);

      // Convert history to Content[]
      const contents: Content[] = history.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      // Add current message
      contents.push({
        role: 'user',
        parts: [{ text: message }]
      });

      sessionMemory.addMessage(sessionId, { role: 'user', content: message, timestamp: Date.now() });

      let responseStream = await ai.models.generateContentStream({
        model: this.modelName,
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: allTools }],
          temperature: 0.7,
        }
      });

      let fullResponse = "";
      let functionCallsToProcess = [];

      for await (const chunk of responseStream) {
        if (chunk.functionCalls && chunk.functionCalls.length > 0) {
          functionCallsToProcess.push(...chunk.functionCalls);
        }
        if (chunk.text) {
          fullResponse += chunk.text;
          onChunk(chunk.text);
        }
      }

      // Handle function calls if any
      if (functionCallsToProcess.length > 0) {
        const toolResponses: Part[] = [];
        
        for (const call of functionCallsToProcess) {
          if (!call.name) continue;
          const handler = toolHandlers[call.name];
          if (handler) {
            const result = await handler(call.args);
            toolResponses.push({
              functionResponse: {
                name: call.name,
                response: result
              }
            });
          }
        }

        // Append model's function call request to history
        contents.push({
          role: 'model',
          parts: functionCallsToProcess.map(call => ({ functionCall: call }))
        });

        // Append tool responses
        contents.push({
          role: 'user',
          parts: toolResponses
        });

        // Continue generation
        const followUpStream = await ai.models.generateContentStream({
          model: this.modelName,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: allTools }],
            temperature: 0.7,
          }
        });

        for await (const chunk of followUpStream) {
          if (chunk.text) {
            fullResponse += chunk.text;
            onChunk(chunk.text);
          }
        }
      }

      sessionMemory.addMessage(sessionId, { role: 'model', content: fullResponse, timestamp: Date.now() });

    } catch (error) {
      console.error("AgentRuntime Error:", error);
      onChunk("\n[Error: Failed to process request.]");
    }
  }

  private buildSystemInstruction(profile: any): string {
    let instruction = `You are an expert, strict, and intelligent AI tutor. Your goal is to guide the student to the correct answer without just giving it away. Use the Socratic method. `;
    
    if (profile) {
      instruction += `\nStudent Context:\n`;
      if (profile.studyGoals?.length) instruction += `- Goals: ${profile.studyGoals.join(', ')}\n`;
      if (profile.weakTopics?.length) instruction += `- Weak Topics: ${profile.weakTopics.join(', ')}\n`;
    }
    
    instruction += `\nYou have access to tools to generate MCQs, evaluate answers, and fetch syllabus topics. Use them proactively when appropriate.`;
    return instruction;
  }
}

export const agentRuntime = new AgentRuntime();
