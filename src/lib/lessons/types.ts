export interface Vocab {
    word: string;
    th: string;
    en: string;
    /** Grammar fill-in prompt: the sentence where `___` marks the blank. */
    sentence?: string;
    /** Grammar fill-in: three wrong words offered next to the answer. */
    distractors?: string[];
}

export type LessonLevel = 'basic' | 'advanced' | 'grammar';

export interface Lesson {
    id: number;
    icon: string;
    color: string;
    level: LessonLevel;
    words: Vocab[];
}
