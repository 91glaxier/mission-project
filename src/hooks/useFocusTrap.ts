import { useEffect, type RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    'video[controls]',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Keeps keyboard focus inside a dialog while it is open, and returns focus to
 * the element that had it before the dialog opened.
 */
export function useFocusTrap(containerRef: RefObject<HTMLElement | null>, active = true) {
    useEffect(() => {
        if (!active) return;
        const container = containerRef.current;
        if (!container) return;

        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        if (!container.contains(document.activeElement)) {
            container.focus({ preventScroll: true });
        }

        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'Tab') return;
            const focusables = Array.from(
                container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
            ).filter((el) => el.getClientRects().length > 0);

            if (focusables.length === 0) {
                event.preventDefault();
                container.focus({ preventScroll: true });
                return;
            }

            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const current = document.activeElement;

            if (event.shiftKey) {
                if (current === first || !container.contains(current)) {
                    event.preventDefault();
                    last.focus();
                }
            } else if (current === last || !container.contains(current)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            if (previous && previous.isConnected) {
                previous.focus({ preventScroll: true });
            }
        };
    }, [containerRef, active]);
}
