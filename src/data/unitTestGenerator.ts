import { Question } from './qudratData';
import { getAllLessonQuestions } from './lessonQuizGenerator';

// High-fidelity Riyadh/Saudi Arabic mapped units structure
const unitLessonsMap: Record<number, { section: 'quantitative' | 'verbal'; lessons: string[] }> = {
  1: {
    section: 'quantitative',
    lessons: [
      'جمع وطرح وضرب وقسمة الأعداد الكبيرة',
      'قوانين هامة في القدرات',
      'الاحتمالات والإحصاء',
      'أسرع الطرق لحل سؤال القدرات',
      'الدوريات والأنماط',
      'التبسيط والاختصارات والقسمة وأشهر التحويلات',
      'المعادلات والمربعات الكاملة والفرق بين مربعين',
      'المضاعف المشترك الأصغر والقاسم المشترك الأكبر'
    ]
  },
  2: {
    section: 'quantitative',
    lessons: [
      'الأعداد العشرية',
      'الكسور',
      'الجذور',
      'الأسس',
      'المسافة والزمن والسرعة'
    ]
  },
  3: {
    section: 'quantitative',
    lessons: [
      'النسبة المئوية وحسابها',
      'السعر الأصلي والربح والخسارة والربح المركب والتخفيض المركب',
      'التناسب الطردي والعكسي والضرب التبادلي',
      'الوسط الحسابي'
    ]
  },
  4: {
    section: 'quantitative',
    lessons: [
      'الزوايا والمضلعات',
      'المثلث وجميع معلوماته',
      'المستطيل وجميع معلوماته',
      'المربع وجميع معلوماته',
      'المعين والمتوازي وشبه المنحرف',
      'المساحات المظللة',
      'الدائرة وجميع معلوماتها',
      'التوازي',
      'الأشكال ثلاثية الأبعاد'
    ]
  },
  5: {
    section: 'verbal',
    lessons: [
      'الارتباط في المفردات',
      'ارتباط واختلاف الجمل',
      'التناظر'
    ]
  },
  6: {
    section: 'verbal',
    lessons: [
      'الخطأ السياقي',
      'إكمال الجمل'
    ]
  },
  7: {
    section: 'verbal',
    lessons: [
      'المفردة المخالفة',
      'استيعاب المقروء'
    ]
  }
};

/**
 * Returns exactly 30 randomized questions for the specified Unit/Gate,
 * drawn from the dynamic 1300+ question bank matching lesson categories.
 */
export function getUnitQuestions(unitId: number): Question[] {
  const mapping = unitLessonsMap[unitId];
  if (!mapping) return [];

  const pool: Question[] = [];
  
  // Collect all 50 questions for each lesson in this unit
  for (const lesson of mapping.lessons) {
    const lessonQs = getAllLessonQuestions(lesson, mapping.section);
    pool.push(...lessonQs);
  }

  // Shuffle the entire pool
  const shuffledPool = [...pool].sort(() => 0.5 - Math.random());

  // Return exactly 30 questions for the unit test to match "اختبار الباب/الوحدة 30 سؤالاً"
  return shuffledPool.slice(0, 30).map((q, idx) => ({
    ...q,
    id: 91000 + unitId * 1000 + idx
  }));
}

/**
 * Returns exactly 60 randomized questions for the Section Exam,
 * fully disjoint and drawn from all units of the specified section in the main question bank.
 */
export function getSectionQuestions(section: 'quantitative' | 'verbal'): Question[] {
  const pool: Question[] = [];

  for (const [unitIdStr, mapping] of Object.entries(unitLessonsMap)) {
    if (mapping.section === section) {
      for (const lesson of mapping.lessons) {
        const lessonQs = getAllLessonQuestions(lesson, section);
        pool.push(...lessonQs);
      }
    }
  }

  // Shuffle the entire pool
  const shuffledPool = [...pool].sort(() => 0.5 - Math.random());

  // Return exactly 60 questions for the section test (تجزئة دقيقة)
  return shuffledPool.slice(0, 60).map((q, idx) => ({
    ...q,
    id: 92000 + (section === 'quantitative' ? 1000 : 2000) + idx
  }));
}

/**
 * Returns randomized questions pool for the Final Exam,
 * drawn from the full lesson list for the given section.
 */
export function getFinalExamQuestions(section: 'quantitative' | 'verbal'): Question[] {
  const pool: Question[] = [];

  for (const [unitIdStr, mapping] of Object.entries(unitLessonsMap)) {
    if (mapping.section === section) {
      for (const lesson of mapping.lessons) {
        const lessonQs = getAllLessonQuestions(lesson, section);
        pool.push(...lessonQs);
      }
    }
  }

  // Shuffle the entire pool
  const shuffledPool = [...pool].sort(() => 0.5 - Math.random());

  // Return mapped with unique final exam IDs
  return shuffledPool.map((q, idx) => ({
    ...q,
    id: 93000 + (section === 'quantitative' ? 1000 : 2000) + idx
  }));
}
