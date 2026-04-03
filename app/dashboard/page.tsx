"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/store/useStore';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Clowbot } from '@/components/Clowbot';
import { 
  BookOpen, Target, BarChart2, XCircle, Library, 
  Settings, MessageCircle, Play, Clock, AlertTriangle, 
  CheckCircle2, ChevronRight, PenTool
} from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const { 
    hasCompletedOnboarding, 
    domainSubjects, 
    projectedScore, 
    targetScore, 
    examType, 
    examDate,
    whatsappOptIn
  } = useStore();

  useEffect(() => {
    if (!hasCompletedOnboarding) {
      router.push('/onboarding');
    }
  }, [hasCompletedOnboarding, router]);

  if (!hasCompletedOnboarding) return null;

  const daysRemaining = examDate ? Math.max(0, Math.floor((new Date(examDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))) : 42;
  const gap = targetScore - projectedScore;
  const isDanger = gap > 100;

  return (
    <div className="flex h-screen bg-[#F9F9F8] font-sans overflow-hidden selection:bg-indigo-100">
      {/* Left Sidebar */}
      <aside className="w-64 bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 hidden md:flex">
        <div>
          <div className="h-16 flex items-center px-6 border-b border-slate-100">
            <div className="w-3 h-3 rounded-full bg-indigo-600 mr-3" />
            <span className="font-bold text-lg tracking-tight text-slate-900">Clowbot</span>
          </div>
          <nav className="p-4 space-y-1">
            <SidebarItem icon={<BookOpen className="w-4 h-4" />} label="Study Plan" active />
            <SidebarItem icon={<PenTool className="w-4 h-4" />} label="Take Quiz" />
            <SidebarItem icon={<Target className="w-4 h-4" />} label="Master Mock" />
            <SidebarItem icon={<XCircle className="w-4 h-4" />} label="Mistakes" />
            <SidebarItem icon={<BarChart2 className="w-4 h-4" />} label="Analytics" />
            <SidebarItem icon={<Library className="w-4 h-4" />} label="Full Syllabus" />
          </nav>
        </div>
        <div className="p-4 border-t border-slate-100 space-y-1">
          <SidebarItem icon={<Settings className="w-4 h-4" />} label="Settings" />
          <div className="flex items-center justify-between px-3 py-2 text-sm font-medium text-slate-600 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer">
            <div className="flex items-center gap-3">
              <MessageCircle className="w-4 h-4" />
              <span>WhatsApp</span>
            </div>
            <div className={`w-8 h-4 rounded-full relative transition-colors ${whatsappOptIn ? 'bg-green-500' : 'bg-slate-200'}`}>
              <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${whatsappOptIn ? 'translate-x-4' : ''}`} />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-screen overflow-hidden relative">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 md:px-10 shrink-0">
          <div className="md:hidden font-bold text-lg tracking-tight text-slate-900">Clowbot</div>
          <div className="hidden md:block text-sm font-medium text-slate-500">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <div className="flex items-center gap-6">
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Exam Countdown</span>
              <span className="text-sm font-bold text-slate-900">{daysRemaining} Days Left</span>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Predicted Score</span>
              <span className={`text-sm font-bold ${isDanger ? 'text-rose-600' : 'text-emerald-600'}`}>
                {projectedScore} / {targetScore}
              </span>
            </div>
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="flex-1 overflow-y-auto p-6 md:p-10 space-y-8 pb-32">
          
          {/* Section 1: Mission Control */}
          <section>
            <Card className={`border-0 shadow-sm overflow-hidden relative ${isDanger ? 'bg-rose-50/50' : 'bg-white'}`}>
              {isDanger && <div className="absolute top-0 left-0 w-1 h-full bg-rose-500" />}
              {!isDanger && <div className="absolute top-0 left-0 w-1 h-full bg-emerald-500" />}
              <CardContent className="p-8">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
                  <div>
                    <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-white border border-slate-200 text-xs font-bold text-slate-700 mb-4 shadow-sm">
                      {examType || 'CUET UG'}
                    </div>
                    <h2 className="text-4xl md:text-5xl font-black tracking-tight text-slate-900 mb-2">
                      {daysRemaining} <span className="text-2xl md:text-3xl text-slate-400 font-medium tracking-normal">Days Left</span>
                    </h2>
                  </div>
                  <div className="text-left md:text-right">
                    <div className="text-sm font-medium text-slate-500 mb-1">Target Safe Score: {targetScore}</div>
                    <div className={`text-4xl md:text-5xl font-black tracking-tight ${isDanger ? 'text-rose-600' : 'text-emerald-600'}`}>
                      {projectedScore}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-sm font-bold mb-2">
                    <span className="text-slate-700">Gap to Safe Score: +{gap} marks</span>
                    <span className="text-slate-400">{Math.round((projectedScore / targetScore) * 100)}%</span>
                  </div>
                  <div className="h-4 w-full bg-slate-100 rounded-full overflow-hidden border border-slate-200/50">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${isDanger ? 'bg-rose-500' : 'bg-emerald-500'}`}
                      style={{ width: `${(projectedScore / targetScore) * 100}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Section 2: Today's Plan */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Today&apos;s Focus</h3>
            <Card className="border-slate-200 shadow-sm">
              <CardContent className="p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-8">
                <div className="w-full md:w-auto flex-1 space-y-4">
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-indigo-600" />
                      <span className="font-bold text-slate-900">{domainSubjects[0] || 'Algebra'}</span>
                    </div>
                    <span className="text-sm font-medium text-slate-500">40 min</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-slate-300" />
                      <span className="font-bold text-slate-900">{domainSubjects[1] || 'English Comprehension'}</span>
                    </div>
                    <span className="text-sm font-medium text-slate-500">25 min</span>
                  </div>
                  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-slate-300" />
                      <span className="font-bold text-slate-900">Practice Quiz</span>
                    </div>
                    <span className="text-sm font-medium text-slate-500">15 questions</span>
                  </div>
                </div>
                <div className="w-full md:w-auto shrink-0">
                  <Button 
                    size="lg" 
                    className="w-full md:w-auto h-16 px-10 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white shadow-lg shadow-indigo-600/20 text-lg font-bold transition-transform hover:scale-105"
                    onClick={() => router.push('/study')}
                  >
                    <Play className="w-5 h-5 mr-2 fill-current" /> Start Study
                  </Button>
                </div>
              </CardContent>
            </Card>
          </section>

          {/* Section 3: Performance Snapshot */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Performance Snapshot</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <SnapshotCard label="Time Studied Today" value="0h 0m" />
              <SnapshotCard label="Questions Attempted" value="0" />
              <SnapshotCard label="Accuracy" value="--" />
              <SnapshotCard label="Weakest Subject" value={domainSubjects[0] || 'Maths'} isWeak />
              <SnapshotCard label="Strongest Subject" value={domainSubjects[domainSubjects.length - 1] || 'English'} isStrong />
            </div>
          </section>

          {/* Section 4: Subject Overview */}
          <section>
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-400 mb-4">Subject Overview</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {domainSubjects.map((subject, idx) => {
                const isWeak = idx === 0;
                const accuracy = isWeak ? '52%' : '68%';
                const status = isWeak ? 'Weak' : 'Improving';
                const progress = isWeak ? 12 : 20;

                return (
                  <Card key={subject} className="border-slate-200 shadow-sm hover:border-indigo-300 transition-colors cursor-pointer group" onClick={() => router.push('/study')}>
                    <CardContent className="p-5">
                      <div className="flex justify-between items-start mb-4">
                        <h4 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">{subject}</h4>
                        <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-md ${isWeak ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                          {status}
                        </span>
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span className="text-slate-500">Accuracy</span>
                          <span className="font-bold text-slate-900">{accuracy}</span>
                        </div>
                        <div>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500">Progress</span>
                            <span className="font-bold text-slate-700">{progress}%</span>
                          </div>
                          <Progress value={progress} className="h-1.5" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          </section>

        </main>
      </div>

      <Clowbot />
    </div>
  );
}

function SidebarItem({ icon, label, active = false }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'}`}>
      {icon}
      <span>{label}</span>
    </div>
  );
}

function SnapshotCard({ label, value, isWeak, isStrong }: { label: string, value: string, isWeak?: boolean, isStrong?: boolean }) {
  let valueColor = "text-slate-900";
  if (isWeak) valueColor = "text-rose-600";
  if (isStrong) valueColor = "text-emerald-600";

  return (
    <div className="p-4 bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col justify-between h-24">
      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 leading-tight">{label}</span>
      <span className={`text-lg font-black tracking-tight truncate ${valueColor}`}>{value}</span>
    </div>
  );
}
