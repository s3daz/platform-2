import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Brain, 
  Mail, 
  Lock, 
  User, 
  ChevronRight, 
  Sparkles, 
  CheckCircle2, 
  ShieldCheck, 
  Target,
  ArrowRight,
  Eye,
  EyeOff
} from 'lucide-react';
import { isSupabaseConfigured, saveStudentProfile, fetchStudentProfile, signUpStudent, signInStudent } from '../lib/supabaseClient';

interface AuthPageProps {
  isDarkMode: boolean;
  initialTab?: 'login' | 'register';
  onAuthSuccess: (user: { name: string; email: string; targetScore?: string }) => void;
  onBackToHome: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({ 
  isDarkMode, 
  initialTab = 'login', 
  onAuthSuccess,
  onBackToHome
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'register'>(initialTab);
  
  // Login States
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [isLogginIn, setIsLoggingIn] = useState(false);

  // Register States
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regTargetScore, setRegTargetScore] = useState('+95 (تفوق وتميز)');
  const [regAgreed, setRegAgreed] = useState(true);
  const [regError, setRegError] = useState('');
  const [isRegistering, setIsRegistering] = useState(false);
  const [regSuccessMessage, setRegSuccessMessage] = useState<string | null>(null);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!loginEmail || !loginPassword) {
      setLoginError('يرجى تعبئة كافة الحقول بشكل صحيح.');
      return;
    }

    setIsLoggingIn(true);
    
    try {
      if (isSupabaseConfigured()) {
        const result = await signInStudent(loginEmail, loginPassword);
        setIsLoggingIn(false);
        if (result.success && result.user) {
          onAuthSuccess(result.user);
        } else {
          setLoginError(result.error || 'عذراً، فشل تسجيل الدخول. يرجى التحقق من صحة البريد وكلمة المرور.');
        }
      } else {
        setTimeout(() => {
          setIsLoggingIn(false);
          onAuthSuccess({
            name: loginEmail.split('@')[0] || 'طالب متميز',
            email: loginEmail,
            targetScore: '+95 (تفوق وتميز)'
          });
        }, 800);
      }
    } catch (err: any) {
      console.error("Supabase login auth error:", err);
      setIsLoggingIn(false);
      setLoginError('حدث خطأ غير متوقع أثناء الاتصال بخادم تسجيل الدخول.');
    }
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError('');

    if (!regName || !regEmail || !regPassword) {
      setRegError('يرجى ملء جميع الحقول المطلوبة لإنشاء الحساب.');
      return;
    }

    if (regPassword.length < 6) {
      setRegError('يجب أن تكون كلمة المرور مكونة من 6 خانات على الأقل لضمان الأمن.');
      return;
    }

    if (!regAgreed) {
      setRegError('يرجى الموافقة على شروط استخدام المنصة لتفعيل حسابك.');
      return;
    }

    setIsRegistering(true);

    try {
      if (isSupabaseConfigured()) {
        const result = await signUpStudent({
          name: regName,
          email: regEmail,
          password: regPassword,
          targetScore: regTargetScore
        });
        
        setIsRegistering(false);
        
        if (result.success) {
          if (result.sessionMessage) {
            setRegSuccessMessage(result.sessionMessage);
          } else if (result.user) {
            onAuthSuccess(result.user);
          }
        } else {
          setRegError(result.error || 'فشل تسجيل الحساب، الرجاء المحاولة مجدداً.');
        }
      } else {
        setTimeout(() => {
          setIsRegistering(false);
          onAuthSuccess({
            name: regName,
            email: regEmail,
            targetScore: regTargetScore
          });
        }, 800);
      }
    } catch (err: any) {
      console.error("Supabase register error:", err);
      setIsRegistering(false);
      setRegError('حدث خطأ غير متوقع أثناء الاتصال بخادم إنشاء الحساب.');
    }
  };

  // Preset demo account for extremely smooth evaluation
  const triggerDemoAccount = async () => {
    const demoUser = {
      name: 'سعد الزهراني',
      email: 'saad.alzhrani.9880@gmail.com',
      targetScore: 'درجة كاملة 100%'
    };
    try {
      if (isSupabaseConfigured()) {
        await saveStudentProfile(demoUser);
      }
    } catch (err) {
      console.error(err);
    }
    onAuthSuccess(demoUser);
  };

  return (
    <div className="w-full max-w-md mx-auto py-8 px-2 text-right font-sans" style={{ direction: 'rtl' }}>
      
      {/* Return back home CTA */}
      <button
        onClick={onBackToHome}
        className="mb-6 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة للواجهة الرئيسية للزوار</span>
      </button>

      {/* Main card panel */}
      <div className={`border rounded-3xl overflow-hidden shadow-2xl transition-all ${
        isDarkMode 
          ? 'bg-slate-900/80 border-slate-800' 
          : 'bg-white border-slate-200'
      }`}>
        
        {/* Banner header of card */}
        <div className="bg-gradient-to-l from-emerald-800 to-teal-900 text-white p-6 text-center space-y-2 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-700 rounded-full blur-2xl opacity-50" />
          <Brain className="w-8 h-8 mx-auto text-emerald-300 animate-bounce-slow" />
          <h2 className="text-lg font-black">أكاديمية الاستعداد للقدرات</h2>
          <p className="text-[11px] text-emerald-100 font-medium">سجل حسابك مجاناً لتسجيل وحفظ تقدمك التدريبي</p>
        </div>

        {/* Auth tabs selector */}
        <div className="flex border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={() => {
              setActiveTab('login');
              setLoginError('');
            }}
            className={`w-1/2 py-3.5 text-xs font-black transition-colors ${
              activeTab === 'login'
                ? 'border-b-2 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            تسجيل الدخول
          </button>
          
          <button
            onClick={() => {
              setActiveTab('register');
              setRegError('');
            }}
            className={`w-1/2 py-3.5 text-xs font-black transition-colors ${
              activeTab === 'register'
                ? 'border-b-2 border-emerald-500 text-emerald-600 dark:text-emerald-400'
                : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            إنشاء حساب جديد
          </button>
        </div>

        {/* Content switch */}
        <div className="p-6">
          {regSuccessMessage ? (
            <div className="text-center space-y-5 py-4 font-sans">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30">
                <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400 animate-pulse" />
              </div>
              <div className="space-y-2">
                <h3 className="text-sm font-black text-slate-800 dark:text-white">تفقد بريدك الإلكتروني 📥</h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed px-2 font-semibold">
                  {regSuccessMessage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRegSuccessMessage(null);
                  setActiveTab('login');
                }}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs shadow-md shadow-emerald-950/20 transition-all cursor-pointer"
              >
                الذهاب لصفحة تسجيل الدخول 🔐
              </button>
            </div>
          ) : activeTab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {loginError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-[11px] font-bold">
                  {loginError}
                </div>
              )}

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">البريد الإلكتروني</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={loginEmail}
                    onChange={(e) => setLoginEmail(e.target.value)}
                    placeholder="example@gmail.com"
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">كلمة المرور</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showLoginPassword ? "text" : "password"}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="••••••••"
                    className={`w-full pr-10 pl-10 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword(!showLoginPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-650 cursor-pointer"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isLogginIn}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/20 active:scale-98 hover:scale-102 transition-all cursor-pointer"
              >
                {isLogginIn ? (
                  <span>جاري تسجيل الدخول...⏳</span>
                ) : (
                  <>
                    <span>تسجيل الدخول الآن 🔐</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <form onSubmit={handleRegisterSubmit} className="space-y-4">
              {regError && (
                <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-[11px] font-bold">
                  {regError}
                </div>
              )}

              {/* Name */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">الاسم الحقيقي أو المستعار</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => setRegName(e.target.value)}
                    placeholder="مثال: عبدالرحمن المالكي"
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Email */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">البريد الإلكتروني</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <Mail className="w-4 h-4" />
                  </span>
                  <input
                    type="email"
                    required
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    placeholder="student@example.com"
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                </div>
              </div>

              {/* Password */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">كلمة المرور الآمنة</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    type={showRegPassword ? "text" : "password"}
                    required
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    placeholder="٦ أحرف أو أرقام على الأقل"
                    className={`w-full pr-10 pl-10 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowRegPassword(!showRegPassword)}
                    className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400 hover:text-slate-650 cursor-pointer"
                  >
                    {showRegPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Target score select */}
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-500 block">الدرجة المستهدفة في قياس</label>
                <div className="relative">
                  <span className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 pointer-events-none">
                    <Target className="w-4 h-4" />
                  </span>
                  <select
                    value={regTargetScore}
                    onChange={(e) => setRegTargetScore(e.target.value)}
                    className={`w-full pr-10 pl-4 py-2.5 rounded-xl text-xs border focus:outline-hidden focus:border-emerald-500 ${
                      isDarkMode 
                        ? 'bg-slate-950 border-slate-800 text-white' 
                        : 'bg-slate-50 border-slate-200 text-slate-900'
                    }`}
                  >
                    <option>درجة كاملة 100% (مثالي)</option>
                    <option>+95 (تفوق وتميز شديد)</option>
                    <option>+90 (قبول في أرقى التخصصات)</option>
                    <option>+85 (مستوى مرتفع وآمن)</option>
                  </select>
                </div>
              </div>

              {/* Agree checkbox */}
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="reg-agreed-checkbox"
                  checked={regAgreed}
                  onChange={(e) => setRegAgreed(e.target.checked)}
                  className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500 h-3.5 w-3.5 focus:ring-offset-0"
                />
                <label htmlFor="reg-agreed-checkbox" className="text-[10px] text-slate-500 font-bold select-none cursor-pointer">
                  أوافق على سياسة الاستخدام والأمان وحفظ بيانات التقدم الخاصة بي.
                </label>
              </div>

              {/* Submit button */}
              <button
                type="submit"
                disabled={isRegistering}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black rounded-xl text-xs flex items-center justify-center gap-1.5 shadow-md shadow-emerald-950/20 active:scale-98 hover:scale-102 transition-all cursor-pointer"
              >
                {isRegistering ? (
                  <span>جاري بناء حقيبتك التعليمية...🛠️</span>
                ) : (
                  <>
                    <span>إنشاء حساب والبدء فوراً ✨</span>
                  </>
                )}
              </button>
            </form>
          )}
        </div>

      </div>

    </div>
  );
};
