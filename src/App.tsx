import { useEffect, useState } from 'react';
import { motion, MotionConfig } from 'motion/react';
import { LangProvider } from '@/context/LangContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { VoiceProvider } from '@/context/VoiceContext';
import Home from '@/screens/Home';
import Quiz from '@/screens/Quiz';

// No exit animation here: AnimatePresence mode="wait" can keep the old screen
// mounted forever if the exit animation never completes, so screen changes use
// a plain keyed swap with an enter animation only.
const screenMotion = {
    initial: { opacity: 0, y: 16 },
    animate: {
        opacity: 1,
        y: 0,
        transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const },
    },
};

function AppShell() {
    const [lessonId, setLessonId] = useState<number | null>(null);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, [lessonId]);

    return lessonId !== null ? (
        <motion.div key={`quiz-${lessonId}`} {...screenMotion}>
            <Quiz
                key={lessonId}
                lessonId={lessonId}
                onExit={() => setLessonId(null)}
            />
        </motion.div>
    ) : (
        <motion.div key="home" {...screenMotion}>
            <Home onStartLesson={setLessonId} />
        </motion.div>
    );
}

export default function App() {
    return (
        <MotionConfig reducedMotion="user">
            <ThemeProvider>
                <LangProvider>
                    <VoiceProvider>
                        <AppShell />
                    </VoiceProvider>
                </LangProvider>
            </ThemeProvider>
        </MotionConfig>
    );
}
