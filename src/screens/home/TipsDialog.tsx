import { useEffect, useRef } from 'react';
import { motion } from 'motion/react';
import { Info, X } from '@/components/icons';
import { useLang } from '@/context/LangContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';

interface TipsDialogProps {
    onClose: () => void;
}

export default function TipsDialog({ onClose }: TipsDialogProps) {
    const { t } = useLang();
    const dialogRef = useRef<HTMLDivElement>(null);
    useFocusTrap(dialogRef);

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [onClose]);

    return (
        <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm"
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
                aria-label={t.tips}
                className="w-full max-w-3xl overflow-hidden rounded-3xl border-2 border-slate-100 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-800"
                onClick={(event) => event.stopPropagation()}
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.97, y: 8 }}
                transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            >
                <div className="flex items-center justify-between p-4">
                    <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-800 dark:text-slate-100">
                        <Info className="h-5 w-5 text-sky-500" />
                        {t.tips}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        aria-label={t.close}
                        className="rounded-xl p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-700 dark:hover:text-slate-200"
                    >
                        <X className="h-5 w-5" />
                    </button>
                </div>
                <video
                    className="aspect-video w-full bg-black"
                    src="/Rickroll.mp4"
                    controls
                    autoPlay
                    playsInline
                />
            </motion.div>
        </motion.div>
    );
}
