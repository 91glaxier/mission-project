import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X, Heart, CheckCircle2, XCircle, Flame, Clock, Keyboard } from '@/components/icons';
import { useLang } from '@/context/LangContext';
import { useVoice } from '@/context/VoiceContext';
import { lessons, lessonTitle, type Vocab } from '@/lib/lessons';
import { completeLesson, loseHeart, fetchProgress, saveLessonResult } from '@/lib/progress-store';
import { playCorrect, playWrong, playFanfare, playAce } from '@/lib/sounds';
import { formatDuration } from '@/lib/time';
import Celebration from '@/components/Celebration';
import QuizResultDialog from '@/components/QuizResultDialog';
import { AnimateIcon } from '@/components/animate-ui/animate-icon';
import { AnimatedVolumeIcon } from '@/components/animate-ui/icons';

interface QuizProps {
    lessonId: number;
    onExit: () => void;
}

interface QuizItem {
    prompt: Vocab;
    options: Vocab[];
    answerIndex: number;
}

function shuffle<T>(items: T[]): T[] {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

function buildQuiz(words: Vocab[]): QuizItem[] {
    const items: QuizItem[] = words.map((prompt) => {
        const wrong: Vocab[] = prompt.distractors
            ? prompt.distractors.slice(0, 3).map((word) => ({ word, th: '', en: word }))
            : shuffle(words.filter((w) => w.word !== prompt.word)).slice(0, 3);
        const options = shuffle([...wrong, prompt]);
        return {
            prompt,
            options,
            answerIndex: options.indexOf(prompt),
        };
    });
    return shuffle(items);
}

export default function Quiz({ lessonId, onExit }: QuizProps) {
    const { t, lang } = useLang();
    const { speak } = useVoice();
    const lesson = lessons[lessonId];
    const [quiz, setQuiz] = useState(() => buildQuiz(lesson.words));
    const [index, setIndex] = useState(0);
    const [selected, setSelected] = useState<number | null>(null);
    const [answered, setAnswered] = useState(false);
    const [correctCount, setCorrectCount] = useState(0);
    const [hearts, setHearts] = useState(5);
    const [finished, setFinished] = useState(false);
    const [resultMsg, setResultMsg] = useState<string | null>(null);
    const [streak, setStreak] = useState(0);
    const [combo, setCombo] = useState(0);
    const [celebrate, setCelebrate] = useState(0);
    const [elapsedSeconds, setElapsedSeconds] = useState(0);
    const [autoAdvance, setAutoAdvance] = useState(false);
    const continueRef = useRef<() => Promise<void>>(async () => { });
    const checkRef = useRef<() => Promise<void>>(async () => { });

    useEffect(() => {
        fetchProgress()
            .then((p) => setStreak(p.streak))
            .catch(() => { });
    }, []);

    const item = quiz[index];
    const xpEarned = useMemo(() => correctCount * 10, [correctCount]);
    // Reading a fill-in sentence aloud must not reveal the answer, so the blank is spoken.
    const speakText = item.prompt.sentence
        ? item.prompt.sentence.replace('___', 'blank')
        : item.prompt.word;

    useEffect(() => {
        if (!finished) {
            speak(speakText);
        }
    }, [finished, speak, speakText]);

    useEffect(() => {
        if (finished) return;
        const timer = window.setInterval(() => setElapsedSeconds((seconds) => seconds + 1), 1000);
        return () => window.clearInterval(timer);
    }, [finished]);

    const handleCheck = async (choiceOverride?: number) => {
        if (answered) return;
        const choice = choiceOverride ?? selected;
        if (choice === null) return;
        const correct = choice === item.answerIndex;
        setSelected(choice);
        setAnswered(true);
        if (correct) {
            const nextCombo = combo + 1;
            const nextCorrectCount = correctCount + 1;
            setCombo(nextCombo);
            setCorrectCount(nextCorrectCount);
            const heat = streak + nextCombo;
            if (nextCorrectCount === quiz.length) {
                playAce();
            } else {
                playCorrect(heat);
            }
            setCelebrate((n) => n + 1);
        } else {
            setCombo(0);
            playWrong();
            const nextHearts = hearts - 1;
            setHearts(nextHearts);
            try {
                await loseHeart(nextHearts);
            } catch {
                // ignore persistence failure in quiz flow
            }
        }
    };

    const handleContinue = async () => {
        setAutoAdvance(false);
        if (hearts <= 0) {
            try {
                await saveLessonResult(lessonId, correctCount, quiz.length, false, elapsedSeconds);
            } catch {
                // ignore persistence failure
            }
            setFinished(true);
            setResultMsg(null);
            return;
        }
        if (index + 1 >= quiz.length) {
            try {
                const res = await completeLesson(correctCount * 10);
                await saveLessonResult(lessonId, correctCount, quiz.length, true, elapsedSeconds);
                if (correctCount !== quiz.length) {
                    playFanfare();
                }
                setResultMsg(
                    res.streakChanged
                        ? `${t.streakIncreased} ${res.streak} ${t.days}`
                        : t.streakKept,
                );
            } catch {
                setResultMsg(null);
            }
            setFinished(true);
            return;
        }
        setIndex((i) => i + 1);
        setSelected(null);
        setAnswered(false);
    };

    useEffect(() => {
        continueRef.current = handleContinue;
        checkRef.current = () => handleCheck();
    });

    // Keyboard shortcuts: 1-4 pick an answer, Enter checks or moves on.
    useEffect(() => {
        if (finished) return;
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.repeat || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
            const target = event.target as HTMLElement | null;
            if (
                target &&
                (target.tagName === 'INPUT' ||
                    target.tagName === 'TEXTAREA' ||
                    target.tagName === 'SELECT' ||
                    target.isContentEditable)
            ) {
                return;
            }

            if (event.key >= '1' && event.key <= '4') {
                if (answered) return;
                const choice = Number(event.key) - 1;
                if (choice < item.options.length) {
                    event.preventDefault();
                    setSelected(choice);
                }
                return;
            }

            if (event.key === 'Enter') {
                if (target && (target.tagName === 'BUTTON' || target.tagName === 'A')) return;
                event.preventDefault();
                if (answered) {
                    void continueRef.current();
                } else {
                    void checkRef.current();
                }
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [answered, finished, item]);

    useEffect(() => {
        if (!answered || !autoAdvance) return;
        const timer = window.setTimeout(() => {
            setAutoAdvance(false);
            void continueRef.current();
        }, 900);
        return () => window.clearTimeout(timer);
    }, [answered, autoAdvance]);

    const handleRetry = () => {
        setQuiz(buildQuiz(lesson.words));
        setIndex(0);
        setSelected(null);
        setAnswered(false);
        setCorrectCount(0);
        setHearts(5);
        setFinished(false);
        setResultMsg(null);
        setCombo(0);
        setCelebrate(0);
        setElapsedSeconds(0);
        setAutoAdvance(false);
        fetchProgress()
            .then((p) => setStreak(p.streak))
            .catch(() => { });
    };

    const perfect = correctCount === quiz.length;

    return (
        <div className="min-h-screen bg-white flex flex-col dark:bg-slate-900">
            <div
                className={`flex flex-1 flex-col transition-[filter] duration-300 ${finished ? 'pointer-events-none select-none blur-sm' : ''}`}
                aria-hidden={finished}
            >
            <header className="sticky top-0 z-10 border-b border-slate-100 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
                <div className="max-w-2xl mx-auto flex items-center gap-2.5 px-4 py-3">
                    <button
                        onClick={onExit}
                        className="-ml-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                        aria-label={t.exitLesson}
                    >
                        <X className="h-5 w-5" />
                    </button>
                    <span className="shrink-0 text-sm font-extrabold tabular-nums text-slate-700 dark:text-slate-200">
                        {index + 1} / {quiz.length}
                    </span>
                    <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                        <motion.div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
                            initial={{ width: 0 }}
                            animate={{ width: `${((index + (answered ? 1 : 0)) / quiz.length) * 100}%` }}
                            transition={{ type: 'spring', stiffness: 180, damping: 26 }}
                        />
                    </div>
                    <div
                        className="flex shrink-0 items-center gap-1 text-xs font-bold tabular-nums text-slate-500 dark:text-slate-400"
                        title={t.time}
                    >
                        <Clock className="h-3.5 w-3.5" />
                        {formatDuration(elapsedSeconds)}
                    </div>
                    <motion.div
                        key={hearts}
                        initial={{ scale: 1.3 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 18 }}
                        className="flex shrink-0 items-center gap-1 rounded-full bg-rose-50 px-2 py-1 text-sm font-bold text-rose-600 dark:bg-rose-500/10 dark:text-rose-300"
                        title={t.hearts}
                    >
                        <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
                        {hearts}
                    </motion.div>
                </div>
            </header>

            <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6">
                <motion.div
                    key={index}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.22, ease: 'easeOut' }}
                >
                <p className="text-sm font-bold text-slate-400 dark:text-slate-500">
                    {t.question} {index + 1} {t.questionOf} {quiz.length}
                </p>
                <div className="mt-4 flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                        {item.prompt.sentence ? (
                            <>
                                <h1 className="text-2xl font-extrabold leading-snug text-slate-800 dark:text-slate-100">
                                    {item.prompt.sentence.split('___').map((part, i, parts) => (
                                        <span key={i}>
                                            {part}
                                            {i < parts.length - 1 && (
                                                <span className="mx-1 inline-block w-20 border-b-[3px] border-sky-400 align-middle">
                                                    &nbsp;
                                                </span>
                                            )}
                                        </span>
                                    ))}
                                </h1>
                            </>
                        ) : (
                            <h1 className="text-3xl font-extrabold text-slate-800 dark:text-slate-100">{item.prompt.word}</h1>
                        )}
                    </div>
                    <AnimateIcon>
                        <button
                            onClick={() => speak(speakText)}
                            className="p-2 rounded-xl bg-sky-50 text-sky-500 hover:bg-sky-100 transition-colors dark:bg-slate-800 dark:text-sky-400 dark:hover:bg-slate-700"
                            aria-label={t.listen}
                        >
                            <AnimatedVolumeIcon size={20} />
                        </button>
                    </AnimateIcon>
                </div>
                <p className="mt-2 text-slate-500 font-medium dark:text-slate-400">
                    {item.prompt.sentence ? t.fillBlankHint : t.chooseAnswer}
                </p>
                <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-slate-400 dark:text-slate-500">
                    <Keyboard className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                    {t.keyboardHint}
                </p>

                <div className="mt-6 grid gap-3">
                    {item.options.map((opt, i) => {
                        let style = 'border-slate-200 hover:border-sky-300 bg-white dark:border-slate-700 dark:bg-slate-800 dark:hover:border-sky-400';
                        if (answered) {
                            if (i === item.answerIndex) style = 'border-emerald-400 bg-emerald-50 dark:border-emerald-500 dark:bg-emerald-500/10';
                            else if (i === selected) style = 'border-rose-400 bg-rose-50 dark:border-rose-500 dark:bg-rose-500/10';
                            else style = 'border-slate-100 bg-white opacity-60 dark:border-slate-700 dark:bg-slate-800';
                        } else if (i === selected) {
                            style = 'border-sky-400 bg-sky-50 dark:border-sky-500 dark:bg-sky-500/10';
                        }
                        const isWrongSelection = answered && i === selected && i !== item.answerIndex;
                        return (
                            <motion.button
                                key={i}
                                type="button"
                                disabled={answered}
                                aria-pressed={selected === i}
                                onClick={() => setSelected(i)}
                                onDoubleClick={() => {
                                    if (answered) return;
                                    setAutoAdvance(true);
                                    void handleCheck(i);
                                }}
                                title={answered ? undefined : t.doubleClickHint}
                                initial={{ opacity: 0, y: 10 }}
                                animate={
                                    isWrongSelection
                                        ? { opacity: 1, y: 0, x: [0, -7, 7, -5, 5, 0] }
                                        : { opacity: 1, y: 0, x: 0 }
                                }
                                transition={
                                    isWrongSelection
                                        ? { duration: 0.35, ease: 'easeInOut' }
                                        : { duration: 0.2, delay: 0.05 + i * 0.05 }
                                }
                                whileTap={answered ? undefined : { scale: 0.98 }}
                                className={`flex min-h-[56px] select-none items-center justify-between gap-3 rounded-2xl border-2 px-4 py-3.5 text-left font-semibold text-slate-700 transition-colors dark:text-slate-200 ${style}`}
                            >
                                <span className="flex min-w-0 items-center gap-3">
                                    <kbd className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums ${selected === i
                                        ? 'border-sky-300 bg-white/70 text-sky-600 dark:border-sky-500/50 dark:bg-slate-900/40 dark:text-sky-300'
                                        : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-600 dark:bg-slate-900/40 dark:text-slate-400'
                                        }`}>
                                        {i + 1}
                                    </kbd>
                                    <span className="min-w-0">
                                        {item.prompt.sentence ? opt.word : opt.th || opt.word}
                                        {!item.prompt.sentence && lang === 'en' && opt.th && <span className="block text-sm text-slate-400 font-normal dark:text-slate-500">{opt.word}</span>}
                                    </span>
                                </span>
                                {answered && i === item.answerIndex && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
                                {answered && i === selected && i !== item.answerIndex && <XCircle className="h-5 w-5 shrink-0 text-rose-500" />}
                            </motion.button>
                        );
                    })}
                </div>
                </motion.div>
            </main>

            <footer className="border-t-2 border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900">
                <div className="max-w-2xl mx-auto px-4 py-4">
                    <AnimatePresence initial={false}>
                        {answered && (
                            <motion.div
                                role="status"
                                aria-live="polite"
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -8 }}
                                transition={{ duration: 0.2 }}
                                className={`mb-3 rounded-2xl px-4 py-3 font-bold flex items-center gap-2 ${selected === item.answerIndex
                                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300'
                                    : 'bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300'
                                    }`}
                            >
                            {selected === item.answerIndex ? (
                                <>
                                    <Flame className="w-5 h-5 shrink-0 text-orange-500" />
                                    {t.correct}
                                    {combo >= 2 && (
                                        <span className="ml-auto rounded-full bg-orange-100 text-orange-600 px-2.5 py-0.5 text-sm animate-pop dark:bg-orange-500/15 dark:text-orange-300">
                                            x{combo}
                                        </span>
                                    )}
                                </>
                            ) : (
                                <span className="min-w-0">
                                    {t.wrong}{' '}
                                    <span className="font-extrabold">
                                        {item.prompt.sentence
                                            ? item.options[item.answerIndex].word
                                            : lang === 'en'
                                                ? `${item.options[item.answerIndex].th} (${item.options[item.answerIndex].word})`
                                                : item.options[item.answerIndex].th || item.options[item.answerIndex].word}
                                    </span>
                                </span>
                            )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                    <button
                        onClick={() => {
                            if (answered) {
                                void handleContinue();
                            } else {
                                void handleCheck();
                            }
                        }}
                        disabled={!answered && selected === null}
                        className={`min-h-[52px] w-full rounded-2xl py-3.5 font-bold text-white transition-colors ${(!answered && selected === null)
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed dark:bg-slate-700 dark:text-slate-500'
                                : answered
                                    ? 'bg-emerald-500 hover:bg-emerald-600'
                                    : 'bg-sky-500 hover:bg-sky-600'
                            }`}
                    >
                        {answered
                            ? index + 1 >= quiz.length || hearts <= 0
                                ? t.finish
                                : t.continue
                            : t.checkAnswer}
                    </button>
                </div>
            </footer>
            </div>

            <AnimatePresence>
                {finished && (
                    <QuizResultDialog
                        lessonTitle={lessonTitle(t, lesson)}
                        hearts={hearts}
                        correctCount={correctCount}
                        total={quiz.length}
                        xpEarned={xpEarned}
                        perfect={perfect}
                        elapsedSeconds={elapsedSeconds}
                        resultMsg={resultMsg}
                        onExit={onExit}
                        onRetry={handleRetry}
                    />
                )}
            </AnimatePresence>

            {!finished && celebrate > 0 && <Celebration key={celebrate} streak={streak + combo} onDone={() => { }} />}
            {finished && perfect && <Celebration key={`perfect-${celebrate}`} streak={10} onDone={() => { }} />}
        </div>
    );
}
