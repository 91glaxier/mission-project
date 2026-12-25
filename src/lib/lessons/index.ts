import type { Translations } from '@/lib/i18n';
import { basicLessons } from './basic';
import { advancedLessons } from './advanced';
import { grammarLessons } from './grammar';
import type { Lesson } from './types';

export type { Lesson, LessonLevel, Vocab } from './types';

// Lesson IDs stay stable so saved client progress remains attached. The array is
// sorted by id because the quiz looks a lesson up by `lessons[lessonId]`.
export const lessons: Lesson[] = [...basicLessons, ...advancedLessons, ...grammarLessons].sort(
    (a, b) => a.id - b.id,
);

/** 1-based position of the lesson inside its level tab (basic, advanced, grammar). */
export function lessonNumber(lesson: Lesson): number {
    return lessons.filter((item) => item.level === lesson.level && item.id <= lesson.id).length;
}

/** Lesson title with a number that starts at 1 in each level tab. */
export function lessonTitle(t: Translations, lesson: Lesson): string {
    return `${t.unitLabel} ${lessonNumber(lesson)}: ${t.units[lesson.id].title}`;
}
