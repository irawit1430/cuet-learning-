"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'motion/react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { useStore } from '@/store/useStore';
import { GoogleGenAI, Type } from '@google/genai';
import { CheckCircle2, ChevronRight, Loader2, Target, BrainCircuit, Calendar, Clock, Upload, FileText, Smartphone, GraduationCap, Heart, Shield, TrendingUp } from 'lucide-react';

const DOMAIN_SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'Biology', 'History', 'Political Science', 'Economics', 'Accountancy', 'Business Studies', 'English', 'General Test'];

interface Question {
  id: string;
  text: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export default function OnboardingPage() {
  const router = useRouter();
  const store = useStore();
  
  const [step, setStep] = useState(1);
  const totalSteps = 8;
  
  // Step 1: Welcome Setup
  const [examType, setExamType] = useState<'CUET UG' | 'CUET PG' | null>(null);
  const [examDate, setExamDate] = useState<string>('');
  const [studyHours, setStudyHours] = useState<string>('');

  // Step 2: Syllabus Input
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [showPasteArea, setShowPasteArea] = useState(false);
  const [pastedText, setPastedText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Step 3: Self Assessment
  const [selfAssessment, setSelfAssessment] = useState<Record<string, number>>({});

  // Step 4: Diagnostic
  const [isGenerating, setIsGenerating] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [diagnosticComplete, setDiagnosticComplete] = useState(false);
  const [diagnosticScore, setDiagnosticScore] = useState(0);

  // Step 5: AI Analysis
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Step 7: WhatsApp
  const [whatsappOptIn, setWhatsappOptIn] = useState<boolean | null>(null);

  // Step 8: Motivation
  const [motivation, setMotivation] = useState<string>('');

  const handleSubjectToggle = (subject: string) => {
    setSelectedSubjects(prev => 
      prev.includes(subject) ? prev.filter(s => s !== subject) : [...prev, subject]
    );
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await extractFromPdf(file);
    }
  };

  const handlePasteExtract = async () => {
    if (!pastedText.trim()) return;
    setIsExtracting(true);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });
      const prompt = `Extract the main subjects, topics, and subtopics from this CUET syllabus text. Return a JSON array of objects, where each object has a 'subject' name, and a 'topics' array. Each topic should have a 'topic' name and a 'subtopics' array of strings. Match standard subjects like Mathematics, Physics, Chemistry, Biology, History, Political Science, Economics, Accountancy, Business Studies, English, General Test if possible.\n\nText:\n${pastedText}`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                subject: { type: Type.STRING },
                topics: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      topic: { type: Type.STRING },
                      subtopics: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING }
                      }
                    },
                    required: ["topic", "subtopics"]
                  }
                }
              },
              required: ["subject", "topics"]
            }
          }
        }
      });

      const extracted = JSON.parse(response.text || '[]');
      if (Array.isArray(extracted) && extracted.length > 0) {
        const subjects = extracted.map((item: any) => item.subject);
        setSelectedSubjects(prev => [...new Set([...prev, ...subjects])]);
        store.setSyllabusData(extracted);
      }
    } catch (error) {
      console.error("Failed to extract from text:", error);
    } finally {
      setIsExtracting(false);
      setShowPasteArea(false);
      setPastedText('');
    }
  };

  const extractFromPdf = async (file: File) => {
    setIsExtracting(true);
    setShowPasteArea(false);
    
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const base64Data = (reader.result as string).split(',')[1];
          
          const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY || '' });
          const prompt = `Extract the main subjects, topics, and subtopics from this CUET syllabus document. Return a JSON array of objects, where each object has a 'subject' name, and a 'topics' array. Each topic should have a 'topic' name and a 'subtopics' array of strings. Ensure they match standard subjects like Mathematics, Physics, Chemistry, Biology, History, Political Science, Economics, Accountancy, Business Studies, English, General Test if possible.`;
          
          const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
              parts: [
                {
                  inlineData: {
                    data: base64Data,
                    mimeType: 'application/pdf'
                  }
                },
                { text: prompt }
              ]
            },
            config: {
              responseMimeType: 'application/json',
              responseSchema: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    subject: { type: Type.STRING },
                    topics: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          topic: { type: Type.STRING },
                          subtopics: {
                            type: Type.ARRAY,
                            items: { type: Type.STRING }
                          }
                        },
                        required: ["topic", "subtopics"]
                      }
                    }
                  },
                  required: ["subject", "topics"]
                }
              }
            }
          });

          const extracted = JSON.parse(response.text || '[]');
          if (Array.isArray(extracted) && extracted.length > 0) {
            const subjects = extracted.map((item: any) => item.subject);
            setSelectedSubjects(prev => [...new Set([...prev, ...subjects])]);
            store.setSyllabusData(extracted);
          }
        } catch (innerError) {
          console.error("Error processing PDF with Gemini:", innerError);
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Failed to read PDF file:", error);
      setIsExtracting(false);
    }
  };

  const handleRating = (subject: string, rating: number) => {
    setSelfAssessment(prev => ({ ...prev, [subject]: rating }));
  };

  const generateDiagnosticTest = async () => {
    setIsGenerating(true);
    setStep(4);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.NEXT_PUBLIC_GEMINI_API_KEY });
      const prompt = `Generate a short diagnostic test for CUET preparation. The domain subjects are ${selectedSubjects.join(', ')}. Create one question for each subject (max 3 questions total). Make them challenging but fair.`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                text: { type: Type.STRING, description: "The question text" },
                options: { type: Type.ARRAY, items: { type: Type.STRING }, description: "4 multiple choice options" },
                correctAnswer: { type: Type.STRING, description: "The exact text of the correct option" },
                explanation: { type: Type.STRING, description: "Brief explanation of the answer" }
              },
              required: ["id", "text", "options", "correctAnswer", "explanation"]
            }
          }
        }
      });

      const generatedQuestions = JSON.parse(response.text || '[]');
      setQuestions(generatedQuestions);
    } catch (error) {
      console.error("Failed to generate test:", error);
      // Fallback questions if API fails
      setQuestions([
        { id: '1', text: 'What is the derivative of x^2?', options: ['x', '2x', 'x^2', '2'], correctAnswer: '2x', explanation: 'Power rule.' },
        { id: '2', text: 'Which of the following is a noble gas?', options: ['Oxygen', 'Nitrogen', 'Helium', 'Hydrogen'], correctAnswer: 'Helium', explanation: 'Helium is in Group 18.' },
      ]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAnswer = (option: string) => {
    const currentQ = questions[currentQuestionIndex];
    setAnswers(prev => ({ ...prev, [currentQ.id]: option }));
    
    if (currentQuestionIndex < questions.length - 1) {
      setTimeout(() => setCurrentQuestionIndex(prev => prev + 1), 300);
    } else {
      finishDiagnostic();
    }
  };

  const finishDiagnostic = () => {
    let correct = 0;
    questions.forEach(q => {
      if (answers[q.id] === q.correctAnswer) correct++;
    });
    
    const score = Math.round((correct / questions.length) * 100);
    setDiagnosticScore(score);
    setDiagnosticComplete(true);
  };

  const startAnalysis = () => {
    setStep(5);
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);
      setStep(6);
    }, 3000);
  };

  const completeSetup = () => {
    store.setExamType(examType!);
    store.setExamDate(examDate || '2026-05-15');
    store.setDailyStudyHours(studyHours);
    store.setDomainSubjects(selectedSubjects);
    Object.entries(selfAssessment).forEach(([sub, rating]) => store.setSelfAssessment(sub, rating));
    store.setDiagnosticScore(diagnosticScore);
    store.updateProjectedScore(Math.round(diagnosticScore * 8)); // Mock projection out of 800
    store.setTargetScore(800); // Mock target
    store.setWhatsappOptIn(whatsappOptIn || false);
    store.setMotivation(motivation);
    store.completeOnboarding();
    router.push('/dashboard');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="mb-8">
          <Progress value={(step / totalSteps) * 100} className="h-2 mb-4" />
          <div className="text-center">
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-2">
              {step === 1 && "Before we start, I need to understand you."}
              {step === 2 && "Let's set your syllabus."}
              {step === 3 && "How prepared are you?"}
              {step === 4 && "Let me verify your actual level."}
              {step === 5 && "Analyzing your preparation..."}
              {step === 6 && "Your Personalized CUET Plan is Ready"}
              {step === 7 && "Stay on track with WhatsApp"}
              {step === 8 && "One last thing..."}
            </h1>
          </div>
        </div>

        <AnimatePresence mode="wait">
          {/* Step 1: Welcome Setup */}
          {step === 1 && (
            <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card>
                <CardContent className="space-y-8 pt-6">
                  <div className="space-y-3">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><GraduationCap className="w-4 h-4"/> Which CUET exam?</label>
                    <div className="grid grid-cols-2 gap-3">
                      {['CUET UG', 'CUET PG'].map(type => (
                        <button
                          key={type}
                          onClick={() => setExamType(type as any)}
                          className={`p-4 rounded-xl border text-center font-medium transition-all ${examType === type ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'}`}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Calendar className="w-4 h-4"/> When is your exam?</label>
                    <div className="flex gap-3">
                      <input 
                        type="date" 
                        className="flex-1 rounded-xl border border-slate-200 px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                      />
                      <Button variant="outline" className="h-[50px]" onClick={() => setExamDate('2026-05-15')}>Not sure</Button>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <label className="text-sm font-medium text-slate-700 flex items-center gap-2"><Clock className="w-4 h-4"/> How many hours can you study daily?</label>
                    <div className="grid grid-cols-3 gap-3">
                      {['1–2', '2–4', '4+'].map(hours => (
                        <button
                          key={hours}
                          onClick={() => setStudyHours(hours)}
                          className={`p-3 rounded-xl border text-center font-medium transition-all ${studyHours === hours ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'}`}
                        >
                          {hours} hrs
                        </button>
                      ))}
                    </div>
                    <p className="text-xs text-slate-500 mt-2">AI calculates realistic daily targets based on this.</p>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" disabled={!examType || !studyHours} onClick={() => setStep(2)}>
                    Continue <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

          {/* Step 2: Syllabus Input */}
          {step === 2 && (
            <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-2 gap-4 mb-6">
                    <input 
                      type="file" 
                      accept=".pdf" 
                      className="hidden" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                    />
                    <Button 
                      variant="outline" 
                      className="h-24 flex flex-col gap-2 border-dashed border-2"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isExtracting}
                    >
                      <Upload className="w-6 h-6 text-slate-400" />
                      <span className="text-slate-600">Upload PDF</span>
                    </Button>
                    <Button 
                      variant="outline" 
                      className="h-24 flex flex-col gap-2 border-dashed border-2"
                      onClick={() => setShowPasteArea(!showPasteArea)}
                      disabled={isExtracting}
                    >
                      <FileText className="w-6 h-6 text-slate-400" />
                      <span className="text-slate-600">Paste Text</span>
                    </Button>
                  </div>

                  {isExtracting && (
                    <div className="flex flex-col items-center justify-center py-4">
                      <Loader2 className="h-8 w-8 text-indigo-600 animate-spin mb-2" />
                      <p className="text-sm text-slate-500">Extracting syllabus topics...</p>
                    </div>
                  )}

                  {showPasteArea && !isExtracting && (
                    <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="mb-6 space-y-3">
                      <textarea 
                        className="w-full h-32 p-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-sm"
                        placeholder="Paste your syllabus text here..."
                        value={pastedText}
                        onChange={(e) => setPastedText(e.target.value)}
                      />
                      <Button onClick={handlePasteExtract} className="w-full" disabled={!pastedText.trim()}>
                        Extract Subjects
                      </Button>
                    </motion.div>
                  )}
                  
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center"><span className="w-full border-t border-slate-200" /></div>
                    <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-500">Or select subjects</span></div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {DOMAIN_SUBJECTS.map(subject => {
                      const isSelected = selectedSubjects.includes(subject);
                      return (
                        <button
                          key={subject}
                          onClick={() => handleSubjectToggle(subject)}
                          className={`px-4 py-2 rounded-full text-sm font-medium transition-all border ${isSelected ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                        >
                          {subject}
                        </button>
                      );
                    })}
                  </div>
                  
                  {selectedSubjects.length > 0 && (
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <p className="text-sm font-medium text-slate-700 mb-2">Detected Subjects:</p>
                      <ul className="list-disc list-inside text-sm text-slate-600">
                        {selectedSubjects.map(s => <li key={s}>{s}</li>)}
                      </ul>
                    </div>
                  )}
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" disabled={selectedSubjects.length === 0} onClick={() => setStep(3)}>
                    Confirm Syllabus <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

          {/* Step 3: Self Assessment */}
          {step === 3 && (
            <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card>
                <CardContent className="space-y-8 pt-6">
                  {selectedSubjects.map(subject => (
                    <div key={subject} className="space-y-3">
                      <label className="text-sm font-medium text-slate-700">How prepared are you in <span className="text-indigo-600 font-bold">{subject}</span>?</label>
                      <div className="flex justify-between gap-2">
                        {[1, 2, 3, 4, 5].map(rating => (
                          <button
                            key={rating}
                            onClick={() => handleRating(subject, rating)}
                            className={`flex-1 py-3 rounded-xl border text-center font-medium transition-all ${selfAssessment[subject] === rating ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'}`}
                          >
                            {rating}
                          </button>
                        ))}
                      </div>
                      <div className="flex justify-between text-xs text-slate-400 px-1">
                        <span>Very weak</span>
                        <span>Very strong</span>
                      </div>
                    </div>
                  ))}
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" disabled={Object.keys(selfAssessment).length !== selectedSubjects.length} onClick={generateDiagnosticTest}>
                    Start Diagnostic <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

          {/* Step 4: Diagnostic Confirmation */}
          {step === 4 && (
            <motion.div key="step4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              {isGenerating ? (
                <Card className="py-16 flex flex-col items-center justify-center text-center">
                  <Loader2 className="h-12 w-12 text-indigo-600 animate-spin mb-6" />
                  <CardTitle className="mb-2">Preparing Diagnostic Test</CardTitle>
                  <CardDescription>Clowbot is analyzing your subjects...</CardDescription>
                </Card>
              ) : !diagnosticComplete ? (
                <Card>
                  <CardHeader>
                    <div className="flex justify-between items-center mb-4">
                      <span className="text-sm font-medium text-slate-500">Question {currentQuestionIndex + 1} of {questions.length}</span>
                      <span className="text-sm font-medium text-indigo-600 flex items-center"><Target className="w-4 h-4 mr-1"/> Diagnostic Mode</span>
                    </div>
                    <Progress value={((currentQuestionIndex) / questions.length) * 100} className="mb-6" />
                    <CardTitle className="text-xl leading-relaxed">{questions[currentQuestionIndex]?.text}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {questions[currentQuestionIndex]?.options.map((option, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleAnswer(option)}
                        className="w-full p-4 rounded-xl border border-slate-200 text-left hover:border-indigo-600 hover:bg-indigo-50 transition-all text-slate-700 font-medium"
                      >
                        {option}
                      </button>
                    ))}
                  </CardContent>
                </Card>
              ) : (
                <Card className="py-12 flex flex-col items-center justify-center text-center">
                  <CheckCircle2 className="h-16 w-16 text-emerald-500 mb-6" />
                  <CardTitle className="mb-4 text-2xl">Diagnostic Complete</CardTitle>
                  <div className="space-y-4 w-full max-w-sm">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex justify-between items-center">
                      <span className="text-slate-600 font-medium">Overall Accuracy</span>
                      <span className="text-xl font-bold text-slate-900">{diagnosticScore}%</span>
                    </div>
                    {selectedSubjects[0] && (
                      <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100 text-left">
                        <p className="text-sm text-indigo-800">
                          You rated {selectedSubjects[0]} <span className="font-bold">{selfAssessment[selectedSubjects[0]]}/5</span>. 
                          Actual level: <span className="font-bold">{(diagnosticScore / 20).toFixed(1)}/5</span>
                        </p>
                      </div>
                    )}
                  </div>
                  <Button className="mt-8 w-full max-w-sm" size="lg" onClick={startAnalysis}>
                    Analyze My Preparation <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </Card>
              )}
            </motion.div>
          )}

          {/* Step 5: AI Analysis Loading */}
          {step === 5 && (
            <motion.div key="step5" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}>
              <Card className="py-20 flex flex-col items-center justify-center text-center border-indigo-100 bg-gradient-to-b from-white to-indigo-50/50">
                <div className="relative w-24 h-24 mb-8">
                  <div className="absolute inset-0 border-4 border-indigo-200 rounded-full"></div>
                  <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
                  <BrainCircuit className="absolute inset-0 m-auto h-8 w-8 text-indigo-600" />
                </div>
                <CardTitle className="text-2xl mb-2">Analyzing your preparation...</CardTitle>
                <CardDescription className="text-base max-w-xs">
                  Calculating days remaining, required daily hours, and initial predicted score.
                </CardDescription>
              </Card>
            </motion.div>
          )}

          {/* Step 6: Plan Reveal */}
          {step === 6 && (
            <motion.div key="step6" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
              <Card className="overflow-hidden border-indigo-100 shadow-lg">
                <div className="bg-indigo-600 p-6 text-white text-center">
                  <h2 className="text-2xl font-bold mb-1">Your Personalized CUET Plan is Ready</h2>
                  <p className="text-indigo-200">Based on your diagnostic and goals</p>
                </div>
                <CardContent className="p-6 space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-sm text-slate-500 mb-1">Daily Study Needed</div>
                      <div className="text-xl font-bold text-slate-900">{studyHours} hours</div>
                    </div>
                    <div className="p-4 bg-slate-50 rounded-xl border border-slate-100">
                      <div className="text-sm text-slate-500 mb-1">Weakest Subject</div>
                      <div className="text-xl font-bold text-slate-900">{selectedSubjects[0] || 'Mathematics'}</div>
                    </div>
                  </div>

                  <div className="p-5 bg-indigo-50 rounded-xl border border-indigo-100">
                    <div className="flex justify-between items-end mb-4">
                      <div>
                        <div className="text-sm font-medium text-indigo-600 mb-1">Predicted CUET Score</div>
                        <div className="text-3xl font-black text-indigo-900">{Math.round(diagnosticScore * 8)} <span className="text-lg text-indigo-400 font-medium">/ 800</span></div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium text-slate-500 mb-1">Target Safe Score</div>
                        <div className="text-xl font-bold text-slate-700">650</div>
                      </div>
                    </div>
                    <div className="w-full bg-indigo-200 rounded-full h-2 mb-2">
                      <div className="bg-indigo-600 h-2 rounded-full" style={{ width: `${diagnosticScore}%` }}></div>
                    </div>
                    <p className="text-sm font-medium text-indigo-700">Gap: +{650 - Math.round(diagnosticScore * 8)} marks</p>
                  </div>
                </CardContent>
                <CardFooter className="bg-slate-50 p-6">
                  <Button className="w-full" size="lg" onClick={() => setStep(7)}>
                    Continue <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

          {/* Step 7: WhatsApp Opt-in */}
          {step === 7 && (
            <motion.div key="step7" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card>
                <CardContent className="pt-8 pb-8 flex flex-col items-center text-center space-y-6">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center">
                    <Smartphone className="w-10 h-10 text-green-600" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Would you like your AI mentor to remind you on WhatsApp?</h2>
                    <p className="text-slate-500 max-w-sm mx-auto">Only important alerts. No spam. Max 1 message/day.</p>
                  </div>
                  <div className="w-full max-w-sm space-y-3 pt-4">
                    <Button 
                      className="w-full h-14 text-lg bg-[#25D366] hover:bg-[#128C7E] text-white"
                      onClick={() => { setWhatsappOptIn(true); setStep(8); }}
                    >
                      Yes, send reminders
                    </Button>
                    <Button 
                      variant="ghost" 
                      className="w-full text-slate-500"
                      onClick={() => { setWhatsappOptIn(false); setStep(8); }}
                    >
                      Skip for now
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          )}

          {/* Step 8: Advanced Add-on (Motivation) */}
          {step === 8 && (
            <motion.div key="step8" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <Card>
                <CardContent className="space-y-6 pt-8">
                  <div className="text-center mb-6">
                    <Heart className="w-12 h-12 text-rose-500 mx-auto mb-4" />
                    <h2 className="text-2xl font-bold text-slate-900 mb-2">Why are you preparing?</h2>
                    <p className="text-slate-500">This helps Clowbot understand your drive.</p>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { id: 'top_college', label: 'Top college', icon: GraduationCap },
                      { id: 'backup', label: 'Backup plan', icon: Shield },
                      { id: 'family', label: 'Family pressure', icon: Target },
                      { id: 'personal', label: 'Personal goal', icon: TrendingUp }
                    ].map(option => (
                      <button
                        key={option.id}
                        onClick={() => setMotivation(option.id)}
                        className={`p-4 rounded-xl border flex flex-col items-center gap-3 transition-all ${motivation === option.id ? 'border-indigo-600 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-600' : 'border-slate-200 hover:border-slate-300 bg-white text-slate-700'}`}
                      >
                        <option.icon className={`w-6 h-6 ${motivation === option.id ? 'text-indigo-600' : 'text-slate-400'}`} />
                        <span className="font-medium">{option.label}</span>
                      </button>
                    ))}
                  </div>
                </CardContent>
                <CardFooter>
                  <Button className="w-full" size="lg" disabled={!motivation} onClick={completeSetup}>
                    Enter Dashboard <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                </CardFooter>
              </Card>
            </motion.div>
          )}

        </AnimatePresence>
      </div>
    </div>
  );
}
