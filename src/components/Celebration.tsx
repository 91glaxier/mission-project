import { useEffect, useMemo } from 'react';
import { useReducedMotion } from 'motion/react';

const COLORS = ['#34d399', '#38bdf8', '#fbbf24', '#fb7185', '#f97316', '#4ade80'];

interface CelebrationProps {
    streak: number;
    onDone: () => void;
}

interface Particle {
    tx: number;
    ty: number;
    size: number;
    width: number;
    height: number;
    color: string;
    radius: string;
    rot: number;
    duration: number;
    delay: number;
}

function makeParticles(streak: number, count: number): Particle[] {
    return Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + Math.random() * 0.6;
        const dist = 110 + Math.random() * (160 + streak * 15);
        const tx = Math.cos(angle) * dist;
        const ty = Math.sin(angle) * dist - 60;
        const size = 8 + Math.random() * 8;
        const round = i % 3 !== 0;
        return {
            tx,
            ty,
            size,
            width: size,
            height: round ? size : size * 0.6,
            color: COLORS[i % COLORS.length],
            radius: round ? '50%' : '2px',
            rot: Math.random() * 540 - 270,
            duration: 0.9 + Math.random() * 0.5,
            delay: Math.random() * 0.15,
        };
    });
}

export default function Celebration({ streak, onDone }: CelebrationProps) {
    const prefersReducedMotion = useReducedMotion();
    const count = Math.min(60, 12 + streak * 3);
    const big = streak >= 7;
    const particles = useMemo(() => makeParticles(streak, count), [count, streak]);

    useEffect(() => {
        const t = setTimeout(onDone, 1500);
        return () => clearTimeout(t);
    }, [onDone]);

    if (prefersReducedMotion) return null;

    return (
        <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden">
            {big && <div className="absolute inset-0 bg-amber-100/40 animate-flash" />}
            {particles.map((particle, i) => (
                <span
                    key={i}
                    className="absolute left-1/2 top-1/2 animate-particle"
                    style={
                        {
                            width: particle.width,
                            height: particle.height,
                            backgroundColor: particle.color,
                            borderRadius: particle.radius,
                            '--tx': `${particle.tx}px`,
                            '--ty': `${particle.ty}px`,
                            '--rot': `${particle.rot}deg`,
                            animationDuration: `${particle.duration}s`,
                            animationDelay: `${particle.delay}s`,
                        } as React.CSSProperties
                    }
                />
            ))}
        </div>
    );
}
