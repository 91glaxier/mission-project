import { Award, BookOpen, Info, LayoutGrid, List as ListIcon, Search, X } from '@/components/icons';
import { AnimatePresence, motion } from 'motion/react';
import { useLang } from '@/context/LangContext';
import { useEffect, useRef, useState } from 'react';
import { fetchLessonProgress, localDateISO, type LessonProgressRow } from '@/lib/progress-store';
import { lessons, type Lesson, type LessonLevel } from '@/lib/lessons';
import { useProgress } from '@/hooks/useProgress';
import SettingsModal from '@/components/SettingsModal';
import CreditModal from '@/components/CreditModal';
import LessonDetailDialog from '@/components/LessonDetailDialog';
import SecretDialog from '@/components/SecretDialog';
import { AnimateIcon } from '@/components/animate-ui/animate-icon';
import { AnimatedSettingsIcon } from '@/components/animate-ui/icons';
import HomeHero from '@/screens/home/HomeHero';
import LessonCard, { type LessonLayout } from '@/screens/home/LessonCard';
import TipsDialog from '@/screens/home/TipsDialog';

interface HomeProps {
    onStartLesson: (id: number) => void;
}

const LAYOUT_STORAGE_KEY = 'vocab-quest-lesson-layout';
const SECRET_SEQUENCE = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'b', 'a'];
const SECRET_RESET_MS = 1500;
const LEVELS: LessonLevel[] = ['basic', 'advanced', 'grammar'];

export default function Home({ onStartLesson }: HomeProps) {
    const { t } = useLang();
    const { progress, error } = useProgress();
    const [lessonProgress, setLessonProgress] = useState<LessonProgressRow[]>([]);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [creditsOpen, setCreditsOpen] = useState(false);
    const [tipsOpen, setTipsOpen] = useState(false);
    const [detailLesson, setDetailLesson] = useState<Lesson | null>(null);
    const [secretOpen, setSecretOpen] = useState(false);
    const secretIndex = useRef(0);
    const secretLastKeyAt = useRef(0);
    const [level, setLevel] = useState<LessonLevel>('basic');
    const [query, setQuery] = useState('');
    const [layout, setLayout] = useState<LessonLayout>(() =>
        localStorage.getItem(LAYOUT_STORAGE_KEY) === 'grid' ? 'grid' : 'list',
    );

    const changeLayout = (next: LessonLayout) => {
        setLayout(next);
        localStorage.setItem(LAYOUT_STORAGE_KEY, next);
    };

    useEffect(() => {
        fetchLessonProgress()
            .then(setLessonProgress)
            .catch(() => setLessonProgress([]));
    }, []);

    useEffect(() => {
        secretIndex.current = 0;
        secretLastKeyAt.current = 0;
        if (settingsOpen || creditsOpen || tipsOpen || detailLesson || secretOpen) return;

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

            const token =
                event.code === 'KeyB'
                    ? 'b'
                    : event.code === 'KeyA'
                        ? 'a'
                        : event.key.toLowerCase();
            const now = Date.now();
            if (now - secretLastKeyAt.current > SECRET_RESET_MS) secretIndex.current = 0;
            secretLastKeyAt.current = now;

            if (token === SECRET_SEQUENCE[secretIndex.current]) {
                // Only block default actions after the sequence has started, so
                // a normal Arrow Up press still scrolls the page.
                if (secretIndex.current > 0) event.preventDefault();
                secretIndex.current += 1;
                if (secretIndex.current === SECRET_SEQUENCE.length) {
                    secretIndex.current = 0;
                    setSecretOpen(true);
                }
            } else {
                secretIndex.current = token === SECRET_SEQUENCE[0] ? 1 : 0;
            }
        };

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [creditsOpen, detailLesson, secretOpen, settingsOpen, tipsOpen]);

    const today = localDateISO();
    const playedToday = progress?.last_played === today;
    const completedLessonIds = new Set(
        lessonProgress.filter((row) => row.completed).map((row) => row.lesson_id),
    );
    const orderedLessons = LEVELS.flatMap((lessonLevel) =>
        lessons.filter((lesson) => lesson.level === lessonLevel),
    );
    const completedCount = lessons.filter((lesson) => completedLessonIds.has(lesson.id)).length;
    const overallPct = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0;
    const nextLesson = orderedLessons.find((lesson) => !completedLessonIds.has(lesson.id)) ?? orderedLessons[0];
    const ctaLabel =
        completedCount >= lessons.length
            ? t.playAgain
            : completedCount > 0
                ? t.continueMission
                : t.startMission;

    const levelChipClass = (active: boolean) =>
        `inline-flex shrink-0 items-center rounded-full border-2 px-3 py-1 text-xs font-bold transition-colors ${active
            ? 'border-sky-500 bg-sky-500 text-white'
            : 'border-slate-200 bg-white text-slate-500 hover:border-sky-300 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-sky-500'
        }`;

    const layoutButtonClass = (active: boolean) =>
        `rounded-lg p-1.5 transition-colors ${active
            ? 'bg-sky-500 text-white'
            : 'text-slate-500 hover:text-sky-600 dark:text-slate-400 dark:hover:text-sky-300'
        }`;

    const levelOptions: { id: LessonLevel; label: string }[] = [
        { id: 'basic', label: t.levels.basic },
        { id: 'advanced', label: t.levels.advanced },
        { id: 'grammar', label: t.levels.grammar },
    ];

    const levelLessons = orderedLessons.filter((lesson) => lesson.level === level);
    const normalizedQuery = query.trim().toLowerCase();
    // Search covers every level, so a lesson is found from any tab.
    const visibleLessons = normalizedQuery
        ? orderedLessons.filter((lesson) => {
            const unit = t.units[lesson.id];
            return (
                unit.title.toLowerCase().includes(normalizedQuery) ||
                unit.desc.toLowerCase().includes(normalizedQuery)
            );
        })
        : levelLessons;
    const completedInLevel = levelLessons.filter((lesson) =>
        completedLessonIds.has(lesson.id),
    ).length;
    const levelPct = levelLessons.length > 0 ? Math.round((completedInLevel / levelLessons.length) * 100) : 0;

    const startDetailLesson = () => {
        if (!detailLesson) return;
        const id = detailLesson.id;
        setDetailLesson(null);
        onStartLesson(id);
    };

    return (
        <div className="min-h-screen bg-gradient-to-b from-sky-50 via-white to-emerald-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800">
            <header className="sticky top-0 z-10 bg-white/90 backdrop-blur border-b-2 border-slate-100 dark:bg-slate-900/90 dark:border-slate-800">
                <div className="max-w-2xl mx-auto px-4 h-16 flex items-center justify-between">
                    <div className="flex min-w-0 items-center gap-2">
                        <div className="w-9 h-9 shrink-0 rounded-xl bg-gradient-to-br from-emerald-400 to-sky-400 flex items-center justify-center">
                            <BookOpen className="w-5 h-5 text-white" />
                        </div>
                        <span className="truncate font-extrabold text-slate-800 text-lg dark:text-slate-100">{t.appName}</span>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            onClick={() => setCreditsOpen(true)}
                            aria-label={t.credit}
                            title={t.credit}
                            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-slate-200 text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
                        >
                            <Award className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => setTipsOpen(true)}
                            aria-label={t.tips}
                            title={t.tips}
                            className="flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-slate-200 px-2.5 text-sm font-semibold text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
                        >
                            <Info className="h-4 w-4" />
                            {t.tips}
                        </button>
                        <AnimateIcon>
                            <button
                                onClick={() => setSettingsOpen(true)}
                                className="flex min-h-[40px] items-center gap-1.5 rounded-xl border-2 border-slate-200 px-3 font-semibold text-sm text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-400 dark:hover:text-sky-300"
                            >
                                <AnimatedSettingsIcon size={16} />
                                {t.settings}
                            </button>
                        </AnimateIcon>
                    </div>
                </div>
            </header>

            <main className="max-w-2xl mx-auto px-4 pb-16">
                <HomeHero
                    t={t}
                    progress={progress}
                    error={error}
                    playedToday={playedToday}
                    nextLesson={nextLesson}
                    ctaLabel={ctaLabel}
                    completedCount={completedCount}
                    totalLessons={lessons.length}
                    overallPct={overallPct}
                    onStartNext={() => onStartLesson(nextLesson.id)}
                />

                <div className="mt-8 mb-3 flex items-center justify-between gap-2">
                    <h2 className="text-lg font-extrabold text-slate-700 dark:text-slate-200">{t.selectLesson}</h2>
                    <div className="flex items-center gap-0.5 rounded-xl border-2 border-slate-200 p-0.5 dark:border-slate-700">
                        <button
                            onClick={() => changeLayout('list')}
                            className={layoutButtonClass(layout === 'list')}
                            aria-label={t.listView}
                            aria-pressed={layout === 'list'}
                        >
                            <ListIcon className="w-4 h-4" />
                        </button>
                        <button
                            onClick={() => changeLayout('grid')}
                            className={layoutButtonClass(layout === 'grid')}
                            aria-label={t.gridView}
                            aria-pressed={layout === 'grid'}
                        >
                            <LayoutGrid className="w-4 h-4" />
                        </button>
                    </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="shrink-0 text-[11px] font-extrabold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                        {t.level}
                    </span>
                    {levelOptions.map((option) => {
                        const count = lessons.filter((lesson) => lesson.level === option.id).length;
                        return (
                            <motion.button
                                key={option.id}
                                onClick={() => setLevel(option.id)}
                                className={levelChipClass(level === option.id)}
                                aria-pressed={level === option.id}
                                whileTap={{ scale: 0.95 }}
                            >
                                {option.label}
                                <span
                                    className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${level === option.id
                                        ? 'bg-white/20'
                                        : 'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400'
                                        }`}
                                >
                                    {count}
                                </span>
                            </motion.button>
                        );
                    })}
                    <div className="ml-auto flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-700">
                            <motion.div
                                className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-sky-400"
                                initial={{ width: 0 }}
                                animate={{ width: `${levelPct}%` }}
                                transition={{ duration: 0.6, ease: 'easeOut' }}
                            />
                        </div>
                        <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                            {completedInLevel}/{levelLessons.length}
                        </span>
                    </div>
                </div>
                <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center">
                    <label className="relative flex-1">
                        <span className="sr-only">{t.searchPlaceholder}</span>
                        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder={t.searchPlaceholder}
                            className="w-full rounded-2xl border-2 border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm font-semibold text-slate-700 outline-none transition-colors placeholder:font-medium placeholder:text-slate-400 focus:border-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:focus:border-sky-400"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label={t.clearSearch}
                                className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                            >
                                <X className="h-4 w-4" />
                            </button>
                        )}
                    </label>
                    {normalizedQuery && (
                        <p className="shrink-0 text-xs font-bold text-slate-500 dark:text-slate-400">
                            {t.searchResults}: {visibleLessons.length}
                        </p>
                    )}
                </div>

                <motion.div
                    key={level}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                >
                        <div className="mt-6 mb-2 flex items-center gap-2">
                            <h3 className="text-sm font-extrabold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                {normalizedQuery ? t.searchPlaceholder : t.levels[level]}
                            </h3>
                            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
                            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500">
                                {normalizedQuery
                                    ? `${visibleLessons.length} ${t.lessons}`
                                    : `${completedInLevel}/${levelLessons.length} ${t.lessons}`}
                            </span>
                        </div>
                        {visibleLessons.length === 0 ? (
                            <div className="rounded-2xl border-2 border-dashed border-slate-200 px-6 py-10 text-center dark:border-slate-700">
                                <p className="font-bold text-slate-600 dark:text-slate-300">{t.noResults}</p>
                                <p className="mt-1 text-sm text-slate-400 dark:text-slate-500">{t.noResultsHint}</p>
                                <button
                                    type="button"
                                    onClick={() => setQuery('')}
                                    className="mt-4 min-h-[44px] rounded-xl border-2 border-slate-200 px-4 text-sm font-bold text-sky-600 transition-colors hover:border-sky-300 hover:bg-sky-50 dark:border-slate-600 dark:text-sky-300 dark:hover:bg-sky-500/10"
                                >
                                    {t.clearSearch}
                                </button>
                            </div>
                        ) : (
                            <div className={`grid gap-3 ${layout === 'grid' ? 'grid-cols-2' : ''}`}>
                                {visibleLessons.map((lesson, index) => (
                                    <LessonCard
                                        key={lesson.id}
                                        lesson={lesson}
                                        index={index}
                                        layout={layout}
                                        progress={lessonProgress.find((row) => row.lesson_id === lesson.id) ?? null}
                                        completed={completedLessonIds.has(lesson.id)}
                                        t={t}
                                        onStart={() => onStartLesson(lesson.id)}
                                        onShowDetails={() => setDetailLesson(lesson)}
                                    />
                                ))}
                            </div>
                        )}
                </motion.div>

            </main>

            <AnimatePresence>
                {settingsOpen && <SettingsModal onClose={() => setSettingsOpen(false)} />}
            </AnimatePresence>
            <AnimatePresence>
                {creditsOpen && <CreditModal onClose={() => setCreditsOpen(false)} />}
            </AnimatePresence>
            <AnimatePresence>
                {tipsOpen && <TipsDialog onClose={() => setTipsOpen(false)} />}
            </AnimatePresence>
            <AnimatePresence>
                {detailLesson && (
                    <LessonDetailDialog
                        lesson={detailLesson}
                        progress={lessonProgress.find((row) => row.lesson_id === detailLesson.id) ?? null}
                        onClose={() => setDetailLesson(null)}
                        onStart={startDetailLesson}
                    />
                )}
            </AnimatePresence>
            <AnimatePresence>
                {secretOpen && <SecretDialog onClose={() => setSecretOpen(false)} />}
            </AnimatePresence>
        </div>
    );
}
