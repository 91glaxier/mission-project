/**
 * Animated wrapper icons adapted from Animate UI (https://animate-ui.com)
 * (MIT License). The icons themselves come from Iconify (Phosphor set).
 */
import { motion } from 'motion/react';
import { useAnimatedIconActive } from './icon-context';
import { Settings, Volume2 } from '@/components/icons';

interface IconProps {
    size?: number;
    className?: string;
}

export function AnimatedSettingsIcon({ size = 16, className }: IconProps) {
    const active = useAnimatedIconActive();

    return (
        <motion.span
            className={className}
            style={{ display: 'inline-flex' }}
            animate={active ? { rotate: [0, 90, 180] } : { rotate: 0 }}
            transition={{ duration: 1.25, ease: 'easeInOut' }}
            aria-hidden="true"
        >
            <Settings width={size} height={size} />
        </motion.span>
    );
}

export function AnimatedVolumeIcon({ size = 20, className }: IconProps) {
    const active = useAnimatedIconActive();

    return (
        <motion.span
            className={className}
            style={{ display: 'inline-flex' }}
            animate={active ? { opacity: [1, 0.4, 1], scale: [1, 0.85, 1] } : { opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, ease: 'easeInOut' }}
            aria-hidden="true"
        >
            <Volume2 width={size} height={size} />
        </motion.span>
    );
}
