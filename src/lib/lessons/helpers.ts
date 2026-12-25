import type { Vocab } from './types';

/** Vocabulary item: English word, Thai meaning, and an optional English hint. */
export const v = (word: string, th: string, en?: string): Vocab => ({
    word,
    th,
    en: en ?? word,
});

/** Grammar fill-in item: `answer` fills the `___` blank in `sentence`. */
export const g = (answer: string, th: string, sentence: string, distractors: string[]): Vocab => ({
    word: answer,
    th,
    en: sentence.replace('___', answer),
    sentence,
    distractors,
});
