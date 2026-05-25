import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Home,
  Calculator,
  BookOpen,
  Trophy,
  ChevronRight,
  ChevronLeft,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Award,
  Sparkles,
  Timer,
  ChevronDown,
  ChevronUp,
  BookmarkCheck,
  RefreshCw,
  Zap,
  RotateCcw,
  BookOpenCheck,
  Check,
  Star,
  Layers,
  FileText,
  Bookmark,
  Share2,
  ThumbsUp,
  Brain,
  ListFilter,
  Cloud,
  Database,
  CloudLightning,
  ChevronLast,
  Copy,
  Info
} from 'lucide-react';

import {
  QudratConcepts,
  QudratFlashcards,
  QudratPracticeQuestions,
  FinalExamQuestions,
  Question,
  Flashcard,
  ConceptUnit
} from './data/qudratData';

import {
  supabase,
  isSupabaseConfigured,
  syncSolvedPracticesToCloud,
  fetchSolvedPracticesFromCloud,
  syncSavedFlashcardsToCloud,
  fetchSavedFlashcardsFromCloud,
  saveExamAttemptToCloud,
  fetchExamAttemptsFromCloud,
  getOrInitSyncUserId,
  SUPABASE_SETUP_SQL
} from './lib/supabaseClient';


export default function App() {
  // Navigation states
  // Views: "dashboard" | "quantitative" | "verbal" | "comprehensive_instructions" | "comprehensive_active" | "comprehensive_results"
  const [currentView, setCurrentView] = useState<'dashboard' | 'quantitative' | 'verbal' | 'comprehensive_instructions' | 'comprehensive_active' | 'comprehensive_results'>('dashboard');
  
  // Workspace active sub-tab for subject view
  // "concepts" | "flashcards" | "practice"
  const [activeSubTab, setActiveSubTab] = useState<'concepts' | 'flashcards' | 'practice'>('concepts');

  // Persistence/progress states
  const [solvedPractices, setSolvedPractices] = useState<Record<number, { chosenKey: string; isCorrect: boolean }>>(() => {
    const cached = localStorage.getItem('qudrat_solved_practices');
    return cached ? JSON.parse(cached) : {};
  });

  const [savedFlashcardIds, setSavedFlashcardIds] = useState<number[]>(() => {
    const cached = localStorage.getItem('qudrat_saved_flashcards');
    return cached ? JSON.parse(cached) : [];
  });

  // App statistics compiled
  const totalQuestionsPoolCount = QudratPracticeQuestions.length + FinalExamQuestions.length - 10; // offset double counted practice ones
  // Calculate stats based on practice runs
  const totalSolvedCount = Object.keys(solvedPractices).length;
  const correctSolvedCount = (Object.values(solvedPractices) as { chosenKey: string; isCorrect: boolean }[]).filter(item => item.isCorrect).length;
  const correctRatePercentage = totalSolvedCount > 0 ? Math.round((correctSolvedCount / totalSolvedCount) * 100) : 0;

  // Flashcards state
  const [flashcardIndexQuant, setFlashcardIndexQuant] = useState(0);
  const [flashcardIndexVerbal, setFlashcardIndexVerbal] = useState(0);
  const [isFlashcardFlipped, setIsFlashcardFlipped] = useState(false);

  // Practice state per subject
  const [practiceIndexQuant, setPracticeIndexQuant] = useState(0);
  const [practiceIndexVerbal, setPracticeIndexVerbal] = useState(0);
  const [practiceUserChoices, setPracticeUserChoices] = useState<Record<number, string>>({});

  // Comprehensive Exam setup
  const [examQuestionCount, setExamQuestionCount] = useState<30 | 60>(60);
  const [examDurationMinutes, setExamDurationMinutes] = useState<60 | 120>(120);
  const [examQuestions, setExamQuestions] = useState<Question[]>([]);
  const [currentExamIndex, setCurrentExamIndex] = useState(0);
  const [examUserAnswers, setExamUserAnswers] = useState<Record<number, string>>({}); // question index -> chosen key
  const [examTimeRemaining, setExamTimeRemaining] = useState(0); // in seconds
  const [examTimerOn, setExamTimerOn] = useState(false);

  // Final reported exam score
  const [examReport, setExamReport] = useState<{
    scorePercent: number;
    correctCount: number;
    totalCount: number;
    timeSpentSeconds: number;
    answersLog: { question: Question; chosenKey: string; isCorrect: boolean }[];
  } | null>(null);

  // Accordion toggle status for Concept Summaries
  const [expandedConceptId, setExpandedConceptId] = useState<number | null>(1);

  // Timer reference for cleanup
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Supabase states
  const [supabaseLoading, setSupabaseLoading] = useState(false);
  const [isSyncingNow, setIsSyncingNow] = useState(false);
  const [syncStatusMessage, setSyncStatusMessage] = useState<'success' | 'error' | 'syncing' | null>(null);
  const [showSupabaseConfigModal, setShowSupabaseConfigModal] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);
  const isLoadedFromCloud = useRef(!isSupabaseConfigured());

  // Set page document title dynamically to ensure correct naming
  useEffect(() => {
    document.title = "منصة اختبار القدرات";
  }, []);

  // First, fetch and load from Cloud if configured
  useEffect(() => {
    if (isSupabaseConfigured()) {
      const loadInitialCloudData = async () => {
        setSupabaseLoading(true);
        try {
          const [cloudSolved, cloudFlashcards] = await Promise.all([
            fetchSolvedPracticesFromCloud(),
            fetchSavedFlashcardsFromCloud()
          ]);
          if (cloudSolved) {
            setSolvedPractices(prev => ({ ...cloudSolved, ...prev }));
          }
          if (cloudFlashcards) {
            setSavedFlashcardIds(prev => Array.from(new Set([...prev, ...cloudFlashcards])));
          }
          setSyncStatusMessage('success');
          setTimeout(() => setSyncStatusMessage(null), 3000);
        } catch (e) {
          console.error("Supabase load error:", e);
          setSyncStatusMessage('error');
        } finally {
          isLoadedFromCloud.current = true;
          setSupabaseLoading(false);
        }
      };
      loadInitialCloudData();
    }
  }, []);

  // Automatic writing to Cloud on local changes (only after first fetch has settled)
  useEffect(() => {
    if (isSupabaseConfigured() && isLoadedFromCloud.current) {
      const syncObj = async () => {
        setIsSyncingNow(true);
        const success = await syncSolvedPracticesToCloud(solvedPractices);
        setIsSyncingNow(false);
        if (success) {
          setSyncStatusMessage('success');
          setTimeout(() => setSyncStatusMessage(null), 2500);
        } else {
          setSyncStatusMessage('error');
        }
      };
      // Simple debounce to prevent excessive write queries
      const delayDebounceFn = setTimeout(() => {
        syncObj();
      }, 1000);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [solvedPractices]);

  useEffect(() => {
    if (isSupabaseConfigured() && isLoadedFromCloud.current) {
      const syncFlash = async () => {
        setIsSyncingNow(true);
        const success = await syncSavedFlashcardsToCloud(savedFlashcardIds);
        setIsSyncingNow(false);
        if (success) {
          setSyncStatusMessage('success');
          setTimeout(() => setSyncStatusMessage(null), 2500);
        } else {
          setSyncStatusMessage('error');
        }
      };
      const delayDebounceFn = setTimeout(() => {
        syncFlash();
      }, 1000);
      return () => clearTimeout(delayDebounceFn);
    }
  }, [savedFlashcardIds]);

  // Backup cache persistence local fallbacks
  useEffect(() => {
    localStorage.setItem('qudrat_solved_practices', JSON.stringify(solvedPractices));
  }, [solvedPractices]);

  useEffect(() => {
    localStorage.setItem('qudrat_saved_flashcards', JSON.stringify(savedFlashcardIds));
  }, [savedFlashcardIds]);


  // Active comprehensive exam countdown timer effect
  useEffect(() => {
    if (examTimerOn && currentView === 'comprehensive_active') {
      intervalRef.current = setInterval(() => {
        setExamTimeRemaining(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!);
            setExamTimerOn(false);
            submitExamPaper(); // automatically submit when time finishes
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [examTimerOn, currentView]);

  // Helpers for filtering files
  const filteredConcepts = QudratConcepts.filter(c => c.section === (currentView === 'quantitative' ? 'quantitative' : 'verbal'));
  const filteredFlashcards = QudratFlashcards.filter(f => f.section === (currentView === 'quantitative' ? 'quantitative' : 'verbal'));
  const filteredPracticeQuestions = QudratPracticeQuestions.filter(p => p.section === (currentView === 'quantitative' ? 'quantitative' : 'verbal'));

  const activeFlashcardIndex = currentView === 'quantitative' ? flashcardIndexQuant : flashcardIndexVerbal;
  const setActiveFlashcardIndex = currentView === 'quantitative' ? setFlashcardIndexQuant : setFlashcardIndexVerbal;

  const activePracticeIndex = currentView === 'quantitative' ? practiceIndexQuant : practiceIndexVerbal;
  const setActivePracticeIndex = currentView === 'quantitative' ? setPracticeIndexQuant : setPracticeIndexVerbal;

  // Function to save/unsave educational flashcards
  const handleToggleSaveFlashcard = (id: number) => {
    if (savedFlashcardIds.includes(id)) {
      setSavedFlashcardIds(savedFlashcardIds.filter(fId => fId !== id));
    } else {
      setSavedFlashcardIds([...savedFlashcardIds, id]);
    }
  };

  // Immediate assessment for practice questions
  const handleSelectPracticeAnswer = (question: Question, chosenKey: string) => {
    if (practiceUserChoices[question.id]) return; // already answered, no re-selection
    
    const isCorrect = question.correctAnswer === chosenKey;
    
    // Save in choices
    setPracticeUserChoices(prev => ({
      ...prev,
      [question.id]: chosenKey
    }));

    // Update global progress state
    setSolvedPractices(prev => ({
      ...prev,
      [question.id]: { chosenKey, isCorrect }
    }));
  };

  // Reset practice progress for a material
  const handleResetPractice = (section: 'quantitative' | 'verbal') => {
    const idsToClean = QudratPracticeQuestions.filter(q => q.section === section).map(q => q.id);
    setSolvedPractices(prev => {
      const copy = { ...prev };
      idsToClean.forEach(id => delete copy[id]);
      return copy;
    });
    setPracticeUserChoices(prev => {
      const copy = { ...prev };
      idsToClean.forEach(id => delete copy[id]);
      return copy;
    });
    if (section === 'quantitative') setPracticeIndexQuant(0);
    else setPracticeIndexVerbal(0);
  };

  // Setup comprehensive mock test
  const startComprehensiveExam = () => {
    // Collect questions from pool (mixing quant and verbal)
    const quantPool = FinalExamQuestions.filter(q => q.section === 'quantitative');
    const verbalPool = FinalExamQuestions.filter(q => q.section === 'verbal');

    // Shuffle each pool
    const shuffledQuant = [...quantPool].sort(() => 0.5 - Math.random());
    const shuffledVerbal = [...verbalPool].sort(() => 0.5 - Math.random());

    // Take half from quant, half from verbal
    const halfCount = examQuestionCount / 2;
    const selectedQuant = shuffledQuant.slice(0, halfCount);
    const selectedVerbal = shuffledVerbal.slice(0, halfCount);

    // Merge and shuffle
    const combined = [...selectedQuant, ...selectedVerbal].sort(() => 0.5 - Math.random());

    // Update state
    setExamQuestions(combined);
    setCurrentExamIndex(0);
    setExamUserAnswers({});
    setExamTimeRemaining(examDurationMinutes * 60);
    setExamTimerOn(true);
    setCurrentView('comprehensive_active');
  };

  // Select option in active exam
  const selectExamOption = (questionId: number, chosenKey: string) => {
    setExamUserAnswers(prev => ({
      ...prev,
      [currentExamIndex]: chosenKey
    }));
  };

  // End active comprehensive exam and calculate results
  const submitExamPaper = () => {
    setExamTimerOn(false);
    const timeSpent = (examDurationMinutes * 60) - examTimeRemaining;

    let correctCount = 0;
    const logs = examQuestions.map((question, idx) => {
      const chosenKey = examUserAnswers[idx] || '';
      const isCorrect = question.correctAnswer === chosenKey;
      if (isCorrect) correctCount++;
      return {
        question,
        chosenKey,
        isCorrect
      };
    });

    const scorePercent = Math.round((correctCount / examQuestionCount) * 100);

    setExamReport({
      scorePercent,
      correctCount,
      totalCount: examQuestionCount,
      timeSpentSeconds: timeSpent,
      answersLog: logs
    });

    if (isSupabaseConfigured()) {
      saveExamAttemptToCloud({
        scorePercent,
        correctCount,
        totalCount: examQuestionCount,
        timeSpentSeconds: timeSpent
      }).then(success => {
        if (success) {
          console.log("تم حفظ نتيجة الاختبار بنجاح في Supabase.");
        }
      });
    }

    setCurrentView('comprehensive_results');
  };

  const cancelComprehensiveExam = () => {
    setExamTimerOn(false);
    setCurrentView('dashboard');
  };

  // Format countdown seconds to HH:MM:SS or MM:SS
  const formatExamTime = (totalSeconds: number) => {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return `${hours > 0 ? hours + ':' : ''}${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center select-none" id="qudrat-platform">
      
      {/* 20. PROFILE/BRANDING BANNER & NAVIGATION BAR (RTL) */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-50 shadow-xs" id="app-header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col md:flex-row items-center justify-between gap-4">
          
          {/* Logo & Platform designation */}
          <div className="flex items-center gap-3 cursor-pointer" onClick={() => setCurrentView('dashboard')} id="logo-block">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-md shadow-emerald-200">
              <Brain className="w-6 h-6 animate-pulse" />
            </div>
            <div className="text-right">
              <h1 className="text-xl font-bold bg-linear-to-r from-emerald-600 to-teal-800 bg-clip-text text-transparent">
                منصة اختبار القدرات
              </h1>
              <span className="text-xs text-slate-500 font-medium">الاستعداد الذكي لاختبار القدرات العامة</span>
            </div>
          </div>

          {/* Core horizontal tabs (Image 1 navbar style) */}
          <nav className="flex flex-wrap items-center gap-2" id="main-tabs-nav">
            <button
              id="dashboard-tab"
              onClick={() => setCurrentView('dashboard')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                currentView === 'dashboard'
                  ? 'bg-slate-900 text-white shadow-lg shadow-slate-900/10'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Home className="w-4 h-4" />
              <span>لوحة التحكم الرئيسية</span>
            </button>

            <button
              id="quant-tab"
              onClick={() => {
                setCurrentView('quantitative');
                setActiveSubTab('concepts');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                currentView === 'quantitative'
                  ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/10'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Calculator className="w-4 h-4" />
              <span>القسم الكمي (رياضيات)</span>
            </button>

            <button
              id="verbal-tab"
              onClick={() => {
                setCurrentView('verbal');
                setActiveSubTab('concepts');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200 ${
                currentView === 'verbal'
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/10'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>القسم اللفظي (اللغة العربية)</span>
            </button>

            <button
              id="final-exam-tab"
              onClick={() => {
                if (currentView !== 'comprehensive_active') {
                  setCurrentView('comprehensive_instructions');
                }
              }}
              disabled={currentView === 'comprehensive_active'}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all duration-200 ${
                currentView === 'comprehensive_instructions' || currentView === 'comprehensive_active'
                  ? 'bg-amber-500 text-white border-amber-500 shadow-lg shadow-amber-500/10'
                  : 'text-slate-700 bg-amber-50/50 border-amber-200 hover:bg-amber-100 hover:text-amber-900'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-600 hover:text-white" />
              <span>الاختبار النهائي ({examQuestionCount} سؤال)</span>
            </button>
          </nav>

        </div>
      </header>

      {/* PRIMARY WORKSPACE CONTENT FRAME */}
      <main className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 py-8 flex-1" id="main-content-flow">
        <AnimatePresence mode="wait">
          
          {/* VIEW 1: LOAHA AL-TAHAKUM (MAIN DASHBOARD VIEW) */}
          {currentView === 'dashboard' && (
            <motion.div
              key="dashboard-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
              id="view-dashboard-panel"
            >
              
              {/* Green Hero Promotional Banner (Matches Image 1 exactly) */}
              <div className="w-full bg-emerald-800 text-white rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-xl shadow-emerald-800/15" id="hero-banner">
                {/* Visual ambient accents */}
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-700 rounded-full blur-3xl opacity-50 -mr-10 -mt-10" />
                <div className="absolute bottom-0 left-0 w-80 h-32 bg-teal-700 rounded-full blur-2xl opacity-45 -ml-16 -mb-8" />
                
                <div className="relative z-10 flex flex-col justify-center space-y-4 max-w-4xl" id="banner-text-layout">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700 text-emerald-150 text-xs font-bold w-fit" id="banner-badge">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-pulse" />
                    مستشارك الدراسي الذكي
                  </span>
                  
                  <h2 className="text-2xl md:text-4xl font-extrabold tracking-tight" id="banner-title">
                    مرحباً بك في منصة اختبار القدرات! 🚀
                  </h2>
                  
                  <p className="text-emerald-50 text-sm md:text-base leading-relaxed" id="banner-desc">
                    لقد لخصنا لك أهم الأسئلة الواقعية والمواضيع في اختبار القدرات للقسمين الكمي واللفظي لتراجعها وتستعد للاختبار.
                  </p>
                  
                  {/* Quoted inspirational thought */}
                  <div className="pt-4 border-t border-emerald-700/60 mt-2" id="banner-quote-wrapper">
                    <p className="text-xs md:text-sm text-emerald-100 font-medium italic flex items-center gap-2">
                       "القدرات خطوة فارقة في مستقبلك الأكاديمي، والمذاكرة الهادئة والمنظمة تصنع الفارق الكبير."
                    </p>
                  </div>
                </div>
              </div>

              {/* Comprehensive test challenge card (Matches Image 1 dark widget) */}
              <div className="bg-slate-900 rounded-3xl p-6 text-white flex flex-col lg:flex-row items-center justify-between gap-6 shadow-xl shadow-slate-900/20" id="challenge-exam-cta">
                <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 text-center sm:text-right" id="challenge-desc">
                  {/* Round Gold icon */}
                  <div className="w-14 h-14 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center justify-center text-amber-400 shrink-0 shadow-lg" id="challenge-cup-ico">
                    <Trophy className="w-7 h-7" />
                  </div>
                  <div className="space-y-1">
                    <span className="text-amber-400 text-xs font-bold uppercase tracking-wider block" id="challenge-badge">تحدي المئة والعشرين سؤالاً 🎯</span>
                    <h3 className="text-xl font-bold" id="challenge-title">جاهز لخوض الاختبار النهائي الشامل؟</h3>
                    <p className="text-slate-400 text-xs leading-relaxed max-w-2xl" id="challenge-text">
                      افتح محاكاة الاختبار النهائي التجريبي الفعلي المكون من 60 أو 120 سؤالاً عشوائياً جديداً بالكامل يحاكي قياس الفعلي لتقييم مستواك الحالي وسرعة إحرازك للحلول.
                    </p>
                  </div>
                </div>
                
                <button
                  id="start-final-exam-intro-btn"
                  onClick={() => setCurrentView('comprehensive_instructions')}
                  className="w-full sm:w-auto px-6 py-3.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold rounded-2xl flex items-center justify-center gap-2 shrink-0 shadow-lg shadow-amber-500/20 active:scale-95 transition-all text-sm"
                >
                  <Zap className="w-4 h-4 fill-slate-950" />
                  <span>ابدأ الاختبار النهائي الآن ⚡</span>
                </button>
              </div>

              {/* STATS RECORD SYSTEM COMPILING REAL SESSIONS (Image 1 stats widget) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" id="stats-dashboard-grid">
                
                {/* Available questions */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs transition-transform hover:scale-102" id="stat-card-pool">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs font-semibold block">مجموع الأسئلة المتاحة</span>
                    <div className="text-2xl font-black text-slate-800">{totalQuestionsPoolCount} سؤالاً</div>
                  </div>
                  <div className="w-12 h-12 bg-emerald-100 rounded-2xl flex items-center justify-center text-emerald-600 shadow-sm">
                    <BookOpenCheck className="w-6 h-6" />
                  </div>
                </div>

                {/* Solved proportional questions */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs transition-transform hover:scale-102" id="stat-card-solved">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs font-semibold block">الأسئلة التي تم حلها</span>
                    <div className="text-2xl font-black text-slate-800">{totalSolvedCount} من {totalQuestionsPoolCount}</div>
                  </div>
                  <div className="w-12 h-12 bg-blue-100 rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                </div>

                {/* Correct answer rate */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs transition-transform hover:scale-102" id="stat-card-rate">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs font-semibold block">نسبة الإجابات الصحيحة</span>
                    <div className="text-2xl font-black text-slate-800">{correctRatePercentage}%</div>
                  </div>
                  <div className="w-12 h-12 bg-amber-100 rounded-2xl flex items-center justify-center text-amber-600 shadow-sm">
                    <Award className="w-6 h-6" />
                  </div>
                </div>

                {/* Solved absolute corrects count */}
                <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between shadow-xs transition-transform hover:scale-102" id="stat-card-corrects">
                  <div className="space-y-1">
                    <span className="text-slate-500 text-xs font-semibold block">محصلة الإجابات الصحيحة</span>
                    <div className="text-2xl font-black text-slate-800">{correctSolvedCount} سؤالاً</div>
                  </div>
                  <div className="w-12 h-12 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600 shadow-sm">
                    <BookmarkCheck className="w-6 h-6" />
                  </div>
                </div>

              </div>

              {/* CORE DASHBOARD BODY GRID (Left and Right Blocks) */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8" id="dashboard-columns-layout">
                
                {/* COLUMN 1: SELECT CODES & STUDY SUBJECT CARDS (Right column in RTL Layout) */}
                <div className="lg:col-span-2 space-y-6" id="dashboard-col-subjects">
                  <div className="flex items-center gap-2 mb-2" id="dashboard-col-subjects-header">
                    <ListFilter className="w-5 h-5 text-emerald-600" />
                    <h3 className="text-lg font-extrabold text-slate-800">اختر مادة للمذاكرة والتلخيص</h3>
                  </div>

                  {/* 1. MATH/QUANT SUBJECT CARD */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 hover:border-emerald-300 transition-all duration-300 shadow-xs" id="subject-card-quant">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" id="subj-quant-top">
                      <div>
                        <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-700 text-xs font-bold" id="quant-card-tag">تجميعات حديثة 1445-1446</span>
                        <h4 className="text-xl font-bold text-slate-900 mt-2">القسم الكمي (الرياضي)</h4>
                      </div>
                      
                      {/* Proportional math solved progress display */}
                      <div className="text-left" id="subj-quant-progress-state">
                        <span className="text-xs text-slate-400 font-semibold block">التقدم في الأسئلة</span>
                        <span className="text-sm font-bold text-slate-700">
                          {QudratPracticeQuestions.filter(q => q.section === 'quantitative' && solvedPractices[q.id]).length} / {QudratPracticeQuestions.filter(q => q.section === 'quantitative').length}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-500 text-sm leading-relaxed" id="subj-quant-desc">
                      يغطي هذا القسم خلاصة الجزء الرياضي لاختبار القدرات: الجبر، الهندسة، الحساب، تحليل البيانات، والمقارنات مع أهم استراتيجيات الحل السريع والتعويض بالخيارات والحل بمجرد النظر المستقاة من تسريبات السنتين الماضيتين.
                    </p>

                    {/* Proportional slider bar */}
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden" id="subj-quant-progressbar">
                      <div 
                        className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(QudratPracticeQuestions.filter(q => q.section === 'quantitative' && solvedPractices[q.id]).length / QudratPracticeQuestions.filter(q => q.section === 'quantitative').length) * 100}%`
                        }}
                      />
                    </div>

                    {/* Bottom Actions Row (Pills from Image 1) */}
                    <div className="flex flex-wrap items-center gap-2 pt-2" id="subj-quant-pills">
                      <button
                        id="quant-concepts-pill"
                        onClick={() => {
                          setCurrentView('quantitative');
                          setActiveSubTab('concepts');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>الملخص والمفاهيم</span>
                      </button>

                      <button
                        id="quant-flashcards-pill"
                        onClick={() => {
                          setCurrentView('quantitative');
                          setActiveSubTab('flashcards');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>البطاقات التعليمية</span>
                      </button>

                      <button
                        id="quant-test-pill"
                        onClick={() => {
                          setCurrentView('quantitative');
                          setActiveSubTab('practice');
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-emerald-100"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>الاختبار التجريبي</span>
                      </button>
                    </div>

                  </div>

                  {/* 2. VERBAL SUBJECT CARD */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 space-y-4 hover:border-indigo-300 transition-all duration-300 shadow-xs" id="subject-card-verbal">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4" id="subj-verbal-top">
                      <div>
                        <span className="px-2.5 py-1 rounded-md bg-indigo-50 text-indigo-700 text-xs font-bold" id="verbal-card-tag font-sans">تجميعات وحوت المنصف 1446</span>
                        <h4 className="text-xl font-bold text-slate-900 mt-2">القسم اللفظي (اللغوي)</h4>
                      </div>
                      
                      {/* Proportional verbal solved display */}
                      <div className="text-left" id="subj-verbal-progress-state">
                        <span className="text-xs text-slate-400 font-semibold block">التقدم في الأسئلة</span>
                        <span className="text-sm font-bold text-slate-700">
                          {QudratPracticeQuestions.filter(q => q.section === 'verbal' && solvedPractices[q.id]).length} / {QudratPracticeQuestions.filter(q => q.section === 'verbal').length}
                        </span>
                      </div>
                    </div>

                    <p className="text-slate-500 text-sm leading-relaxed" id="subj-verbal-desc">
                      يغطي هذا القسم خلاصة الجزء اللغوي لاختبار القدرات: الخطأ السياقي، التناظر اللفظي، إكمال الجمل، المفردة الشاذة واستيعاب المقروء مع تجميعات الهواشير وحوت المنصف وإستراتيجيات استخراج الأرقام بسهولة.
                    </p>

                    {/* Proportional verbal slider bar */}
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden" id="subj-verbal-progressbar">
                      <div 
                        className="bg-indigo-500 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(QudratPracticeQuestions.filter(q => q.section === 'verbal' && solvedPractices[q.id]).length / QudratPracticeQuestions.filter(q => q.section === 'verbal').length) * 100}%`
                        }}
                      />
                    </div>

                    {/* Bottom Actions Row (Pills from Image 1) */}
                    <div className="flex flex-wrap items-center gap-2 pt-2" id="subj-verbal-pills">
                      <button
                        id="verbal-concepts-pill"
                        onClick={() => {
                          setCurrentView('verbal');
                          setActiveSubTab('concepts');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>الملخص والمفاهيم</span>
                      </button>

                      <button
                        id="verbal-flashcards-pill"
                        onClick={() => {
                          setCurrentView('verbal');
                          setActiveSubTab('flashcards');
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>البطاقات التعليمية</span>
                      </button>

                      <button
                        id="verbal-test-pill"
                        onClick={() => {
                          setCurrentView('verbal');
                          setActiveSubTab('practice');
                        }}
                        className="px-4 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer border border-indigo-100"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>الاختبار التجريبي</span>
                      </button>
                    </div>

                  </div>

                </div>

                {/* COLUMN 2: STRATEGIES & GOLDEN ADVICE COLUMN (Left column in RTL Layout) */}
                <div className="space-y-6" id="dashboard-col-tips">
                  
                  <div className="flex items-center gap-2 mb-2" id="dashboard-col-tips-header">
                    <Sparkles className="w-5 h-5 text-amber-500 animate-bounce" />
                    <h3 className="text-lg font-extrabold text-slate-800">نصائح ذهبية لاجتياز القدرات</h3>
                  </div>

                  {/* Bullet tips with nice styled numeric icons (Matches Image 1 style exactly) */}
                  <div className="space-y-4" id="tips-container">
                    
                    {/* Tip 1 */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-4 shadow-xs" id="tip-item-1">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                        1
                      </div>
                      <div className="space-y-1">
                        <h5 className="font-bold text-slate-800 text-sm">افهم الفكرة ولا تحفظ السؤال</h5>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          واضعو الاختبار يغيرون الأرقام والمعطيات والمصطلحات ولكن تبقى العلاقة أو القانون الرياضي ثابتاً دائماً.
                        </p>
                      </div>
                    </div>

                    {/* Tip 2 */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-4 shadow-xs" id="tip-item-2">
                      <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                        2
                      </div>
                      <div className="space-y-1">
                        <h5 className="font-bold text-slate-800 text-sm">طريقة الاستبعاد الذكي</h5>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          عند مواجهة سؤال محير، ابدأ فوراً باستبعاد الخيارات المستحيلة أو البعيدة علمياً لتزيد بنسبة كبيرة فرصتك في التخمين الذكي.
                        </p>
                      </div>
                    </div>

                    {/* Tip 3 */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-4 flex gap-4 shadow-xs" id="tip-item-3">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-800 flex items-center justify-center font-bold text-sm shrink-0 shadow-inner">
                        3
                      </div>
                      <div className="space-y-1">
                        <h5 className="font-bold text-slate-800 text-sm">استراتيجية إدارة وقت الفراغات</h5>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          القسم اللفظي غالباً يحتاج وقتاً أقل، استغل هذا لتوفير دقائق إضافية وبأولوية للقسم الكمي الصعب الحسابي.
                        </p>
                      </div>
                    </div>

                  </div>
                </div>

              </div>

            </motion.div>
          )}

          {/* VIEW 2 & 3: SUBJECT MATERIAL PANEL WORKSPACE (QUANT & VERBAL SPLIT VIEWS) */}
          {(currentView === 'quantitative' || currentView === 'verbal') && (
            <motion.div
              key={`${currentView}-subject-workspace`}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              transition={{ duration: 0.25 }}
              className="space-y-6"
              id="view-subject-workspace-panel"
            >
              
              {/* Back breadcrumb and Horizontal sub-navigation (Matches Image 2 exactly) */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-xs" id="workspace-subbar">
                
                {/* Horizontal tabs inside subject */}
                <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-1" id="workspace-tabs-menu">
                  <button
                    id="subtab-concepts"
                    onClick={() => {
                      setActiveSubTab('concepts');
                      setIsFlashcardFlipped(false);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all duration-200 flex items-center gap-1.5 ${
                      activeSubTab === 'concepts'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>الملخص والمفاهيم</span>
                  </button>

                  <button
                    id="subtab-flashcards"
                    onClick={() => {
                      setActiveSubTab('flashcards');
                      setIsFlashcardFlipped(false);
                    }}
                    className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all duration-200 flex items-center gap-1.5 ${
                      activeSubTab === 'flashcards'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>البطاقات التعليمية</span>
                  </button>

                  <button
                    id="subtab-practice"
                    onClick={() => {
                      setActiveSubTab('practice');
                    }}
                    className={`px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all duration-200 flex items-center gap-1.5 ${
                      activeSubTab === 'practice'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>الاختبار التجريبي</span>
                  </button>
                </div>

                {/* Left/Right oriented breadcrumb layout (Back to Dashboard button) */}
                <button
                  id="breadcrumb-back-to-dashboard"
                  onClick={() => setCurrentView('dashboard')}
                  className="px-4 py-2 text-xs md:text-sm font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl transition-all flex items-center gap-1 cursor-pointer self-stretch md:self-auto justify-center"
                >
                  <Home className="w-4 h-4" />
                  <span>الرئيسية <ChevronLeft className="w-4 h-4 text-emerald-600" /></span>
                </button>

              </div>

              {/* VIEW 2a: SUBVIEW - DEEPLY DETAILED ACCORDION (الملخص والمفاهيم) */}
              {activeSubTab === 'concepts' && (
                <div className="space-y-6" id="concepts-subview-panel">
                  
                  {/* Subject Title Indicator with Book Icons (Matches Image 2) */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 flex items-start gap-4 shadow-xs" id="concepts-header">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                      <FileText className="w-6 h-6 animate-pulse" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-xl font-bold text-slate-900">
                        {currentView === 'quantitative' ? 'ملخص مفاهيم مادة القسم الكمي (الرياضيات)' : 'ملخص مفاهيم مادة القسم اللفظي (اللغة العربية)'}
                      </h3>
                      <p className="text-slate-500 text-xs md:text-sm leading-relaxed">
                        استعرض المفاهيم والروابط الأساسية المستنتجة من ملفات غشام والمنصف وتجميعات قياس لتفادي ارتكاب الأخطاء وفهم النظريات وتوفير وقت الحل.
                      </p>
                    </div>
                  </div>

                  {/* Units expandable list (Image 2 style layout) */}
                  <div className="space-y-4" id="concepts-accordion-list">
                    {filteredConcepts.map((concept, idx) => {
                      const isExpanded = expandedConceptId === concept.id;
                      return (
                        <div 
                          key={concept.id}
                          className={`bg-white border rounded-2xl overflow-hidden transition-all duration-350 ${
                            isExpanded ? 'border-emerald-500 shadow-md shadow-emerald-500/5' : 'border-slate-200 hover:border-slate-350'
                          }`}
                          id={`concept-unit-${idx}`}
                        >
                          {/* Accordion Trigger bar */}
                          <div
                            onClick={() => setExpandedConceptId(isExpanded ? null : concept.id)}
                            className="p-5 flex items-center justify-between cursor-pointer"
                            id={`accordion-trigger-${idx}`}
                          >
                            <div className="flex items-center gap-4 text-right" id="unit-title-group">
                              {/* Numeric badge in circle matching layout 2 */}
                              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-800 font-bold text-xs flex items-center justify-center shrink-0 shadow-inner">
                                {idx + 1}
                              </div>
                              <div className="space-y-1">
                                <span className="text-[10px] uppercase font-extrabold text-emerald-700 tracking-wider block">{concept.unitNumber}</span>
                                <h4 className="text-base font-extrabold text-slate-900">{concept.title}</h4>
                              </div>
                            </div>
                            
                            <div className="text-slate-400" id="accordion-arrow">
                              {isExpanded ? <ChevronUp className="w-5 h-5 text-emerald-600" /> : <ChevronDown className="w-5 h-5" />}
                            </div>
                          </div>

                          {/* Accordion expanding body content */}
                          <AnimatePresence initial={false}>
                            {isExpanded && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25 }}
                                className="border-t border-slate-100 bg-slate-50/50"
                                id={`accordion-body-${idx}`}
                              >
                                <div className="p-6 space-y-6" id="accordion-inner-panel">
                                  
                                  {/* Summary Introduction */}
                                  <div className="space-y-2">
                                    <h5 className="font-extrabold text-slate-800 text-xs">نظرة عامة على الوحدة والوزن النسبي:</h5>
                                    <p className="text-sm text-slate-600 leading-relaxed font-normal">{concept.summaryText}</p>
                                  </div>

                                  {/* Formulations/Principles tables with examples (Image 2 detailed rules) */}
                                  {concept.formulas.length > 0 && (
                                    <div className="space-y-3" id="formulas-block">
                                      <h5 className="font-extrabold text-slate-800 text-xs text-right">أهم القوانين والاستراتيجيات السريعة للسرعة بمجرد النظر:</h5>
                                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4" id="formulas-grid">
                                        {concept.formulas.map((form, fIdx) => (
                                          <div key={fIdx} className="bg-white border border-slate-150 p-4 rounded-xl space-y-2 relative" id={`formula-card-${fIdx}`}>
                                            <div className="flex items-center gap-1.5" id="formula-title">
                                              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                              <strong className="text-xs text-slate-800 font-extrabold">{form.name}</strong>
                                            </div>
                                            <p className="text-xs text-slate-500 leading-relaxed font-normal"><span className="text-emerald-700 font-bold">القاعدة:</span> {form.rule}</p>
                                            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-lg text-xs leading-relaxed text-slate-700 font-normal">
                                              <span className="font-extrabold text-slate-800">مثال تطبيقي:</span> {form.example}
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  )}

                                  {/* Important strategic points/tips bulleted list */}
                                  <div className="space-y-2" id="keypoints-block">
                                    <h5 className="font-extrabold text-slate-800 text-xs">تنبيهات وتوجيهات لتفادي الأفخاخ الشائعة (ملاحظات من غشام والمنصف):</h5>
                                    <ul className="space-y-2 pr-2" id="keypoints-list">
                                      {concept.keyPoints.map((point, pIdx) => (
                                        <li key={pIdx} className="text-xs text-slate-600 leading-relaxed flex items-start gap-2 font-normal" id={`keypoint-${pIdx}`}>
                                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1.5 shrink-0" />
                                          <span>{point}</span>
                                        </li>
                                      ))}
                                    </ul>
                                  </div>

                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>

                        </div>
                      );
                    })}
                  </div>

                </div>
              )}

              {/* VIEW 2b: SUBVIEW - ACTIVE SMART FLASHCARDS (البطاقات التعليمية) */}
              {activeSubTab === 'flashcards' && (
                <div className="space-y-6" id="flashcards-subview-panel">
                  {/* Header widget */}
                  <div className="text-center max-w-2xl mx-auto space-y-2" id="flashcards-header">
                    <h3 className="text-2xl font-extrabold text-slate-900">البطاقات التعليمية والاستدعاء النشط 🔄</h3>
                    <p className="text-xs md:text-sm text-slate-500 font-normal">
                      استخدم البطاقات المستوحاة من تجميعات 1445 - 1446هـ لتوثيق ومراجعة قواعد الحل بشكل خاطف بمخيلتك. انقر على البطاقة لقلبها واكتشاف التفسير.
                    </p>
                  </div>

                  {/* Progressive fraction and slider matching Image 3 */}
                  <div className="max-w-xl mx-auto space-y-2 text-center" id="flashcard-progress-widget">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                      <span>البطاقة المقررة: {activeFlashcardIndex + 1} من {filteredFlashcards.length}</span>
                      <span>تم حفظها: {filteredFlashcards.filter(f => savedFlashcardIds.includes(f.id)).length} من {filteredFlashcards.length} ({Math.round((filteredFlashcards.filter(f => savedFlashcardIds.includes(f.id)).length / filteredFlashcards.length) * 100)}%)</span>
                    </div>
                    {/* Linear slider metrics bar */}
                    <div className="w-full bg-slate-200 h-2 rounded-full overflow-hidden">
                      <div 
                        className="bg-emerald-500 h-full rounded-full transition-all duration-300" 
                        style={{ width: `${((activeFlashcardIndex + 1) / filteredFlashcards.length) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Primary interactive 3D Flip Card element (Image 3 layout) */}
                  <div className="max-w-xl mx-auto py-4" id="flashcard-slider-wrapper">
                    
                    {/* Double-sided card structure */}
                    <div 
                      onClick={() => setIsFlashcardFlipped(!isFlashcardFlipped)}
                      id="interactive-flip-card"
                      className="cursor-pointer group relative w-full min-h-[300px] rounded-3xl bg-white border border-slate-200 shadow-md shadow-slate-200/50 hover:shadow-lg transition-all duration-300 p-8 flex flex-col justify-between"
                    >
                      {/* Round decoration on card */}
                      <span className="absolute top-4 left-4 text-[10px] uppercase font-black text-slate-350 tracking-wider font-mono">
                        {filteredFlashcards[activeFlashcardIndex]?.section === 'quantitative' ? 'القسم الكمي' : 'القسم اللفظي'}
                      </span>

                      {/* Header tags layout */}
                      <div className="flex items-center justify-between" id="flashcard-card-top">
                        <span className="px-2.5 py-1 rounded-md bg-slate-50 text-slate-500 text-[10px] font-bold">
                          {filteredFlashcards[activeFlashcardIndex]?.unitName}
                        </span>
                        
                        {/* Bookmark checking option to preserve state */}
                        <button
                          id="btn-bookmark-toggle-flashcard"
                          onClick={(e) => {
                            e.stopPropagation(); // prevent flipping of card
                            handleToggleSaveFlashcard(filteredFlashcards[activeFlashcardIndex].id);
                          }}
                          className={`w-9 h-9 rounded-full flex items-center justify-center border transition-all ${
                            savedFlashcardIds.includes(filteredFlashcards[activeFlashcardIndex]?.id)
                              ? 'bg-amber-100 text-amber-600 border-amber-300'
                              : 'bg-white text-slate-400 border-slate-200 hover:text-amber-500 hover:border-amber-300'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${savedFlashcardIds.includes(filteredFlashcards[activeFlashcardIndex]?.id) ? 'fill-amber-500' : ''}`} />
                        </button>
                      </div>

                      {/* Inner description / text changes on flip */}
                      <div className="py-6 flex flex-col items-center justify-center text-center space-y-4" id="flashcard-content">
                        {!isFlashcardFlipped ? (
                          // Front side: concept keyword
                          <div className="space-y-2">
                            <span className="text-[11px] font-bold text-slate-400 block space-y-1">المفهوم الأساسي</span>
                            <h4 className="text-xl md:text-2xl font-black text-slate-900 leading-snug">
                              {filteredFlashcards[activeFlashcardIndex]?.concept}
                            </h4>
                            <p className="text-emerald-600 text-xs font-bold pt-2 animate-bounce">انقر لقلب البطاقة للظهر لاستعراض الصيغة 🔄</p>
                          </div>
                        ) : (
                          // Back side: Detailed formula / illustration
                          <div className="space-y-3">
                            <span className="text-[11px] font-bold text-emerald-600 uppercase tracking-widest block">الشرح والتوضيح المفصل</span>
                            <p className="text-sm md:text-base text-slate-700 font-normal leading-relaxed">
                              {filteredFlashcards[activeFlashcardIndex]?.details}
                            </p>
                            <div className="bg-emerald-50/50 border border-emerald-100/50 p-3 rounded-2xl text-xs text-emerald-800 leading-relaxed font-semibold">
                              💡 مفتاح الحفظ: {filteredFlashcards[activeFlashcardIndex]?.memoryKey}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Indicator text at bottom card bottom */}
                      <div className="border-t border-slate-100 pt-3 flex items-center justify-between text-xs text-slate-400 font-semibold" id="flashcard-card-bottom">
                        <span>انقر للقلب</span>
                        <span>{activeFlashcardIndex + 1} / {filteredFlashcards.length}</span>
                      </div>
                    </div>

                  </div>

                  {/* Navigation below card layout (Middle: flip. Left/Right: Arrows) (Matches Image 3 exactly) */}
                  <div className="flex items-center justify-center max-w-md mx-auto gap-3 py-2" id="flashcard-controllers">
                    <button
                      id="flashcard-prev-btn"
                      onClick={() => {
                        setActiveFlashcardIndex(prev => (prev > 0 ? prev - 1 : filteredFlashcards.length - 1));
                        setIsFlashcardFlipped(false);
                      }}
                      className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shadow-xs active:scale-95 transition-all"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>

                    <button
                      id="flashcard-flip-action-btn"
                      onClick={() => setIsFlashcardFlipped(!isFlashcardFlipped)}
                      className="px-6 py-2.5 rounded-xl border border-emerald-250 bg-emerald-50/50 text-emerald-800 text-xs font-bold hover:bg-emerald-100 flex items-center gap-1.5 shadow-inner"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>اقلب لرؤية الشرح والحل</span>
                    </button>

                    <button
                      id="flashcard-next-btn"
                      onClick={() => {
                        setActiveFlashcardIndex(prev => (prev < filteredFlashcards.length - 1 ? prev + 1 : 0));
                        setIsFlashcardFlipped(false);
                      }}
                      className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 flex items-center justify-center shadow-xs active:scale-95 transition-all"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                  </div>

                </div>
              )}

              {/* VIEW 2c: SUBVIEW - INTERACTIVE PRACTISE TEST WITH FEEDBACK (الاختبار التجريبي) */}
              {activeSubTab === 'practice' && (
                <div className="space-y-6" id="practice-subview-panel">
                  
                  {/* Top Header widgets (Matches Image 4 top bar) */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm" id="practice-status-banner">
                    <div className="flex items-center gap-3" id="p-banner-title">
                      <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Zap className="w-5 h-5 text-amber-500 fill-amber-500" />
                      </div>
                      <div className="text-right">
                        <h4 className="text-base font-extrabold text-slate-900">
                          الاختبار التجريبي لـ {currentView === 'quantitative' ? 'القسم الكمي' : 'القسم اللفظي'}
                        </h4>
                        <span className="text-xs text-slate-400 font-medium font-sans">حل المسائل واستعرض الحلول العلمية المفصلة مجاورة</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2" id="practise-right-controls">
                      {/* Status indicator pill */}
                      <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold" id="practise-progress-pill font-sans">
                        تم الإجابة: {filteredPracticeQuestions.filter(q => practiceUserChoices[q.id]).length} / {filteredPracticeQuestions.length}
                      </span>
                      
                      {/* Refresh CW option */}
                      <button
                        id="btn-reset-practice-material"
                        onClick={() => handleResetPractice(currentView === 'quantitative' ? 'quantitative' : 'verbal')}
                        className="p-2 text-slate-400 hover:text-slate-800 border border-slate-200 hover:bg-slate-50 rounded-lg transition-all"
                        title="إعادة تعيين المحاولات وتصفير النتيجة"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Question Presenter Frame (Matches Image 4 Card Layout) */}
                  <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs" id="active-practice-question-card">
                    
                    {/* Header: Question Progress tracker */}
                    <div className="flex items-center justify-between text-xs font-extrabold text-slate-400 border-b border-slate-100 pb-3" id="active-p-header">
                      <span>{filteredPracticeQuestions[activePracticeIndex]?.leakYear || 'تجميعات حديثة'}</span>
                      <span className="text-slate-500">السؤال {activePracticeIndex + 1} من {filteredPracticeQuestions.length}</span>
                    </div>

                    {/* Body: Question Texts */}
                    <div className="space-y-4" id="practice-question-text-box">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold uppercase tracking-wider" id="practice-cat-badge">
                        القسم: {filteredPracticeQuestions[activePracticeIndex]?.category}
                      </span>
                      <h3 className="text-lg md:text-xl font-extrabold text-slate-900 leading-snug">
                        {filteredPracticeQuestions[activePracticeIndex]?.questionText}
                      </h3>
                    </div>

                    {/* Body: Option Lists with lettered buttons */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" id="practice-choices-layout">
                      {filteredPracticeQuestions[activePracticeIndex]?.options.map((option, idx) => {
                        const question = filteredPracticeQuestions[activePracticeIndex];
                        const chosenKey = practiceUserChoices[question.id];
                        const isThisChosen = chosenKey === option.key;
                        const isCorrectKey = question.correctAnswer === option.key;
                        
                        // Style states
                        let optionStyle = 'border-slate-250 hover:bg-slate-50/50';
                        let badgeStyle = 'bg-slate-100 text-slate-600 border border-slate-200';
                        let isWrongChoice = false;
                        let isCorrectChoice = false;

                        if (chosenKey) {
                          // Answer already selected
                          if (isThisChosen) {
                            if (isCorrectKey) {
                              isCorrectChoice = true;
                              optionStyle = 'border-emerald-500 bg-emerald-50/40 text-emerald-900 ring-2 ring-emerald-500/20';
                              badgeStyle = 'bg-emerald-600 text-white border border-emerald-700';
                            } else {
                              isWrongChoice = true;
                              optionStyle = 'border-rose-500 bg-rose-50/40 text-rose-900 ring-2 ring-rose-500/20';
                              badgeStyle = 'bg-rose-600 text-white border border-rose-700';
                            }
                          } else if (isCorrectKey) {
                            // Show correct when answered incorrectly
                            optionStyle = 'border-emerald-500 bg-emerald-50/20 text-emerald-900';
                            badgeStyle = 'bg-emerald-600 text-white border border-emerald-700';
                          } else {
                            optionStyle = 'border-slate-200 bg-white opacity-60';
                          }
                        }

                        return (
                          <div
                            key={option.key}
                            onClick={() => handleSelectPracticeAnswer(question, option.key)}
                            className={`p-4 rounded-2xl border text-right transition-all duration-200 flex items-center justify-between gap-4 cursor-pointer ${optionStyle}`}
                            id={`practice-option-${option.key}`}
                          >
                            <div className="flex items-center gap-3 text-right" id="p-opt-content">
                              {/* Character badge أ ب ج د */}
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm shrink-0 ${badgeStyle}`}>
                                {option.key}
                              </div>
                              <span className="text-sm font-bold text-slate-800 leading-relaxed">{option.text}</span>
                            </div>

                            {/* Correct/Incorrect checks reflecting Image 4 */}
                            {chosenKey && (
                              <div className="shrink-0" id="feedback-check-icon">
                                {isCorrectChoice && <Check className="w-5 h-5 text-emerald-600" />}
                                {isWrongChoice && <XCircle className="w-5 h-5 text-rose-600" />}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Scientific Explanation Accordion panel, displays instantly when chosen (Image 4 bottom box) */}
                    {practiceUserChoices[filteredPracticeQuestions[activePracticeIndex]?.id] && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="bg-emerald-50/40 border border-emerald-150 p-5 rounded-2xl space-y-3"
                        id="explanation-block"
                      >
                        <h4 className="font-extrabold text-[#027a48] text-sm flex items-center gap-2">
                          <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                          <span>الشرح والتفسير العلمي لـ س{activePracticeIndex + 1}:</span>
                        </h4>
                        <p className="text-xs md:text-sm text-slate-700 font-normal leading-relaxed whitespace-pre-line text-right">
                          {filteredPracticeQuestions[activePracticeIndex]?.explanation}
                        </p>
                      </motion.div>
                    )}

                    {/* Bottom Nav indicators spacing controls (Matches Image 4 footer bar) */}
                    <div className="border-t border-slate-100 pt-6 flex items-center justify-between gap-4" id="practice-question-footer-pannel">
                      <button
                        id="practice-prev-question-btn"
                        onClick={() => {
                          setActivePracticeIndex(prev => Math.max(0, prev - 1));
                        }}
                        disabled={activePracticeIndex === 0}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-extrabold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-95"
                      >
                        <ChevronRight className="w-4 h-4" />
                        <span>السؤال السابق</span>
                      </button>

                      <div className="text-xs font-bold text-slate-400 font-mono" id="practice-pages-index">
                        {activePracticeIndex + 1} / {filteredPracticeQuestions.length}
                      </div>

                      <button
                        id="practice-next-question-btn"
                        onClick={() => {
                          setActivePracticeIndex(prev => Math.min(filteredPracticeQuestions.length - 1, prev + 1));
                        }}
                        disabled={activePracticeIndex === filteredPracticeQuestions.length - 1}
                        className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-extrabold text-xs flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:pointer-events-none active:scale-95 text-right"
                      >
                        <span>السؤال التالي</span>
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                    </div>

                  </div>

                </div>
              )}

            </motion.div>
          )}

          {/* VIEW 4: COMPREHENSIVE INITIAL EXAM SCREEN (Image 5 before layout) */}
          {currentView === 'comprehensive_instructions' && (
            <motion.div
              key="comprehensive-exam-instructions-view"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              className="max-w-3xl mx-auto space-y-6"
              id="view-comprehensive-prep-instructions-panel"
            >
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs relative overflow-hidden" id="exam-desc-panel">
                
                {/* Gold trophy icon badge */}
                <div className="absolute top-6 left-6 text-amber-500/20" id="decorator-badge">
                  <Trophy className="w-24 h-24 stroke-1" />
                </div>

                <div className="space-y-3 relative z-10" id="intro-p-headers">
                  <span className="px-2.5 py-1 rounded bg-amber-50 text-amber-700 text-[10px] font-bold uppercase tracking-wider block w-fit" id="intro-badge font-sans">أقوى تحدي تصفير واستعداد</span>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900">محاكاة اختبار القدرات الشامل (النهائي) 🏆</h2>
                  <p className="text-slate-500 text-xs md:text-sm leading-relaxed font-sans font-normal">
                    لقد برمجنا لك اختباراً ذكياً نهائياً يتكون من أطروحات عشوائية متكاملة من كافة أقسام وفئات القدرات ({examQuestionCount} سؤالاً: {examQuestionCount/2} للقياسي الكمي و {examQuestionCount/2} للفظي) صممت لمحاكاة التجربة والاضطراب الفعلي للخيارات تحت الوقت المخصص.
                  </p>
                </div>

                {/* Sub-grid with information boards: Scheduling and Criteria (Image 5 side boxes) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" id="exam-configs-grid">
                  
                  {/* Criteria info card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-right" id="config-card-criteria">
                    <strong className="text-xs font-extrabold text-slate-800 block">المعايير المعتمدة لـ قياس:</strong>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed font-normal" id="criteria-bullets">
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>أسئلة جديدة وحصرية غير مكررة في تجميعات ومواد المذاكرة العادية.</span>
                      </li>
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>توزيع متزن وصارم: {examQuestionCount/2} موضوعاً كمياً مستقلاً + {examQuestionCount/2} للفظي.</span>
                      </li>
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>ترتيب عشوائي للمطالب يطابق الكراسات الفنية المعتمدة للمركز الوطني لقياس.</span>
                      </li>
                    </ul>
                  </div>

                  {/* Scheduling and dynamics info card */}
                  <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5 space-y-3 text-right" id="config-card-scheduling">
                    <strong className="text-xs font-extrabold text-slate-800 block">الجدولة والتحفيز بالسرعة:</strong>
                    <ul className="space-y-2 text-xs text-slate-600 leading-relaxed font-normal" id="scheduling-bullets">
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>مدير الوقت المخصص مبرمج تنازلياً لـ {examDurationMinutes} دقيقة للحل.</span>
                      </li>
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>يمكنك التنقل السريع والعودة وتغيير إرسال الإجابات متى أردت.</span>
                      </li>
                      <li className="flex items-start gap-1.5 leading-relaxed">
                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mt-1.5 shrink-0" />
                        <span>سيتم تسليم الورقة فوراً وتصويبها تلقائياً بعد مرور الوقت الإجمالي مباشرة.</span>
                      </li>
                    </ul>
                  </div>

                </div>

                {/* Important notices alert banner (Matches Image 5 yellow notice widget) */}
                <div className="bg-amber-50 border border-amber-200/60 rounded-2xl p-5 space-y-2 text-right" id="exam-alert-notice">
                  <h4 className="font-extrabold text-[#9a3412] text-xs flex items-center gap-1.5">
                    <AlertCircle className="w-4 h-4" />
                    <span>ملاحظة مهمة جداً للممتحن:</span>
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed font-normal">
                    يعيد مولد المنصة بناء وتوليد عينة المطالب عشوائياً في كل مرة تطلق فيها زمام التحدي، وذلك للتحقق من عدم الاعتماد على الحفظ الصامت وتلقين الخطوات، وتدريب ذهنك وسرعتك على استراتيجة التخمين الذائعي.
                  </p>
                </div>

                {/* Interactive configuration selector parameters */}
                <div className="border-t border-slate-100 pt-5 space-y-4 text-right" id="exam-config-interactive-selector">
                  <h4 className="font-extrabold text-slate-800 text-xs">خصص إعدادات الاختبار الخاص بك:</h4>
                  <div className="flex flex-wrap items-center gap-6" id="selectors-row">
                    
                    {/* Select questions total count */}
                    <div className="space-y-2" id="questions-count-selector">
                      <label className="text-xs text-slate-500 font-bold block">عدد أسئلة الاختبار:</label>
                      <div className="flex bg-slate-100 rounded-lg p-1 text-xs font-bold" id="exam-questions-count-options">
                        <button
                        id="btn-count-30"
                          onClick={() => setExamQuestionCount(30)}
                          className={`px-4 py-1.5 rounded-md transition-all ${
                            examQuestionCount === 30 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          30 سؤال (مكثف سريع)
                        </button>
                        <button
                        id="btn-count-60"
                          onClick={() => setExamQuestionCount(60)}
                          className={`px-4 py-1.5 rounded-md transition-all ${
                            examQuestionCount === 60 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          60 سؤال (شامل فعلي)
                        </button>
                      </div>
                    </div>

                    {/* Select duration limitations */}
                    <div className="space-y-2" id="duration-selector">
                      <label className="text-xs text-slate-500 font-bold block">الزمن المتاح للامتحان:</label>
                      <div className="flex bg-slate-100 rounded-lg p-1 text-xs font-bold" id="exam-minutes-count-options">
                        <button
                        id="btn-duration-60"
                          onClick={() => setExamDurationMinutes(60)}
                          className={`px-4 py-1.5 rounded-md transition-all ${
                            examDurationMinutes === 60 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          60 دقيقة
                        </button>
                        <button
                        id="btn-duration-120"
                          onClick={() => setExamDurationMinutes(120)}
                          className={`px-4 py-1.5 rounded-md transition-all ${
                            examDurationMinutes === 120 ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          120 دقيقة (الزمن الفعلي)
                        </button>
                      </div>
                    </div>

                  </div>
                </div>

              </div>

              {/* Action controller triggers (Matches Image 5 black trigger button) */}
              <div className="flex items-center justify-between gap-4" id="intro-controllers">
                <button
                  id="btn-cancel-exam"
                  onClick={() => setCurrentView('dashboard')}
                  className="px-6 py-3.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-extrabold text-sm rounded-2xl transition-all active:scale-95 text-center flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4 h-4" />
                  <span>العودة للوحة التحكم</span>
                </button>

                <button
                  id="btn-start-exam-final"
                  onClick={startComprehensiveExam}
                  className="px-8 py-3.5 bg-slate-950 hover:bg-slate-905 text-white font-black text-sm rounded-2xl transition-all shadow-lg active:scale-95 text-center flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-amber-400 fill-amber-400" />
                  <span>ابدأ تحدي الاختبار الشامل ⚡</span>
                </button>
              </div>

            </motion.div>
          )}

          {/* VIEW 5: ACTIVE CONTINUOUS MOCK COMPREHENSIVE QUIZ SYSTEM (Image 6 active exam layout) */}
          {currentView === 'comprehensive_active' && examQuestions.length > 0 && (
            <motion.div
              key="comprehensive-exam-active-view"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
              id="view-active-exam-grid-panel"
            >
              
              {/* Dynamic sticky header panel for Time Tracking index and scores */}
              <div className="bg-white border border-slate-200 rounded-3xl p-4 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm" id="active-exam-state-header">
                <div>
                  <span className="text-amber-500 font-bold uppercase text-[10px] tracking-wide block">المحاكاة الرسمية الشاملة للوزارة</span>
                  <h4 className="text-base font-extrabold text-slate-900 leading-snug">الاختبار النهائي للقدرات</h4>
                </div>

                <div className="flex items-center gap-3" id="active-header-stats">
                  {/* Dynamic running digital countdown timer */}
                  <div className="px-4 py-2 rounded-2xl bg-slate-900 text-white font-black text-base flex items-center gap-2 font-mono shadow-md shadow-slate-900/10" id="clock-countdown-timer">
                    <Timer className="w-4.5 h-4.5 text-amber-400 animate-pulse" />
                    <span>{formatExamTime(examTimeRemaining)}</span>
                  </div>

                  {/* Quantitative indicator progress tracker pill */}
                  <span className="px-3.5 py-2.5 rounded-2xl bg-emerald-50 text-emerald-800 text-xs font-black block" id="active-solved-counter">
                    تم الحل: {Object.keys(examUserAnswers).length} / {examQuestions.length}
                  </span>
                </div>
              </div>

              {/* Interactive jump navigations buttons area (1 to N grid with states) (Matches Image 6 grid exactly) */}
              <div className="bg-white border border-slate-200 rounded-3xl p-5 space-y-3 shadow-xs" id="navigation-indexes-grid-container">
                <span className="text-slate-400 font-bold text-xs uppercase block tracking-wider text-right font-sans">
                  فهرس التنقل السريع للأسئلة الشاملة (اضغط على أي رقم للانتقال فورا):
                </span>

                <div className="flex flex-wrap items-center justify-start gap-1.5 md:gap-2 pt-2" id="nav-pannel-indexes">
                  {examQuestions.map((_, idx) => {
                    const isSolvedTemp = examUserAnswers[idx] !== undefined;
                    const isSelectedTemp = idx === currentExamIndex;

                    let btnClassStyle = 'border-slate-200 text-slate-650 bg-white hover:bg-slate-50';

                    if (isSelectedTemp) {
                      // active current selected index
                      btnClassStyle = 'border-slate-950 text-white bg-slate-950 ring-4 ring-slate-950/20';
                    } else if (isSolvedTemp) {
                      // solved item color state (Teal color)
                      btnClassStyle = 'border-emerald-200 text-emerald-850 bg-emerald-50 hover:bg-emerald-100';
                    }

                    return (
                      <button
                        key={idx}
                        id={`exam-nav-index-${idx}`}
                        onClick={() => setCurrentExamIndex(idx)}
                        className={`w-9 h-9 text-xs font-mono font-black rounded-lg border flex items-center justify-center transition-all ${btnClassStyle}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legends explanation below navigation grids */}
                <div className="flex flex-wrap items-center justify-start gap-6 text-[10.5px] font-bold text-slate-400 border-t border-slate-50 pt-3" id="navigation-legends">
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> سؤال تم حله</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-300" /> لم يُحل بعد</span>
                  <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-slate-900" /> السؤال الحالي</span>
                </div>
              </div>

              {/* Main Active question contents with options selection */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 shadow-xs" id="active-exam-question-card">
                
                {/* Header elements: Material designation tag ribbon and status */}
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 border-b border-slate-100 pb-3" id="active-exam-question-top">
                  <span className="px-2.5 py-1 rounded bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider" id="topic-tag font-sans">
                    {examQuestions[currentExamIndex]?.section === 'quantitative' ? 'مادة كمي - ' : 'مادة لفظي - '} 
                    {examQuestions[currentExamIndex]?.category}
                  </span>
                  <span>سؤال {currentExamIndex + 1} من {examQuestions.length}</span>
                </div>

                {/* Body Question Header Text */}
                <h3 className="text-lg md:text-xl font-bold text-slate-900 leading-snug">
                  {examQuestions[currentExamIndex]?.questionText}
                </h3>

                {/* Questions choices grid list (No immediate corrections in Comprehensive test to mock actual settings) */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2" id="exam-choices-grid">
                  {examQuestions[currentExamIndex]?.options.map((option) => {
                    const chosenKey = examUserAnswers[currentExamIndex];
                    const isSelectedChoice = chosenKey === option.key;

                    let optionLayoutClass = 'border-slate-200 hover:bg-slate-50/50';
                    let badgeColorClass = 'bg-slate-100 text-slate-600 border border-slate-200';

                    if (isSelectedChoice) {
                      optionLayoutClass = 'border-slate-900 bg-slate-900/5 ring-2 ring-slate-900/10';
                      badgeColorClass = 'bg-slate-900 text-white border border-slate-950';
                    }

                    return (
                      <div
                        key={option.key}
                        onClick={() => selectExamOption(examQuestions[currentExamIndex].id, option.key)}
                        className={`p-4 rounded-xl border flex items-center justify-between gap-4 cursor-pointer transition-all duration-150 ${optionLayoutClass}`}
                        id={`exam-option-${option.key}`}
                      >
                        <div className="flex items-center gap-3" id="opt-elements">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-sm shrink-0 ${badgeColorClass}`}>
                            {option.key}
                          </div>
                          <span className="text-sm font-bold text-slate-800 leading-relaxed">{option.text}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Navigation actions bar (Prev, Submit Exam, Next) */}
                <div className="border-t border-slate-100 pt-6 flex items-center justify-between md:gap-4 flex-col sm:flex-row gap-4" id="exam-navigation-footer-actions">
                  <button
                    id="exam-prev-btn"
                    onClick={() => setCurrentExamIndex(prev => Math.max(0, prev - 1))}
                    disabled={currentExamIndex === 0}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 bg-white hover:bg-slate-50 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:pointer-events-none active:scale-95"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>السابق</span>
                  </button>

                  <button
                    id="exam-trigger-finish"
                    onClick={submitExamPaper}
                    className="w-full sm:w-auto px-6 py-2.5 text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 font-extrabold text-xs rounded-xl transition-all shadow-sm active:scale-95 text-center flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <span>إنهاء الاختبار وتسليم الورقة</span>
                  </button>

                  <button
                    id="exam-next-btn"
                    onClick={() => setCurrentExamIndex(prev => Math.min(examQuestions.length - 1, prev + 1))}
                    disabled={currentExamIndex === examQuestions.length - 1}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 text-slate-705 bg-white hover:bg-slate-50 font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all disabled:opacity-40 disabled:pointer-events-none active:scale-95"
                  >
                    <span>التالي</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>

              </div>

              {/* Reset layout cancel option at the very bottom (Matches Image 6) */}
              <div className="text-center pt-2" id="exam-cancel-flow">
                <button
                  id="exam-abort-button"
                  onClick={cancelComprehensiveExam}
                  className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-rose-500 transition-all flex items-center gap-1 mx-auto cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>إلغاء هذا الاختبار بالكامل والرجوع للرئيسية</span>
                </button>
              </div>

            </motion.div>
          )}

          {/* VIEW 6: COMPREHENSIVE EXAM SCORE RESULTS CARD */}
          {currentView === 'comprehensive_results' && examReport && (
            <motion.div
              key="comprehensive-exam-results-view"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="max-w-4xl mx-auto space-y-6"
              id="view-results-dashboard-panel"
            >
              {/* Grand congratulations panel */}
              <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 space-y-6 text-center shadow-sm relative overflow-hidden" id="results-grand-card">
                
                {/* Gold cup badge glow decorative element */}
                <div className="mx-auto w-24 h-24 bg-amber-100 rounded-full flex items-center justify-center text-amber-500 shadow-md shadow-amber-250/20 mb-2">
                  <Award className="w-12 h-12" />
                </div>

                <div className="space-y-2" id="congrats-headers font-sans font-normal">
                  <span className="text-xs font-black uppercase text-slate-400 block tracking-widest leading-relaxed">نتائج أعمال ومحاكاة التقييم الختامي للقدرات</span>
                  <h2 className="text-2xl md:text-3xl font-black text-slate-900">لقد أكملت معركة الاستحقاق بنجاح! 🎉</h2>
                  
                  {/* Dynamic Custom Academic counseling message */}
                  <div className="pt-2" id="academic-counseling-block">
                    {examReport.scorePercent >= 90 ? (
                      <span className="px-4 py-2 rounded-xl bg-emerald-50 text-emerald-800 text-xs md:text-sm font-bold inline-block">
                        🏆 رائع ومبهر جداً! درجتك تفوق الـ 90%، هذا يضعك باستحقاق واقتدار فائق ضمن نخبة الطلاب ومؤسسي جامعات النخبة!
                      </span>
                    ) : examReport.scorePercent >= 75 ? (
                      <span className="px-4 py-2 rounded-xl bg-blue-50 text-blue-800 text-xs md:text-sm font-bold inline-block">
                        💪 أداء واعد ومتميز! أحرزت نسبة جيدة جداً، مع قليل من مراجعة المفاهيم والتركيز على مفاتيح الحل السريع ستضمن الدرجة الكاملة.
                      </span>
                    ) : (
                      <span className="px-4 py-2 rounded-xl bg-amber-50 text-amber-800 text-xs md:text-sm font-bold inline-block">
                        🌱 بداية موفقة وتدريب مجهد مرغوب! اختبار القدرات يحتاج مرونة وتجميع ممارسات. عد لتلخيص المفاهيم وحاول من جديد لتذليل الصعاب.
                      </span>
                    )}
                  </div>
                </div>

                {/* Analytical cards display for metrics counts */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4" id="results-analytical-grid">
                  
                  {/* Score percent */}
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-2xl space-y-1 text-center font-sans tracking-tight" id="res-score">
                    <span className="text-slate-450 text-xs font-bold block">معدل الإنجاز</span>
                    <strong className="text-2xl font-black text-slate-900">{examReport.scorePercent}%</strong>
                  </div>

                  {/* Solved correct quantity */}
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-2xl space-y-1 text-center font-sans tracking-tight" id="res-corrects">
                    <span className="text-slate-450 text-xs font-bold block">الإجابات الصحيحة</span>
                    <strong className="text-2xl font-black text-emerald-600">{examReport.correctCount} / {examReport.totalCount}</strong>
                  </div>

                  {/* Untouched count or missed */}
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-2xl space-y-1 text-center font-sans tracking-tight" id="res-wrongs">
                    <span className="text-slate-450 text-xs font-bold block">الأخطاء والهفوات</span>
                    <strong className="text-2xl font-black text-rose-600">{examReport.totalCount - examReport.correctCount}</strong>
                  </div>

                  {/* Time consumed inside simulation */}
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-2xl space-y-1 text-center font-sans tracking-tight" id="res-time">
                    <span className="text-slate-450 text-xs font-bold block">الوقت المستهلك</span>
                    <strong className="text-2xl font-black text-slate-900">{Math.floor(examReport.timeSpentSeconds / 60)} دقيقة</strong>
                  </div>

                </div>

                {/* Subheading list explaining results questions by items */}
                <div className="border-t border-slate-150 pt-6 space-y-4 text-right" id="results-breakdown-subpannel">
                  <h4 className="font-extrabold text-slate-800 text-base leading-relaxed flex items-center gap-2">
                    <Star className="text-amber-500 fill-amber-500 w-5 h-5" />
                    <span>تفصيل مراجعتك وتفنيد الإجابات بالكامل:</span>
                  </h4>

                  <div className="space-y-4 max-h-[350px] overflow-y-auto pr-2 scrollbar-thin" id="results-answers-scrollpane">
                    {examReport.answersLog.map((log, logIdx) => (
                      <div 
                        key={logIdx} 
                        className={`p-4 rounded-2xl border text-right space-y-3 transition-colors ${
                          log.isCorrect ? 'bg-emerald-50/20 border-emerald-150' : 'bg-rose-50/20 border-rose-150'
                        }`}
                        id={`result-item-card-${logIdx}`}
                      >
                        {/* Upper tracking info */}
                        <div className="flex items-center justify-between text-xs font-bold text-slate-400" id="result-item-card-top font-mono">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[9.5px]">سؤال رقم {logIdx + 1} ({log.question.category})</span>
                          {/* Success or warning indicators */}
                          <span className={log.isCorrect ? 'text-emerald-700 font-extrabold flex items-center gap-1' : 'text-rose-700 font-extrabold flex items-center gap-1'}>
                            {log.isCorrect ? <Check className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                            {log.isCorrect ? 'إجابة صحيحة' : 'إجابة خاطئة'}
                          </span>
                        </div>

                        {/* Question Text */}
                        <p className="text-sm font-extrabold text-slate-900 leading-relaxed font-sans">{log.question.questionText}</p>

                        {/* Option choices values */}
                        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-650" id="result-choices-values font-mono">
                          <span>إجابتك: <strong className={log.isCorrect ? 'text-emerald-700 font-extrabold' : 'text-rose-700 font-extrabold'}>{log.chosenKey || 'غير محدد'}</strong></span>
                          <span>الإجابة الأصح والمثبتة: <strong className="text-emerald-700 font-extrabold">{log.question.correctAnswer}</strong></span>
                        </div>

                        {/* Expanding accordion scientific summary */}
                        <div className="bg-white/85 p-3 rounded-xl border border-slate-150/60 text-xs text-slate-500 leading-relaxed font-normal whitespace-pre-line" id="result-explanation">
                          <span className="font-extrabold text-slate-800 block mb-1">💡 تفسير علمي وشرح:</span>
                          {log.question.explanation}
                        </div>
                      </div>
                    ))}
                  </div>

                </div>

              </div>

              {/* Back to Home layout control triggers */}
              <div className="flex justify-center" id="results-footer-triggers">
                <button
                  id="btn-back-to-home-from-results"
                  onClick={() => setCurrentView('dashboard')}
                  className="px-8 py-3.5 bg-slate-950 hover:bg-slate-900 text-white font-extrabold text-sm rounded-2xl transition-all shadow-md active:scale-95 text-center flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-4.5 h-4.5" />
                  <span>الرجوع للوحة التحكم وذاكرة المنصة</span>
                </button>
              </div>

            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* 25. SUPABASE & VERCEL INTEGRATION MODAL */}
      <AnimatePresence>
        {showSupabaseConfigModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-950/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs"
            style={{ direction: 'rtl' }}
            id="supabase-settings-modal-backdrop"
          >
            <motion.div
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-3xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col shadow-2xl border border-slate-100"
              id="supabase-settings-modal-content"
            >
              {/* Header */}
              <div className="p-6 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
                    <Cloud className="w-5.5 h-5.5 text-indigo-150" />
                  </div>
                  <div className="text-right">
                    <h3 className="font-extrabold text-lg leading-tight">شريكك السحابي: Supabase & Vercel</h3>
                    <p className="text-xs text-indigo-200 mt-1">الدليل التقني الكامل لتشغيل وحفظ البيانات سحابياً بالكامل</p>
                  </div>
                </div>
                <button
                  id="close-instruction-modal-btn"
                  onClick={() => setShowSupabaseConfigModal(false)}
                  className="w-8 h-8 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-350 flex items-center justify-center transition-all text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>

              {/* Scrollable instructions panel */}
              <div className="p-6 overflow-y-auto space-y-6 text-right text-slate-650 flex-1 scrollbar-thin">
                
                {/* Intro warning banner (Matches pure UI design excellence) */}
                <div className="bg-gradient-to-r from-indigo-50 to-indigo-100/50 border border-indigo-100 rounded-2xl p-5 flex gap-4 text-indigo-900 text-xs md:text-sm shadow-sm" id="intro-cloud-box">
                  <Info className="w-5.5 h-5.5 text-indigo-600 shrink-0 mt-0.5" />
                  <div className="space-y-1.5 flex-1">
                    <strong className="font-black text-sm block text-indigo-950">مستودع سحابي تفاعلي وبدون تكلفة!</strong>
                    <p className="leading-relaxed">
                      عند تمكين Supabase، لن يقتصر التطبيق على الذاكرة المحلية لمتصفحك فقط؛ بل سيقوم بحفظ تقدم حل التدريبات، وسجل الدرجات التفصيلية، وأكثر بطاقات الاستذكار حفظاً بشكل مستمر وآمن وتلقائي تماماً.
                    </p>
                  </div>
                </div>

                {/* Sub-grid with Supabase instructions */}
                <div className="space-y-4">
                  <h4 className="font-black text-slate-800 text-base border-b border-slate-100 pb-2.5 flex items-center gap-2">
                    <Database className="w-5 h-5 text-indigo-600" />
                    <span>الخطوة الأولى: إعداد قاعدة بيانات Supabase (ثوانٍ معدودة)</span>
                  </h4>

                  <ul className="list-decimal list-inside space-y-2.5 text-xs text-slate-600 pr-1">
                    <li>قم بالتسجيل في موقع <a href="https://supabase.com" target="_blank" rel="noreferrer" className="text-indigo-650 font-bold hover:underline">Supabase.com</a> مجاناً وأنشئ مشروعاً تالياً كنسخة جديدة.</li>
                    <li>من القائمة الجانبية داخل المشروع، انتقل إلى الـ <strong>SQL Editor</strong>.</li>
                    <li>اضغط على زر <strong>New Query</strong>، ثم قم بنسخ التعليمات البرمجية أدناه ولصقها لإنشاء الجداول اللازمة فوراً، ثم اضغط على <strong>Run</strong>:</li>
                  </ul>

                  {/* SQL Box with Copy Button */}
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 text-slate-300 text-left font-mono text-[11px] p-4 group">
                    <div className="absolute top-2 right-2 z-10">
                      <button
                        id="modal-copy-sql-btn"
                        onClick={() => {
                          navigator.clipboard.writeText(SUPABASE_SETUP_SQL);
                          setCopiedSql(true);
                          setTimeout(() => setCopiedSql(false), 2000);
                        }}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-indigo-600 active:scale-95 text-white font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-[10px]"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedSql ? 'تم النسخ بنجاح! ✓' : 'نسخ كود SQL كامل'}</span>
                      </button>
                    </div>
                    <pre className="overflow-x-auto pt-8 max-h-[160px] scrollbar-thin rounded-lg">
                      {SUPABASE_SETUP_SQL}
                    </pre>
                  </div>

                  <ul className="list-decimal list-inside space-y-2.5 text-xs text-slate-600 pr-1 pt-1" start={4}>
                    <li>انتقل بعد ذلك إلى <strong>Project Settings</strong> (ترس الإعدادات) ثم إلى صفحة الـ <strong>API</strong>.</li>
                    <li>برجاء نسخ المتغيرين: <strong>Project URL</strong> ومفتاح <strong>anon (public) key</strong>.</li>
                    <li>قم بإدراج تلك القيم داخل إعدادات موقعك أو داخل ملف المتغيرات المحلي (.env):
                      <div className="bg-slate-900 border border-slate-800 p-3 text-[10.5px] rounded-xl font-mono text-left text-emerald-400 mt-2.5 leading-relaxed">
                        VITE_SUPABASE_URL=رابط_مشروع_supabse_الخاص_بك<br/>
                        VITE_SUPABASE_ANON_KEY=مفتاح_anon_key_الخاص_بك
                      </div>
                    </li>
                  </ul>
                </div>

                {/* Vercel instructions */}
                <div className="space-y-4 pt-4 border-t border-slate-150">
                  <h4 className="font-black text-slate-800 text-base border-b border-slate-100 pb-2.5 flex items-center gap-2">
                    <Cloud className="w-5 h-5 text-indigo-600" />
                    <span>الخطوة الثانية: الرفع والتدشين على Vercel السحابي</span>
                  </h4>

                  <p className="text-xs text-slate-600 leading-relaxed">
                    عملنا على تضمين ملف التهيئة القياسي <strong className="font-mono text-indigo-600">vercel.json</strong> في جذر مشروعك لتجنب خطأ الـ 404 عند تحديث الصفحات والذي يحدث بكثرة مع تطبيقات Vite SPAs.
                  </p>

                  <ul className="list-decimal list-inside space-y-2.5 text-xs text-slate-600 pr-1">
                    <li>قم بتسجيل الدخول في <a href="https://vercel.com" target="_blank" rel="noreferrer" className="text-indigo-650 font-bold hover:underline">Vercel.com</a> مستخدماً حساب GitHub الخاص بك.</li>
                    <li>اضغط على <strong>Add New Project</strong>، ثم قم باختيار أو استيراد هذا المستودع.</li>
                    <li>قم بفتح قائمة <strong>Environment Variables</strong> في صفحة الإعدادات والصق قيم Supabase التي حفظتها سابقاً:
                      <ul className="list-disc list-inside mr-4 mt-1 text-[11px] text-slate-500 font-mono">
                        <li>VITE_SUPABASE_URL</li>
                        <li>VITE_SUPABASE_ANON_KEY</li>
                      </ul>
                    </li>
                    <li>اضغط على زر <strong>Deploy</strong>، وسيتولى Vercel الباقي بنجاح مفرط!</li>
                  </ul>
                </div>

              </div>

              {/* Footer action bar */}
              <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
                <button
                  id="modal-fahm-ok-btn"
                  onClick={() => setShowSupabaseConfigModal(false)}
                  className="px-6 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs md:text-sm rounded-xl transition-all cursor-pointer"
                >
                  فهمت الإرشادات وتحمست للتجربة! 👍
                </button>
              </div>

            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FOOTER METADATA DETAILS (humble and useful, no telemetries) */}
      <footer className="w-full bg-white border-t border-slate-200 py-6 mt-12 text-center text-slate-400 text-xs font-semibold" id="app-footer-brand">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans">
          <span>منصة جدارة للقدرات • تجميعات وتسريبات ١٤٥ - ١٤٦هـ</span>
          <span>جميع الحقوق محفوظة للمستشار الدراسي الذكي © 2026</span>
        </div>
      </footer>

    </div>
  );
}
