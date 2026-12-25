import { ChevronRight, Flame, Heart, Play, Sparkles, Star } from '@/components/icons';
import { motion } from 'motion/react';
import { SlidingNumber } from '@/components/animate-ui/sliding-number';
import { lessonTitle, type Lesson } from '@/lib/lessons';
import type { PlayerProgress } from '@/lib/progress-store';
import type { Translations } from '@/lib/i18n';

const RING_RADIUS = 42;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface HomeHeroProps {
    t: Translations;
    progress: PlayerProgress | null;
    error: string | null;
    playedToday: boolean;
    nextLesson: Lesson;
    ctaLabel: string;
    completedCount: number;
    totalLessons: number;
    overallPct: number;
    onStartNext: () => void;
}

export default function HomeHero({
    t,
    progress,
    error,
    playedToday,
    nextLesson,
    ctaLabel,
    completedCount,
    totalLessons,
    overallPct,
    onStartNext,
}: HomeHeroProps) {
    return (
        <section className="relative mt-6 overflow-hidden rounded-3xl bg-gradient-to-r from-emerald-500 to-sky-500 text-white p-6 shadow-lg shadow-emerald-100 dark:shadow-emerald-950/40">
            <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full bg-white/20 blur-2xl"
                animate={{ x: [0, -18, 0], y: [0, 12, 0], scale: [1, 1.12, 1] }}
                transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            />
            <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-20 -left-10 h-52 w-52 rounded-full bg-emerald-200/30 blur-3xl"
                animate={{ x: [0, 16, 0], y: [0, -10, 0], scale: [1, 0.92, 1] }}
                transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-20"
                style={{
                    backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                }}
            />
            <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-emerald-50 ring-1 ring-white/20">
                        <Sparkles className="h-3.5 w-3.5" />
                        {t.todayQuest}
                    </span>
                    <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold leading-tight">{t.appName}</h1>
                    <p className="mt-2 text-emerald-50 font-medium">{t.tagline}</p>
                    <div className="mt-4 flex flex-wrap items-center gap-2">
                        <div className="flex items-center gap-1.5 bg-white/15 ring-1 ring-white/15 rounded-full px-3 py-1.5 text-sm font-bold">
                            <Flame className="w-4 h-4" />
                            {progress ? <SlidingNumber number={progress.streak} /> : '…'} {t.days}
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/15 ring-1 ring-white/15 rounded-full px-3 py-1.5 text-sm font-bold">
                            <Star className="w-4 h-4" />
                            {progress ? <SlidingNumber number={progress.xp} /> : '…'} {t.xp}
                        </div>
                        <div className="flex items-center gap-1.5 bg-white/15 ring-1 ring-white/15 rounded-full px-3 py-1.5 text-sm font-bold">
                            <Heart className="w-4 h-4" />
                            {progress ? progress.hearts : '…'}
                        </div>
                    </div>
                    <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                        <motion.button
                            onClick={onStartNext}
                            whileHover={{ y: -1 }}
                            whileTap={{ scale: 0.98 }}
                            className="group inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-extrabold text-emerald-600 shadow-lg shadow-emerald-950/10 transition-colors hover:bg-emerald-50"
                        >
                            <Play className="h-4 w-4 fill-current" />
                            {ctaLabel}
                            <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </motion.button>
                        <div className="min-w-0">
                            <p className="text-[10px] font-extrabold uppercase tracking-wide text-emerald-100">
                                {completedCount >= totalLessons ? t.playAgain : t.upNext}
                            </p>
                            <p className="truncate text-sm font-bold text-white">{lessonTitle(t, nextLesson)}</p>
                        </div>
                    </div>
                </div>
                <div className="flex shrink-0 flex-col items-center gap-2 self-center sm:self-auto">
                    <div
                        className="relative h-28 w-28"
                        role="img"
                        aria-label={`${overallPct}% ${t.overallProgress}`}
                    >
                        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                            <circle
                                cx="50"
                                cy="50"
                                r={RING_RADIUS}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="8"
                                className="text-white/20"
                            />
                            <motion.circle
                                cx="50"
                                cy="50"
                                r={RING_RADIUS}
                                fill="none"
                                stroke="white"
                                strokeWidth="8"
                                strokeLinecap="round"
                                strokeDasharray={RING_CIRCUMFERENCE}
                                initial={{ strokeDashoffset: RING_CIRCUMFERENCE }}
                                animate={{ strokeDashoffset: RING_CIRCUMFERENCE * (1 - overallPct / 100) }}
                                transition={{ duration: 1, ease: 'easeOut' }}
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-2xl font-extrabold"><SlidingNumber number={overallPct} />%</span>
                            <span className="text-[10px] font-bold text-emerald-50">{t.overallProgress}</span>
                        </div>
                    </div>
                    <p className="text-xs font-bold text-emerald-50">
                        <SlidingNumber number={completedCount} /> / {totalLessons} {t.lessons}
                    </p>
                </div>
            </div>
            <div className="relative mt-3 space-y-2">
                {progress && !playedToday && (
                    <p className="inline-flex items-center gap-1.5 rounded-full bg-amber-300/20 px-3 py-1.5 text-sm font-semibold text-amber-50">
                        <Flame className="w-4 h-4" />
                        {t.dailyReminder}
                    </p>
                )}
                {error && (
                    <p className="text-sm font-semibold bg-red-500/80 rounded-lg px-3 py-1.5">{error}</p>
                )}
            </div>
        </section>
    );
}
