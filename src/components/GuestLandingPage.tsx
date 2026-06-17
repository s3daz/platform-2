import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, 
  Calculator, 
  BookOpen, 
  Trophy, 
  Zap, 
  Sparkles, 
  CheckCircle2, 
  XCircle,
  Users, 
  ShieldCheck, 
  ArrowLeft, 
  ArrowRight,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  MessageSquare
} from 'lucide-react';
import { QudratConcepts } from '../data/qudratData';

interface GuestLandingPageProps {
  isDarkMode: boolean;
  onNavigateToAuth: (tab: 'login' | 'register') => void;
}

export const GuestLandingPage: React.FC<GuestLandingPageProps> = ({ 
  isDarkMode, 
  onNavigateToAuth 
}) => {
  const [activeAccordion, setActiveAccordion] = useState<number | null>(null);
  
  // Sample question state
  const [selectedSampleOption, setSelectedSampleOption] = useState<string | null>(null);
  const [showSampleExplanation, setShowSampleExplanation] = useState(false);

  const stats = [
    { label: "تجميعات محدثة", val: "1445 - 1447", desc: "أحدث التسريبات والأسئلة" },
    { label: "أسئلة مجهزة للتدرب", val: "+500 سؤال", desc: "محاكاة كاملة لمعيار قياس" },
    { label: "معدل تحقيق الأهداف", val: "+95 درجة", desc: "لأكثر من 88% من المشتركين" },
    { label: "دروس تأسيسية شاملة", val: "100%", desc: "تغطية كاملة للكمي واللفظي" }
  ];

  const testimonialUsers = [
    { name: "عبدالرحمن الشمري", score: "98/100", comment: "المنصة كانت كنز حقيقي! مفاتيح الحل السريع في كمي 'باب Zero' وفرت علي نصف وقت حل المسائل الحسابية." },
    { name: "سارة الغامدي", score: "97/100", comment: "أكثر ما أعجبني هو التناظر والارتباط اللفظي مع تفسير المعلم الإلكتروني، حققت حلمي في جامعة الملك سعود." },
    { name: "فيصل العتيبي", score: "99/100", comment: "الاختبار الشامل المكون من 120 سؤال يعطيك رهبة وضباط الوقت الفعلي لقياس، ممتاز جداً وأنصح به." }
  ];

  const sampleQuestion = {
    questionText: "تصافح 8 أشخاص في قاعة اجتماع مرة واحدة فقط لكل منهما، فما عدد المصافحات الإجمالي؟ (سؤال متكرر للغاية في قياس)",
    options: [
      { key: "أ", text: "28 مصافحة" },
      { key: "ب", text: "56 مصافحة" },
      { key: "ج", text: "16 مصافحة" },
      { key: "د", text: "32 مصافحة" }
    ],
    correctAnswer: "أ",
    explanation: "قانون المصافحات الشهير هو: [ ن × (ن - ١) ] ÷ ٢. بالتعويض عن ن بـ 8 أشخاص: [ 8 × 7 ] ÷ 2 = 56 ÷ 2 = 28 مصافحة. الجواب الصحيح هو (أ)."
  };

  return (
    <div className="w-full space-y-16 py-4 px-1 text-right font-sans" style={{ direction: 'rtl' }}>
      
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden rounded-3xl bg-linear-to-b from-emerald-850 to-teal-950 text-white p-8 md:p-14 shadow-2xl border border-emerald-800/40">
        <div className="absolute top-0 left-0 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl -ml-20 -mt-20 pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-teal-600/10 rounded-full blur-3xl -mr-20 -mb-20 pointer-events-none" />
        
        <div className="relative z-10 max-w-4xl mx-auto text-center space-y-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-700/60 text-emerald-300 text-xs font-black shadow-inner"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300 animate-spin-slow" />
            منصة الاستعداد والتحضير الأقوى لاختبار قياس 🇸🇦
          </motion.div>

          <motion.h1 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-3xl md:text-5xl font-black leading-tight tracking-tight"
          >
            اضمن درجتك الكاملة وحلّق فوق <span className="bg-linear-to-r from-amber-400 to-amber-300 bg-clip-text text-transparent underline decoration-amber-450">حاجز الـ +٩٥</span> في القدرات 🏆
          </motion.h1>

          <motion.p 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="text-emerald-100 text-sm md:text-lg max-w-2xl mx-auto leading-relaxed"
          >
            منصّتنا التعليمية الشاملة للقسمين <strong className="text-amber-300">الكمي (الرياضيات)</strong> و<strong className="text-amber-300">اللفظي (اللغة العربية)</strong> تمنحك تجميعات عامة، محاكاة حقيقية، وبطاقات استذكار تكرارية مع تحكم ذكي وتفسيرات تفصيلية فورية لكل سؤال.
          </motion.p>

          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="pt-6 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <button
              onClick={() => onNavigateToAuth('register')}
              className="w-full sm:w-auto px-8 py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20 hover:scale-102 active:scale-98 transition-all cursor-pointer text-sm md:text-base"
            >
              <Zap className="w-5 h-5 fill-slate-950 text-slate-950" />
              <span>ابدأ التأسيس مجاناً الآن</span>
              <ArrowLeft className="w-5 h-5" />
            </button>
            
            <button
              onClick={() => onNavigateToAuth('login')}
              className="w-full sm:w-auto px-8 py-4 bg-linear-to-r from-white/10 to-white/5 hover:from-white/15 hover:to-white/10 border border-white/15 text-white font-bold rounded-2xl flex items-center justify-center gap-2 hover:scale-102 active:scale-98 transition-all cursor-pointer text-sm md:text-base"
            >
              <span>تسجيل الدخول</span>
            </button>
          </motion.div>
        </div>
      </section>

      {/* 2. STATS BANNER */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6" id="landing-stats">
        {stats.map((st, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: i * 0.1 }}
            className={`p-6 rounded-2xl border text-center space-y-2 shadow-xs ${
              isDarkMode 
                ? 'bg-slate-900/60 border-slate-800' 
                : 'bg-white border-slate-200'
            }`}
          >
            <span className="text-xs text-slate-500 dark:text-slate-400 font-bold block">{st.label}</span>
            <div className="text-2xl md:text-3xl font-black text-emerald-600 dark:text-emerald-400">{st.val}</div>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 font-medium">{st.desc}</p>
          </motion.div>
        ))}
      </section>

      {/* 3. PLATFORM SECTIONS OVERVIEW (COMBO GRAPHICS) */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className={`text-2xl md:text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            تجهيز مكثف ومدروس لجميع جوانب اختبار قياس 🧠
          </h2>
          <p className="text-slate-400 dark:text-slate-400 text-xs md:text-sm max-w-xl mx-auto">
            لقد صممنا المحتوى بالاعتماد على التجميعات الرسمية لنضمن تطابقاً تاما مع طبيعة وفنيات أسئلة قياس الفعلية.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Quantitative Card Preview */}
          <div className={`p-6 md:p-8 rounded-3xl border space-y-4 shadow-sm relative overflow-hidden transition-all hover:border-emerald-500/30 ${
            isDarkMode ? 'bg-[#0b1620] border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-emerald-550/10 border border-emerald-500/20 text-emerald-555 flex items-center justify-center mb-2">
              <Calculator className="w-6 h-6 text-emerald-500" />
            </div>
            <h3 className={`text-lg md:text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              القسم الكمي (تمارين ومهارات رياضية)
            </h3>
            <p className="text-slate-400 dark:text-slate-450 text-xs md:text-sm leading-relaxed">
              نوفر لك ركائز رياضية هامة تبدأ من <strong>باب Zero</strong> لتعويض الضعف، متبوعة بأساسيات الأعداد العشرية، والنسب المئوية، ومسائل السرعة وحساب السعر الأصلي، والهندسة وقوانين توازي الدوائر ومساحة المظلات.
            </p>
            <ul className="grid grid-cols-2 gap-2 pt-2 text-[11px] md:text-xs text-slate-500 dark:text-slate-400 font-bold">
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> جمع وطرح الأعداد الكبيرة</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> قوانين المصافحات والأعمدة</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> حساب الربح والخسارة والتناسب</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> مساحات المضلعات والمثلثات</li>
            </ul>
          </div>

          {/* Verbal Card Preview */}
          <div className={`p-6 md:p-8 rounded-3xl border space-y-4 shadow-sm relative overflow-hidden transition-all hover:border-indigo-500/30 ${
            isDarkMode ? 'bg-[#0b1620] border-slate-800' : 'bg-white border-slate-200'
          }`}>
            <div className="w-12 h-12 rounded-2xl bg-indigo-550/10 border border-indigo-500/20 text-indigo-555 flex items-center justify-center mb-2">
              <BookOpen className="w-6 h-6 text-indigo-500" />
            </div>
            <h3 className={`text-lg md:text-xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
              القسم اللفظي (اللغة العربية والتحليل)
            </h3>
            <p className="text-slate-400 dark:text-slate-450 text-xs md:text-sm leading-relaxed">
              تصفّح شامل ومكثف لجميع أقسام الاستيعاب اللفظي، بدءاً من <strong>الارتباط والتناظر</strong>، وعنصر الخطأ السياقي، وإكمال الجمل، والتمييز بين المفردات واستيعاب المقروء عبر تجميعات محدثة بالكامل.
            </p>
            <ul className="grid grid-cols-2 gap-2 pt-2 text-[11px] md:text-xs text-slate-500 dark:text-slate-400 font-bold">
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" /> الارتباط والاختلاف</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" /> التناظر اللفظي وصيغه</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" /> الخطأ السياقي المعياري</li>
              <li className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-indigo-500 shrink-0" /> إكمال الجمل الصعبة</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 4. INTERACTIVE ACCORDION: PREVIEW THE SYLLABUS */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className={`text-2xl md:text-3xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            استعرض المفاهيم والدروس المتاحة بالمنهج 📖
          </h2>
          <p className="text-slate-400 dark:text-slate-400 text-xs md:text-sm max-w-xl mx-auto">
            تصفح الوحدات والدروس التفصيلية التي ستحصل على حق إكمالها واختبار فهمك فيها فور التسجيل.
          </p>
        </div>

        <div className="max-w-3xl mx-auto space-y-3">
          {QudratConcepts.slice(0, 4).map((unit) => {
            const isFlipped = activeAccordion === unit.id;
            return (
              <div 
                key={unit.id}
                className={`border rounded-2xl overflow-hidden transition-all ${
                  isDarkMode 
                    ? 'bg-slate-900/40 border-slate-800' 
                    : 'bg-white border-slate-200'
                }`}
              >
                <button
                  onClick={() => setActiveAccordion(isFlipped ? null : unit.id)}
                  className="w-full p-5 flex items-center justify-between text-right cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] md:text-xs font-black bg-emerald-500/10 text-emerald-500 px-2.5 py-1 rounded-full">
                      {unit.unitNumber}
                    </span>
                    <h4 className={`text-xs md:text-sm font-extrabold ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
                      {unit.title} ({unit.section === 'quantitative' ? 'كمي' : 'لفظي'})
                    </h4>
                  </div>
                  {isFlipped ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                </button>

                <AnimatePresence>
                  {isFlipped && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="border-t border-slate-100 dark:border-slate-800/80 p-5 space-y-3 bg-slate-50/40 dark:bg-slate-950/20 text-xs text-slate-500 dark:text-slate-450 leading-relaxed"
                    >
                      <p>{unit.summaryText}</p>
                      
                      <div className="space-y-1 pt-1">
                        <span className="text-[10px] uppercase font-black text-slate-400 block pb-1">الدروس المتضمنة في هذه الباب:</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] font-bold text-slate-650 dark:text-slate-400">
                          {unit.formulas.map((f, i) => (
                            <div key={i} className="flex items-center gap-1">
                              <span className="w-1.5 h-1.5 bg-emerald-505 text-emerald-450 rounded-full inline-block shrink-0">•</span>
                              <span className="truncate">{f.name}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-2">
                        <button
                          onClick={() => onNavigateToAuth('register')}
                          className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1 hover:underline cursor-pointer"
                        >
                          <span>سجل حسابك لتبدأ المذاكرة وحل اختبار هذا الباب الآن</span>
                          <ArrowLeft className="w-3 h-3" />
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>

      {/* 5. INTERACTIVE SAMPLE TEST */}
      <section className="max-w-2xl mx-auto space-y-6">
        <div className="text-center space-y-1">
          <span className="text-xs font-bold text-amber-500">تحدي ذكاء بـ 30 ثانية ⏱️</span>
          <h2 className={`text-xl md:text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            هل تستطيع حل هذا السؤال التجريبي؟
          </h2>
        </div>

        <div className={`p-6 rounded-3xl border space-y-5 transition-all ${
          isDarkMode ? 'bg-[#0f1922] border-emerald-500/10' : 'bg-white border-slate-200'
        }`}>
          <div className="space-y-3">
            <span className="px-2.5 py-1 bg-amber-500/10 text-amber-600 rounded-lg text-[10px] font-black uppercase">سؤال عينة - قوانين قياس</span>
            <p className={`text-xs md:text-sm font-black leading-relaxed ${isDarkMode ? 'text-slate-200' : 'text-slate-850'}`}>
              {sampleQuestion.questionText}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sampleQuestion.options.map((opt) => {
              const isSelected = selectedSampleOption === opt.key;
              const isCorrectOpt = opt.key === sampleQuestion.correctAnswer;
              
              let optClass = "border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-900 text-slate-800 dark:text-slate-300";
              if (selectedSampleOption) {
                if (isSelected) {
                  optClass = isCorrectOpt 
                    ? "bg-emerald-500/10 border-emerald-500 text-emerald-500" 
                    : "bg-rose-500/10 border-rose-500 text-rose-500";
                } else if (isCorrectOpt) {
                  optClass = "bg-emerald-500/10 border-emerald-500 text-emerald-500";
                }
              }

              return (
                <button
                  key={opt.key}
                  disabled={!!selectedSampleOption}
                  onClick={() => {
                    setSelectedSampleOption(opt.key);
                    setShowSampleExplanation(true);
                  }}
                  className={`p-3 rounded-xl border text-right text-xs font-bold transition-all flex items-center justify-between gap-2 cursor-pointer ${optClass}`}
                >
                  <span>{opt.key}) {opt.text}</span>
                  {selectedSampleOption && isSelected && (
                    isCorrectOpt 
                      ? <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      : <XCircle className="w-4 h-4 text-rose-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          {showSampleExplanation && (
            <motion.div 
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-emerald-500/5 border border-emerald-500/15 p-4 rounded-xl text-xs space-y-1.5 leading-relaxed text-right"
            >
              <div className="flex items-center justify-between text-emerald-500 font-extrabold text-[11px]">
                <span>💡 شرح وتوضيح المعلم الإلكتروني:</span>
                {selectedSampleOption === sampleQuestion.correctAnswer ? (
                  <span>أحسنت! إجابتك صحيحة 🌟</span>
                ) : (
                  <span>تلميح مفيد وتفصيل الحل 👇</span>
                )}
              </div>
              <p className="text-slate-650 dark:text-slate-300 font-medium">
                {sampleQuestion.explanation}
              </p>
            </motion.div>
          )}
        </div>
      </section>

      {/* 6. TESTIMONIALS */}
      <section className="space-y-6">
        <div className="text-center space-y-2">
          <h2 className={`text-xl md:text-2xl font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>
            آراء متميزة من زملائك الخريجين 🏆🎓
          </h2>
          <p className="text-slate-400 text-xs max-w-xl mx-auto">
            ممن تمكنوا من كسر رهبة الاختبار والتأهل للتخصصات التي يطمحون إليها بمعدلات خارقة.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {testimonialUsers.map((test, index) => (
            <div 
              key={index}
              className={`p-6 rounded-2xl border space-y-3 relative overflow-hidden ${
                isDarkMode 
                  ? 'bg-slate-900/40 border-slate-800' 
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex items-center justify-between">
                <h4 className={`text-xs md:text-sm font-black ${isDarkMode ? 'text-white' : 'text-slate-900'}`}>{test.name}</h4>
                <span className="px-2 py-0.5 bg-amber-500/15 text-amber-550 border border-amber-500/20 rounded-lg text-[10px] md:text-xs font-black">
                  الدرجة تحقيق: {test.score}
                </span>
              </div>
              <p className="text-slate-500 dark:text-slate-400 text-xs leading-relaxed font-semibold">
                "{test.comment}"
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. BOTTOM CTA */}
      <section className="bg-linear-to-r from-emerald-800 to-teal-900 text-white p-8 md:p-10 rounded-3xl text-center space-y-5 shadow-lg border border-emerald-700/25 relative overflow-hidden">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-80 bg-emerald-500/5 rounded-full blur-2xl" />
        
        <h2 className="text-xl md:text-2xl font-black">جاهز للتحليق في فضاء الـ +٩٥ بذكاء واقتدار؟ 🚀</h2>
        <p className="text-emerald-100 text-xs md:text-sm max-w-lg mx-auto leading-relaxed">
          سجل الآن لتصل إلى لوحة التحكم الشخصية وحفظ تقدمك وحل التمارين التفاعلية وإطلاق العنان للمعلم الإلكتروني الذكي.
        </p>

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={() => onNavigateToAuth('register')}
            className="w-full sm:w-auto px-6 py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs"
          >
            <span>أنشئ حساباً مجانياً الآن</span>
            <ArrowLeft className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => onNavigateToAuth('login')}
            className="w-full sm:w-auto px-6 py-3 bg-white/10 hover:bg-white/15 text-white font-bold rounded-xl text-xs flex items-center justify-center cursor-pointer"
          >
            <span>تسجيل دخول لحساب سابق</span>
          </button>
        </div>
      </section>

    </div>
  );
};
