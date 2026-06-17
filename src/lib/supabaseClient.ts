import { createClient } from '@supabase/supabase-js';

let supabaseUrl = (import.meta as any).env?.VITE_SUPABASE_URL || localStorage.getItem('qudrat_cached_supabase_url') || '';
let supabaseAnonKey = (import.meta as any).env?.VITE_SUPABASE_ANON_KEY || localStorage.getItem('qudrat_cached_supabase_anon_key') || '';

// Create the Supabase client if credentials exist
export let supabase = supabaseUrl && supabaseAnonKey 
  ? createClient(supabaseUrl, supabaseAnonKey) 
  : null;

/**
 * Checks if Supabase integration is currently active and configured
 */
export const isSupabaseConfigured = (): boolean => {
  return !!supabase;
};

/**
 * Dynamically updates the Supabase client at startup or login
 */
export async function initializeSupabaseConfig(): Promise<boolean> {
  try {
    const res = await fetch('/api/config');
    if (res.ok) {
      const config = await res.json();
      if (config.supabaseUrl && config.supabaseAnonKey) {
        if (config.supabaseUrl !== supabaseUrl || config.supabaseAnonKey !== supabaseAnonKey || !supabase) {
          supabaseUrl = config.supabaseUrl;
          supabaseAnonKey = config.supabaseAnonKey;
          localStorage.setItem('qudrat_cached_supabase_url', supabaseUrl);
          localStorage.setItem('qudrat_cached_supabase_anon_key', supabaseAnonKey);
          supabase = createClient(supabaseUrl, supabaseAnonKey);
          console.log("Supabase client dynamically initialized from backend variables successfully! 🚀");
        }
        return true;
      }
    }
  } catch (err) {
    console.error("Failed to dynamically fetch and initialize Supabase variables:", err);
  }
  return !!supabase;
}

/**
 * Gets or creates a unique client-side backup ID for anonymous cloud sync,
 * but prioritizes matching to the authenticated student's email to tie records.
 */
export const getOrInitSyncUserId = (): string => {
  try {
    const cached = localStorage.getItem('qudrat_auth_user');
    if (cached) {
      const user = JSON.parse(cached);
      if (user && user.email) {
        return user.email; // Linked directly to registered student's email address
      }
    }
  } catch (e) {
    console.error("Failed to parse cached user for sync ID:", e);
  }

  let userId = localStorage.getItem('qudrat_cloud_sync_user_id');
  if (!userId) {
    userId = 'qudrat_usr_' + Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
    localStorage.setItem('qudrat_cloud_sync_user_id', userId);
  }
  return userId;
};

/**
 * SQL commands needed to build the Supabase database.
 * The user can copy this directly to the Supabase SQL editor.
 */
export const SUPABASE_SETUP_SQL = `-- 0. جدول بيانات ملف الطالب الشخصي
CREATE TABLE IF NOT EXISTS public.students_profiles (
    email TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    target_score TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 1. جدول حفظ التقدم في الأسئلة التدريبية
CREATE TABLE IF NOT EXISTS public.user_solved_practices (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    question_id INT NOT NULL,
    chosen_key TEXT NOT NULL,
    is_correct BOOLEAN NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_practice_uniq ON public.user_solved_practices (user_id, question_id);

-- 2. جدول حفظ بطاقات الاستذكار المفضلة
CREATE TABLE IF NOT EXISTS public.user_saved_flashcards (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    flashcard_id INT NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_user_flashcard_uniq ON public.user_saved_flashcards (user_id, flashcard_id);

-- 3. جدول حفظ نتائج الاختبارات التجريبية الشاملة
CREATE TABLE IF NOT EXISTS public.user_exam_attempts (
    id BIGSERIAL PRIMARY KEY,
    user_id TEXT NOT NULL,
    score_percent INT NOT NULL,
    correct_count INT NOT NULL,
    total_count INT NOT NULL,
    time_spent_seconds INT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- تفعيل سياسات الوصول الحر للمطور (أو يمكن تقييدها ببيانات المستخدم)
ALTER TABLE public.students_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_solved_practices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_saved_flashcards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_exam_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Access profiles" ON public.students_profiles FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Access solved practices" ON public.user_solved_practices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Access saved flashcards" ON public.user_saved_flashcards FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Access exam attempts" ON public.user_exam_attempts FOR ALL USING (true) WITH CHECK (true);
`;

/**
 * Saves or updates student profile in Supabase
 */
export async function saveStudentProfile(user: {
  name: string;
  email: string;
  targetScore?: string;
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const { error } = await supabase
      .from('students_profiles')
      .upsert({
        email: user.email,
        name: user.name,
        target_score: user.targetScore || '',
        updated_at: new Date().toISOString()
      }, { onConflict: 'email' });

    if (error) {
      console.error('Supabase save student profile error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to save student profile:', err);
    return false;
  }
}

/**
 * Fetches student profile from Supabase
 */
export async function fetchStudentProfile(email: string): Promise<{
  name: string;
  email: string;
  targetScore?: string;
} | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase
      .from('students_profiles')
      .select('name, email, target_score')
      .eq('email', email)
      .maybeSingle();

    if (error) {
      console.error('Supabase fetch student profile error:', error);
      return null;
    }
    if (!data) return null;
    return {
      name: data.name,
      email: data.email,
      targetScore: data.target_score
    };
  } catch (err) {
    console.error('Failed to fetch student profile:', err);
    return null;
  }
}

/**
 * Sync solved practices to Supabase
 */
export async function syncSolvedPracticesToCloud(
  solved: Record<number, { chosenKey: string; isCorrect: boolean }>
): Promise<boolean> {
  if (!supabase) return false;
  try {
    const userId = getOrInitSyncUserId();
    const rows = Object.entries(solved).map(([qId, data]) => ({
      user_id: userId,
      question_id: parseInt(qId),
      chosen_key: data.chosenKey,
      is_correct: data.isCorrect,
    }));

    if (rows.length === 0) return true;

    // Use upsert matching our user_id + question_id unique constraints
    const { error } = await supabase
      .from('user_solved_practices')
      .upsert(rows, { onConflict: 'user_id,question_id' });

    if (error) {
      console.error('Supabase solved practices sync error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to sync solved practices:', err);
    return false;
  }
}

/**
 * Fetch solved practices from Supabase
 */
export async function fetchSolvedPracticesFromCloud(): Promise<Record<number, { chosenKey: string; isCorrect: boolean }> | null> {
  if (!supabase) return null;
  try {
    const userId = getOrInitSyncUserId();
    const { data, error } = await supabase
      .from('user_solved_practices')
      .select('question_id, chosen_key, is_correct')
      .eq('user_id', userId);

    if (error) {
      console.error('Supabase solved practices fetch error:', error);
      return null;
    }

    const result: Record<number, { chosenKey: string; isCorrect: boolean }> = {};
    data.forEach((row: any) => {
      result[row.question_id] = {
        chosenKey: row.chosen_key,
        isCorrect: row.is_correct
      };
    });
    return result;
  } catch (err) {
    console.error('Failed to fetch solved practices:', err);
    return null;
  }
}

/**
 * Sync saved flashcards to Supabase
 */
export async function syncSavedFlashcardsToCloud(flashcardIds: number[]): Promise<boolean> {
  if (!supabase) return false;
  try {
    const userId = getOrInitSyncUserId();
    
    // First clear existing flashcard favorites for this user
    const { error: deleteError } = await supabase
      .from('user_saved_flashcards')
      .delete()
      .eq('user_id', userId);

    if (deleteError) {
      console.error('Supabase flashcards clear error:', deleteError);
      return false;
    }

    if (flashcardIds.length === 0) return true;

    const rows = flashcardIds.map(fId => ({
      user_id: userId,
      flashcard_id: fId
    }));

    const { error: insertError } = await supabase
      .from('user_saved_flashcards')
      .insert(rows);

    if (insertError) {
      console.error('Supabase flashcards insert error:', insertError);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to sync saved flashcards:', err);
    return false;
  }
}

/**
 * Fetch saved flashcards from Supabase
 */
export async function fetchSavedFlashcardsFromCloud(): Promise<number[] | null> {
  if (!supabase) return null;
  try {
    const userId = getOrInitSyncUserId();
    const { data, error } = await supabase
      .from('user_saved_flashcards')
      .select('flashcard_id')
      .eq('user_id', userId);

    if (error) {
      console.error('Supabase flashcards fetch error:', error);
      return null;
    }

    return data.map((row: any) => row.flashcard_id);
  } catch (err) {
    console.error('Failed to fetch saved flashcards:', err);
    return null;
  }
}

/**
 * Save comprehensive exam result to Supabase
 */
export async function saveExamAttemptToCloud(attempt: {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  timeSpentSeconds: number;
}): Promise<boolean> {
  if (!supabase) return false;
  try {
    const userId = getOrInitSyncUserId();
    const { error } = await supabase
      .from('user_exam_attempts')
      .insert({
        user_id: userId,
        score_percent: attempt.scorePercent,
        correct_count: attempt.correctCount,
        total_count: attempt.totalCount,
        time_spent_seconds: attempt.timeSpentSeconds
      });

    if (error) {
      console.error('Supabase exam attempt save error:', error);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to save exam attempt:', err);
    return false;
  }
}

/**
 * Fetch exam history from Supabase
 */
export async function fetchExamAttemptsFromCloud(): Promise<any[] | null> {
  if (!supabase) return null;
  try {
    const userId = getOrInitSyncUserId();
    const { data, error } = await supabase
      .from('user_exam_attempts')
      .select('score_percent, correct_count, total_count, time_spent_seconds, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Supabase exam attempts fetch error:', error);
      return null;
    }
    return data;
  } catch (err) {
    console.error('Failed to fetch exam attempts:', err);
    return null;
  }
}

/**
 * Translates standard Supabase auth messages to beautiful friendly Arabic.
 */
export function translateAuthError(errorMessage: string): string {
  if (!errorMessage) return 'حدث خطأ ما أثناء المصادقة.';
  
  const lowerMsg = errorMessage.toLowerCase();
  
  if (lowerMsg.includes('invalid login credentials') || lowerMsg.includes('invalid credentials')) {
    return 'البريد الإلكتروني أو كلمة المرور غير صحيحة. يرجى التأكد من كتابة البيانات بشكل مطابق للحساب الذي أنشأته. إذا قمت بإنشاء حساب للتو، يرجى تفعيل البريد الإلكتروني من خلال الرابط المرسل إليك، أو يمكنك تعطيل خيار "تأكيد البريد الإلكتروني" (Confirm Email) من لوحة تحكم Supabase الخاصة بك عبر إعدادات (Auth -> Providers -> Email -> Confirm email) للسماح بتسجيل الدخول الفوري دون حاجة لتفعيل البريد.';
  }
  if (lowerMsg.includes('user already registered') || lowerMsg.includes('already exists')) {
    return 'هذا البريد الإلكتروني مسجل بالفعل لدينا. حاول تسجيل الدخول بدلاً من ذلك.';
  }
  if (lowerMsg.includes('password should be') || lowerMsg.includes('at least 6 characters')) {
    return 'يجب أن تكون كلمة المرور مكونة من 6 رموز/خانات على الأقل لدواعي حماية الحساب.';
  }
  if (lowerMsg.includes('email rate limit exceeded')) {
    return 'لقد تجاوزت الحد المسموح به لإرسال رسائل البريد الإلكتروني. يرجى المحاولة بعد قليل.';
  }
  if (lowerMsg.includes('user_already_exists') || lowerMsg.includes('user already exists')) {
    return 'البريد الإلكتروني مسجل بالفعل لديهم حساب بالمنصة.';
  }
  if (lowerMsg.includes('database error')) {
    return 'حدث خطأ بقاعدة بيانات الخادم. يرجى المحاولة لاحقاً.';
  }
  if (lowerMsg.includes('signup requires a valid email')) {
    return 'يرجى إدخال بريد إلكتروني حقيقي وصالح.';
  }
  if (lowerMsg.includes('network error') || lowerMsg.includes('failed to fetch')) {
    return 'عذراً، فشل الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت.';
  }

  return `حدث خطأ: ${errorMessage}`;
}

/**
 * Perform real secure Student registration/signup in Supabase Auth
 */
export async function signUpStudent(user: {
  name: string;
  email: string;
  password?: string;
  targetScore?: string;
}): Promise<{ success: boolean; sessionMessage?: string; error?: string; user?: any }> {
  if (!supabase) {
    return { success: false, error: 'لم يتم ربط قاعدة البيانات Supabase بشكل صحيح بالمنصة بعد.' };
  }
  try {
    const { data, error } = await supabase.auth.signUp({
      email: user.email,
      password: user.password || '',
      options: {
        data: {
          name: user.name,
          target_score: user.targetScore || '',
        }
      }
    });

    if (error) {
      console.error('Supabase Auth signUp error:', error);
      return { success: false, error: translateAuthError(error.message) };
    }

    // Save profile to students_profiles table as well, to ensure data is mirrored correctly
    await saveStudentProfile({
      name: user.name,
      email: user.email,
      targetScore: user.targetScore
    });

    if (!data.session && data.user) {
      // If user is returned but session is empty, it means email confirmation is active in Supabase!
      return {
        success: true,
        sessionMessage: 'تم إنشاء الحساب بنجاح! تم إرسال رابط تأكيد وتفعيل الحساب إلى بريدك الإلكتروني. يرجى مراجعة بريدك وتأكيده للبدء.',
        user: { name: user.name, email: user.email, targetScore: user.targetScore }
      };
    }

    return {
      success: true,
      user: {
        name: user.name,
        email: user.email,
        targetScore: user.targetScore
      }
    };
  } catch (err: any) {
    console.error('Unexpected exception during signUp:', err);
    return { success: false, error: err.message || 'حدث خطأ مبهم أثناء إنشاء الحساب.' };
  }
}

/**
 * Perform real secure Student login/signIn in Supabase Auth
 */
export async function signInStudent(email: string, password?: string): Promise<{ success: boolean; error?: string; user?: any }> {
  if (!supabase) {
    return { success: false, error: 'لم يتم ربط قاعدة البيانات Supabase بشكل صحيح بالمنصة بعد.' };
  }
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email,
      password: password || '',
    });

    if (error) {
      console.error('Supabase Auth signIn error:', error);
      return { success: false, error: translateAuthError(error.message) };
    }

    // Fetch the detailed student profile from students_profiles table
    let profile = await fetchStudentProfile(email);
    if (!profile && data.user) {
      // Fallback to user metadata if profile table doesn't have it yet
      profile = {
        name: data.user.user_metadata?.name || email.split('@')[0] || 'طالب متميز',
        email: email,
        targetScore: data.user.user_metadata?.target_score || '+95'
      };
      // Save it now to sync
      await saveStudentProfile(profile);
    }

    return {
      success: true,
      user: profile
    };
  } catch (err: any) {
    console.error('Unexpected exception during signIn:', err);
    return { success: false, error: err.message || 'حدث خطأ أثناء تسجيل الدخول.' };
  }
}
