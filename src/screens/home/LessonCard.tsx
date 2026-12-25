import { BookOpen, Check, Info } from '@/components/icons';
import { motion } from 'motion/react';
import { SlidingNumber } from '@/components/animate-ui/sliding-number';
import { lessonTitle, type Lesson } from '@/lib/lessons';
import type { LessonProgressRow } from '@/lib/progress-store';
import type { Translations } from '@/lib/i18n';
import { lessonIcons } from './lessonIcons';

export type LessonLayout = 'list' | 'grid';

interface LessonCardProps {
    lesson: Lesson;
    index: number;
    layout: LessonLayout;
    progress: LessonProgressRow | null;
    completed: boolean;
    t: Translations;
    onStart: () => void;
    onShowDetails: () => void;
}

export default function LessonCard({
    lesson,
    index,
    layout,
    progress,
    completed,
    t,
    onStart,
    onShowDetails,
}: LessonCardProps) {
    const Icon = lessonIcons[lesson.icon] ?? BookOpen;
    const cardMotion = {
        initial: { opacity: 0, y: 8 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.25, delay: Math.min(index * 0.04, 0.3) },
        whileHover: { y: -1, transition: { duration: 0.15, delay: 0 } },
    };
    const totalPoints = lesson.words.length * 10;
    const points = progress ? Math.min(totalPoints, progress.best_correct * 10) : 0;
    const pct = Math.round((points / totalPoints) * 100);
    const title = lessonTitle(t, lesson);
    const description = t.units[lesson.id].desc;

    const detailsButton = (
        <button
            type="button"
            onClick={onShowDetails}
            aria-label={`${t.lessonDetails}: ${title}`}
            title={t.lessonDetails}
            className="rounded-lg p-1.5 text-slate-300 transition-colors hover:bg-slate-100 hover:text-sky-500 dark:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-sky-400"
        >
            <Info className="h-4 w-4" />
        </button>
    );

    if (layout === 'grid') {
        return (
            <motion.div
                {...cardMotion}
                className="group flex h-full flex-col rounded-2xl border border-slate-200/80 bg-white p-3.5 transition-colors hover:border-sky-300 dark:border-slate-700/70 dark:bg-slate-800/60 dark:hover:border-sky-600"
            >
                <div className="flex items-start justify-between gap-2">
                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${lesson.color} text-white transition-transform duration-300 group-hover:scale-105`}>
                        <Icon className="h-4 w-4" />
                    </div>
                    {detailsButton}
                </div>
                <motion.button
                    onClick={onStart}
                    whileTap={{ scale: 0.99 }}
                    className="mt-2.5 flex flex-1 flex-col text-left"
                >
                    <span className="flex items-start gap-1.5">
                        <span className="min-w-0 flex-1 text-sm font-bold leading-snug text-slate-800 line-clamp-2 dark:text-slate-100">
                            {title}
                        </span>
                        {completed && <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                    </span>
                    <span className="mt-1 text-xs text-slate-400 line-clamp-2 dark:text-slate-500">
                        {description}
                    </span>
                    <span className="mt-auto block w-full pt-3">
                        <span className="flex items-center justify-between text-[10px] font-bold">
                            <span className="text-slate-500 dark:text-slate-400"><SlidingNumber number={pct} />%</span>
                            <span className="font-semibold text-slate-400 dark:text-slate-500">{points}/{totalPoints}</span>
                        </span>
                        <span className="mt-1 block h-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                            <motion.span
                                className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.7, ease: 'easeOut', delay: Math.min(index * 0.04, 0.3) }}
                            />
                        </span>
                    </span>
                </motion.button>
            </motion.div>
        );
    }

    return (
        <motion.div
            {...cardMotion}
            className="group flex items-center gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 transition-colors hover:border-sky-300 dark:border-slate-700/70 dark:bg-slate-800/60 dark:hover:border-sky-600"
        >
            <motion.button
                onClick={onStart}
                whileTap={{ scale: 0.99 }}
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
            >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${lesson.color} text-white transition-transform duration-300 group-hover:scale-105`}>
                    <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                        <span className="min-w-0 flex-1 truncate font-bold text-slate-800 dark:text-slate-100">{title}</span>
                        {completed && <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />}
                    </span>
                    <span className="block truncate text-xs text-slate-400 dark:text-slate-500">{description}</span>
                    <span className="mt-1 flex items-center gap-2">
                        <span className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                            <motion.span
                                className="block h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
                                initial={{ width: 0 }}
                                animate={{ width: `${pct}%` }}
                                transition={{ duration: 0.7, ease: 'easeOut', delay: Math.min(index * 0.04, 0.3) }}
                            />
                        </span>
                        <span className="shrink-0 text-[10px] font-bold text-slate-400 dark:text-slate-500"><SlidingNumber number={pct} />%</span>
                    </span>
                </span>
            </motion.button>
            {detailsButton}
        </motion.div>
    );
}
