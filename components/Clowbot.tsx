"use client";

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, Send, Loader2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { memoryEngine, StudentContext } from '@/lib/memory-engine';
import { GoogleGenAI } from '@google/genai';

type ClowbotState = 'dormant' | 'watching' | 'interrupting' | 'teaching';

export function Clowbot() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [botState, setBotState] = useState<ClowbotState>('watching');
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const store = useStore();
  const { 
    projectedScore, targetScore, domainSubjects, 
    chatHistory, addChatMessage, eventLogs, longTermMemory,
    examType, targetUniversity, motivation, examDate
  } = store;

  const gap = targetScore - (projectedScore || 580);
  const daysLeft = 42; // Mock calculation
  const firstSubject = domainSubjects[0] || 'Algebra';

  const handleSetBotState = (newState: ClowbotState) => {
    setBotState(newState);
    if (newState === 'interrupting') {
      setIsExpanded(true);
    }
  };

  // Auto-expand after a short delay
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsExpanded(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Auto-scroll chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory]);

  const getOrbColor = () => {
    switch (botState) {
      case 'dormant': return 'bg-[#3A3836]';
      case 'watching': return 'bg-[#D97736] shadow-[0_0_12px_rgba(217,119,54,0.4)]';
      case 'interrupting': return 'bg-[#E85D22] shadow-[0_0_20px_rgba(232,93,34,0.6)]';
      case 'teaching': return 'bg-[#4A8B5C] shadow-[0_0_12px_rgba(74,139,92,0.4)]';
      default: return 'bg-[#3A3836]';
    }
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!inputMessage.trim()) return;

    const userMsg = inputMessage;
    setInputMessage('');
    addChatMessage({ role: 'user', content: userMsg });
    setIsTyping(true);
    setBotState('teaching');

    try {
      // 1. Gather Context (Simulating Backend Fetch)
      const context: StudentContext = {
        profile: {
          examType,
          targetUniversity,
          motivation,
          daysRemaining: daysLeft
        },
        learnings: {
          weakestSubjects: domainSubjects.slice(0, 1),
          strongestSubjects: [],
          recentMistakes: []
        },
        longTermMemory,
        recentActivity: eventLogs
      };

      // 2. Build Prompt
      const isNewUser = chatHistory.length === 0;
      const systemPrompt = memoryEngine.buildSystemPrompt(context, isNewUser);

      // 3. Call AI
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });
      
      // Format history for Gemini
      const formattedHistory = chatHistory.map(msg => ({
        role: msg.role === 'model' ? 'model' : 'user',
        parts: [{ text: msg.content }]
      }));

      const chat = ai.chats.create({
        model: 'gemini-2.5-flash',
        config: { systemInstruction: systemPrompt },
        history: formattedHistory as any
      });

      const response = await chat.sendMessage({ message: userMsg });
      
      addChatMessage({ role: 'model', content: response.text || 'I encountered an error.' });

      // 4. Memory Summarization Check (Every 10 messages)
      if (chatHistory.length > 0 && chatHistory.length % 10 === 0) {
        const newSummary = await memoryEngine.summarizeChatHistory(longTermMemory, chatHistory.slice(-10));
        store.updateLongTermMemory(newSummary);
      }

    } catch (error) {
      console.error("AI Error:", error);
      addChatMessage({ role: 'model', content: "I'm having trouble connecting to my neural net. Give me a second." });
    } finally {
      setIsTyping(false);
      setBotState('watching');
    }
  };

  return (
    <>
      <div 
        className={`fixed top-0 right-0 h-full transition-all duration-500 ease-[cubic-bezier(0.23,1,0.32,1)] z-50 flex ${isExpanded ? 'w-80 sm:w-96' : 'w-10'} bg-[#141210] border-l border-white/5 text-[#EAE8E5] shadow-2xl`}
      >
        {/* Collapsed Strip */}
        <div 
          className="w-10 h-full flex flex-col items-center py-8 border-r border-white/5 cursor-pointer hover:bg-white/5 transition-colors shrink-0"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className={`w-2.5 h-2.5 rounded-full transition-all duration-1000 ${getOrbColor()}`} />
          
          <div className="mt-auto flex flex-col items-center gap-6 opacity-30 hover:opacity-100 transition-opacity">
            <span className="text-[10px] font-mono font-bold tracking-[0.2em] text-[#EAE8E5]" style={{ writingMode: 'vertical-rl' }}>
              CLOWBOT
            </span>
          </div>
        </div>

        {/* Expanded Panel */}
        <AnimatePresence>
          {isExpanded && (
            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ duration: 0.4, ease: [0.23, 1, 0.32, 1] }}
              className="flex-1 h-full flex flex-col overflow-hidden"
            >
              <div className="p-6 border-b border-white/5 flex justify-between items-center shrink-0">
                <div className="flex items-center gap-3">
                  <div className={`w-2 h-2 rounded-full ${getOrbColor()}`} />
                  <span className="text-[10px] font-mono font-bold tracking-widest uppercase text-white/50">
                    {botState === 'interrupting' ? 'Intervention' : botState === 'teaching' ? 'Teaching' : 'Live Feed'}
                  </span>
                </div>
                <button onClick={() => setIsExpanded(false)} className="text-white/30 hover:text-white/80 transition-colors">
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar flex flex-col">
                
                {/* Chat History */}
                {chatHistory.length > 0 ? (
                  <div className="flex-1 space-y-4 mb-4">
                    {chatHistory.map((msg, idx) => (
                      <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-3 rounded-lg text-[14px] font-serif leading-relaxed ${
                          msg.role === 'user' 
                            ? 'bg-white/10 text-white rounded-br-none' 
                            : 'bg-[#1C1917] border border-[#D97736]/20 text-[#EAE8E5] rounded-bl-none'
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {isTyping && (
                      <div className="flex justify-start">
                        <div className="bg-[#1C1917] border border-[#D97736]/20 p-3 rounded-lg rounded-bl-none">
                          <Loader2 className="w-4 h-4 text-[#D97736] animate-spin" />
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                ) : (
                  <>
                    {/* Initial Message Card (Only show if no chat history) */}
                    {botState === 'watching' && (
                      <div className="bg-[#1C1917] border border-[#D97736]/20 rounded-md p-5 shadow-lg">
                        <div className="flex items-center gap-2 mb-4">
                          <span className="text-[9px] font-mono text-[#D97736]/80 tracking-widest uppercase">New Session</span>
                        </div>
                        <p className="text-[15px] text-[#EAE8E5] leading-relaxed mb-6 font-serif">
                          Exam in <span className="text-[#D97736]">{daysLeft} days</span>. Let&apos;s start with <span className="text-[#D97736]">{firstSubject}</span>. Your accuracy there is <span className="text-[#D97736]">52%</span>.
                        </p>
                        <div className="flex gap-3">
                          <button 
                            className="px-4 py-2 bg-[#D97736]/10 hover:bg-[#D97736]/20 text-[#D97736] text-[11px] font-mono rounded border border-[#D97736]/30 transition-colors"
                            onClick={() => {
                              setInputMessage(`Let's start studying ${firstSubject}.`);
                              handleSendMessage();
                            }}
                          >
                            Start {firstSubject}
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Data Feed (Only show if no chat history to save space, or keep at bottom) */}
                {chatHistory.length === 0 && (
                  <div className="space-y-3 pt-2 mt-auto">
                    <div className="text-[9px] font-mono text-white/30 tracking-widest uppercase mb-5">Clowbot&apos;s Live Knowledge Feed</div>
                    
                    <div className="grid grid-cols-2 gap-3">
                      <div className="p-4 bg-[#181615] rounded border border-white/5">
                        <div className="text-[9px] font-mono text-white/40 uppercase tracking-widest mb-2">Accuracy</div>
                        <div className="text-xl font-serif text-[#D97736] mb-1">--%</div>
                      </div>
                      <div className="p-4 bg-[#181615] rounded border border-white/5">
                        <div className="text-[9px] font-mono text-white/40 uppercase tracking-widest mb-2">Proj. Score</div>
                        <div className="text-xl font-serif text-[#D97736] mb-1">{projectedScore || 580}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              <div className="p-4 border-t border-white/5 bg-[#141210]">
                <form onSubmit={handleSendMessage} className="relative">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    placeholder="Ask Clowbot anything..."
                    className="w-full bg-[#1C1917] border border-white/10 rounded-lg pl-4 pr-10 py-3 text-sm text-white focus:outline-none focus:border-[#D97736]/50 transition-colors"
                    disabled={isTyping}
                  />
                  <button 
                    type="submit"
                    disabled={!inputMessage.trim() || isTyping}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 text-white/40 hover:text-[#D97736] disabled:opacity-50 transition-colors"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>

            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <style dangerouslySetInnerHTML={{__html: `
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}} />
    </>
  );
}
