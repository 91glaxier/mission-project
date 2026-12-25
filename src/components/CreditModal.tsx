import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Award, X } from '@/components/icons';
import { useLang } from '@/context/LangContext';
import { developers } from '@/lib/i18n';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface CreditModalProps {
    onClose: () => void;
}

export default function CreditModal({ onClose }: CreditModalProps) {
    const { t } = useLang();
    const dialogRef = useRef<HTMLDivElement>(null);
    useFocusTrap(dialogRef);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        document.addEventListener('keydown', onKeyDown);
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = previousOverflow;
        };
    }, [onClose]);

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
        >
            <motion.div
                ref={dialogRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={t.credit}
                className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-3xl border-2 border-slate-100 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-800"
                onClick={(e) => e.stopPropagation()}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            >
                <div className="flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-800 dark:text-slate-100">
                        <Award className="w-5 h-5 text-sky-500" />
                        {t.credit}
                    </h2>
                    <button
                        onClick={onClose}
                        aria-label={t.close}
                        className="rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <div className="mt-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-sky-500 p-4 text-white">
                    <p className="font-extrabold">{t.appName}</p>
                    <p className="mt-1 text-sm font-medium text-emerald-50">{t.tagline}</p>
                </div>

                <p className="mt-5 text-sm font-extrabold uppercase tracking-wide text-slate-400 dark:text-slate-500">
                    {t.developers}
                </p>
                <ul className="mt-3 grid grid-cols-1 gap-y-2 sm:grid-cols-2 sm:gap-x-4">
                    {developers.map((name, i) => (
                        <li
                            key={name}
                            className="flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300"
                        >
                            <span className="w-5 h-5 shrink-0 rounded-full bg-gradient-to-br from-emerald-400 to-sky-400 text-white text-[10px] flex items-center justify-center font-bold">
                                {i + 1}
                            </span>
                            {name}
                        </li>
                    ))}
                </ul>
            </motion.div>
        </motion.div>
    );
}
