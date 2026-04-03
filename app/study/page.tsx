"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clowbot } from '@/components/Clowbot';
import { ArrowLeft, BrainCircuit, CheckCircle2, ChevronRight, Lightbulb, PlayCircle, RefreshCcw, XCircle, BookOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from '@google/genai';

// Mock Concept Data
const MOCK_CONCEPT = {
  subject: 'Physics',
  topic: 'Kinematics',
  subtopic: 'Projectile Motion',
  content: "Projectile motion is a form of motion experienced by an object or particle that is projected near the Earth's surface and moves along a curved path under the action of gravity only. The only force of significance that acts on the object is gravity, which acts downward, thus imparting to the object a downward acceleration.",
  question: {
    text: "If a ball is thrown horizontally from a cliff at 20 m/s, and another is dropped vertically from the same height at the same time, which hits the ground first? (Ignore air resistance)",
    options: [
      "The horizontally thrown ball",
      "The vertically dropped ball",
      "They hit the ground at the same time",
      "Depends on their masses"
    ],
    correctAnswer: "They hit the ground at the same time"
  }
};

export default function StudyPage() {
  const router = useRouter();
  const { domainSubjects } = useStore();
  
  const [step, setStep] = useState<'learn' | 'test' | 'review'>('learn');
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [alternativeExplanation, setAlternativeExplanation] = useState<string>('');
  const [isStreamingExplanation, setIsStreamingExplanation] = useState(false);
  const explanationRef = useRef<HTMLDivElement>(null);

  const handleAnswer = async (option: string) => {
    setSelectedAnswer(option);
    const correct = option === MOCK_CONCEPT.question.correctAnswer;
    setIsCorrect(correct);
    setStep('review');

    if (!correct) {
      await generateAlternativeExplanation(option);
    }
  };

  const generateAlternativeExplanation = async (wrongAnswer: string) => {
    setIsStreamingExplanation(true);
    setAlternativeExplanation('');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const prompt = `A student is studying ${MOCK_CONCEPT.topic} - ${MOCK_CONCEPT.subtopic}. 
      They were asked: "${MOCK_CONCEPT.question.text}"
      They incorrectly answered: "${wrongAnswer}".
      The correct answer is: "${MOCK_CONCEPT.question.correctAnswer}".
      
      Provide a very brief, simple, and intuitive explanation of WHY they are wrong and what the correct concept is. Use an analogy if possible. Keep it under 3 sentences.`;

      const responseStream = await ai.models.generateContentStream({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });

      for await (const chunk of responseStream) {
        setAlternativeExplanation(prev => prev + chunk.text);
        if (explanationRef.current) {
          explanationRef.current.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } catch (error) {
      console.error("Error streaming explanation:", error);
      setAlternativeExplanation("Both balls experience the same downward acceleration due to gravity (9.8 m/s²). The horizontal velocity of the thrown ball doesn't affect its vertical fall time.");
    } finally {
      setIsStreamingExplanation(false);
    }
  };

  const nextConcept = () => {
    // In a real app, this would load the next concept from the DB
    setStep('learn');
    setSelectedAnswer(null);
    setIsCorrect(null);
    setAlternativeExplanation('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => router.push('/dashboard')} className="text-slate-500 hover:text-slate-900">
            <ArrowLeft className="h-4 w-4 mr-2" /> Dashboard
          </Button>
          <div className="flex items-center gap-2 text-sm font-medium text-slate-800">
            <span className="text-indigo-600 bg-indigo-50 px-2 py-1 rounded-md">{MOCK_CONCEPT.subject}</span>
            <ChevronRight className="h-4 w-4 text-slate-400" />
            <span>{MOCK_CONCEPT.topic}</span>
          </div>
          <div className="w-24">
            <Progress value={33} className="h-2" />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-3xl w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col justify-center">
        <AnimatePresence mode="wait">
          
          {/* LEARN STEP */}
          {step === 'learn' && (
            <motion.div
              key="learn"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-3 mb-8">
                <div className="h-12 w-12 rounded-xl bg-indigo-100 flex items-center justify-center">
                  <BookOpen className="h-6 w-6 text-indigo-600" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{MOCK_CONCEPT.subtopic}</h1>
                  <p className="text-slate-500 text-sm">Read the concept carefully before proceeding.</p>
                </div>
              </div>

              <Card className="border-slate-200 shadow-sm overflow-hidden">
                <div className="bg-slate-900 p-4 flex items-center justify-center aspect-video relative group cursor-pointer">
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/40 transition-colors" />
                  <PlayCircle className="h-16 w-16 text-white opacity-80 group-hover:opacity-100 group-hover:scale-110 transition-all z-10" />
                  <span className="absolute bottom-4 left-4 text-white text-sm font-medium z-10 flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4" /> Clowbot Visualizer
                  </span>
                </div>
                <CardContent className="p-6 sm:p-8">
                  <p className="text-lg leading-relaxed text-slate-700 font-medium">
                    {MOCK_CONCEPT.content}
                  </p>
                </CardContent>
              </Card>

              <div className="flex justify-end">
                <Button size="lg" className="px-8 shadow-md" onClick={() => setStep('test')}>
                  I Understand <ChevronRight className="ml-2 h-5 w-5" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* TEST & REVIEW STEP */}
          {(step === 'test' || step === 'review') && (
            <motion.div
              key="test"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="mb-8">
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 mb-2 block">Application Check</span>
                <h2 className="text-2xl font-bold text-slate-900 leading-snug">{MOCK_CONCEPT.question.text}</h2>
              </div>

              <div className="space-y-3">
                {MOCK_CONCEPT.question.options.map((option, idx) => {
                  const isSelected = selectedAnswer === option;
                  const isCorrectOption = option === MOCK_CONCEPT.question.correctAnswer;
                  
                  let buttonClass = "w-full p-5 rounded-xl border-2 text-left transition-all text-base font-medium flex items-center justify-between ";
                  
                  if (step === 'test') {
                    buttonClass += "border-slate-200 hover:border-indigo-600 hover:bg-indigo-50 text-slate-700 bg-white";
                  } else {
                    if (isCorrectOption) {
                      buttonClass += "border-emerald-500 bg-emerald-50 text-emerald-800";
                    } else if (isSelected && !isCorrectOption) {
                      buttonClass += "border-rose-500 bg-rose-50 text-rose-800";
                    } else {
                      buttonClass += "border-slate-200 bg-slate-50 text-slate-400 opacity-50";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={step === 'review'}
                      onClick={() => handleAnswer(option)}
                      className={buttonClass}
                    >
                      <span>{option}</span>
                      {step === 'review' && isCorrectOption && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                      {step === 'review' && isSelected && !isCorrectOption && <XCircle className="h-5 w-5 text-rose-600" />}
                    </button>
                  );
                })}
              </div>

              {/* Adaptive Explanation */}
              {step === 'review' && !isCorrect && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  className="mt-8 p-6 rounded-2xl bg-amber-50 border border-amber-200"
                  ref={explanationRef}
                >
                  <div className="flex items-start gap-3">
                    <div className="bg-amber-100 p-2 rounded-full mt-1">
                      <Lightbulb className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <h4 className="font-bold text-amber-900 mb-2">Clowbot&apos;s Adaptive Explanation</h4>
                      <p className="text-amber-800 leading-relaxed">
                        {alternativeExplanation}
                        {isStreamingExplanation && <span className="inline-block w-2 h-4 ml-1 bg-amber-600 animate-pulse" />}
                      </p>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 'review' && isCorrect && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="mt-8 p-6 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-4"
                >
                  <div className="bg-emerald-100 p-3 rounded-full">
                    <CheckCircle2 className="h-8 w-8 text-emerald-600" />
                  </div>
                  <div>
                    <h4 className="font-bold text-emerald-900 text-lg">Perfect!</h4>
                    <p className="text-emerald-700">You&apos;ve mastered this micro-concept. +5 Marks projected.</p>
                  </div>
                </motion.div>
              )}

              {step === 'review' && (
                <div className="flex justify-end pt-6">
                  <Button size="lg" onClick={nextConcept} className="shadow-md">
                    Next Concept <ChevronRight className="ml-2 h-5 w-5" />
                  </Button>
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      <Clowbot />
    </div>
  );
}


