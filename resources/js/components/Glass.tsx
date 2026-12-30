import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion';
import type { MouseEvent, PointerEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

/* ------------------------------------------------------------------
   Motion tokens — shared easing & durations (150ms–350ms)
   ------------------------------------------------------------------ */
export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const DUR = { fast: 0.15, base: 0.25, slow: 0.35 } as const;

/* ------------------------------------------------------------------
   PageTransition — fade + slight upward slide (y: 10 → 0)
   ------------------------------------------------------------------ */
export function PageTransition({ children, className = '' }: { children: ReactNode; className?: string }) {
    const reduce = useReducedMotion();
    return (
        <motion.div
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduce ? 0 : -6 }}
            transition={{ duration: DUR.base, ease: EASE_OUT }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

/* ------------------------------------------------------------------
   Reveal — staggered entrance for lists / cards
   ------------------------------------------------------------------ */
export function Reveal({
    children,
    delay = 0,
    className = '',
    as = 'div',
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
    as?: 'div' | 'li' | 'section' | 'tr';
}) {
    const reduce = useReducedMotion();
    const Comp = as === 'li' ? motion.li : as === 'section' ? motion.section : as === 'tr' ? motion.tr : motion.div;
    return (
        <Comp
            initial={{ opacity: 0, y: reduce ? 0 : 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: DUR.base, ease: EASE_OUT, delay }}
            className={className}
        >
            {children}
        </Comp>
    );
}

/* ------------------------------------------------------------------
   AmbientCanvas — layered mesh gradient + slow drifting glow orbs
   ------------------------------------------------------------------ */
export function AmbientCanvas({ children, className = '' }: { children?: ReactNode; className?: string }) {
    const reduce = useReducedMotion();
    return (
        <div className={`sims-canvas relative isolate min-h-screen overflow-hidden ${className}`}>
            <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
                <span
                    className={`sims-orb sims-orb-emerald -top-40 -left-32 size-[540px] ${reduce ? '' : 'sims-orb-drift'}`}
                    style={{ opacity: 0.9 }}
                />
                <span
                    className={`sims-orb sims-orb-sky top-24 right-[-180px] size-[480px] ${reduce ? '' : 'sims-orb-drift-slow'}`}
                />
                <span
                    className={`sims-orb sims-orb-gold bottom-[-200px] left-1/3 size-[420px] ${reduce ? '' : 'sims-orb-drift'}`}
                    style={{ animationDelay: '-12s' }}
                />
            </div>
            {children}
        </div>
    );
}

/* ------------------------------------------------------------------
   NumberCounter — animated KPI counter (tabular numerals)
   ------------------------------------------------------------------ */
export function NumberCounter({
    value,
    suffix = '',
    decimals = 0,
    className = '',
}: {
    value: number;
    suffix?: string;
    decimals?: number;
    className?: string;
}) {
    const reduce = useReducedMotion();
    const mv = useMotionValue(reduce ? value : 0);
    const spring = useSpring(mv, { stiffness: 90, damping: 22, mass: 0.8 });
    const text = useTransform(spring, (v) => `${v.toFixed(decimals)}${suffix}`);
    const [display, setDisplay] = useState(reduce ? value : 0);

    useEffect(() => {
        if (reduce) {
            setDisplay(value);
            return;
        }
        mv.set(value);
    }, [value, reduce, mv]);

    useEffect(() => {
        if (reduce) return;
        const unsub = text.on('change', (v) => setDisplay(Number.parseFloat(v)));
        return () => unsub();
    }, [text, reduce]);

    return (
        <span className={`sims-num inline-flex items-baseline ${className}`} aria-label={`${value}${suffix}`}>
            {Number.isFinite(display) ? display.toFixed(decimals) : value.toFixed(decimals)}
            {suffix}
        </span>
    );
}

/* ------------------------------------------------------------------
   SpecularCard — pointer-tracking glass highlight on KPI cards
   ------------------------------------------------------------------ */
export function SpecularCard({ children, className = '' }: { children: ReactNode; className?: string }) {
    const reduce = useReducedMotion();
    const ref = useRef<HTMLDivElement | null>(null);
    const mx = useMotionValue(50);
    const my = useMotionValue(0);
    const spotlight = useTransform(
        [mx, my],
        ([x, y]: number[]) => `radial-gradient(320px circle at ${x}% ${y}%, rgba(255,255,255,0.16), transparent 46%)`,
    );

    const onMove = (e: PointerEvent<HTMLDivElement>) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 100);
        my.set(((e.clientY - r.top) / r.height) * 100);
    };

    return (
        <motion.div
            ref={ref}
            onPointerMove={reduce ? undefined : onMove}
            whileHover={reduce ? undefined : { y: -2 }}
            transition={{ duration: DUR.fast, ease: EASE_OUT }}
            className={`group relative overflow-hidden sims-card ${className}`}
        >
            {!reduce && (
                <motion.div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{ background: spotlight }}
                />
            )}
            <div className="relative z-10">{children}</div>
        </motion.div>
    );
}

/* ------------------------------------------------------------------
   GlassModal — heavy frosted-glass dialog with scrim
   Props: open, onClose, title, subtitle?, children, footer?, size?
   ------------------------------------------------------------------ */
export function GlassModal({
    open,
    onClose,
    title,
    subtitle,
    children,
    footer,
    size = 'md',
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    children: ReactNode;
    footer?: ReactNode;
    size?: 'sm' | 'md' | 'lg';
}) {
    const reduce = useReducedMotion();
    const widths = { sm: 'max-w-md', md: 'max-w-xl', lg: 'max-w-3xl' } as const;

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, onClose]);

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-[70] flex items-center justify-center p-4"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DUR.fast, ease: EASE_OUT }}
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                >
                    <div className="absolute inset-0 bg-[var(--scrim)] backdrop-blur-sm" onClick={onClose} />
                    <motion.div
                        initial={{ opacity: 0, y: reduce ? 0 : 14, scale: reduce ? 1 : 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: reduce ? 0 : 8, scale: reduce ? 1 : 0.98 }}
                        transition={{ duration: DUR.base, ease: EASE_OUT }}
                        className={`sims-glass-heavy relative z-10 w-full ${widths[size]} overflow-hidden`}
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-subtle px-5 py-4">
                            <div>
                                <h2 className="text-base font-bold tracking-tight text-strong">{title}</h2>
                                {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
                            </div>
                            <button
                                onClick={onClose}
                                aria-label="Tutup dialog"
                                className="rounded-lg p-1.5 text-muted transition hover:bg-[var(--surface-muted)] hover:text-strong"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                >
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>
                        {footer && (
                            <div className="flex items-center justify-end gap-2 border-t border-subtle px-5 py-3">
                                {footer}
                            </div>
                        )}
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/* ------------------------------------------------------------------
   GlassDrawer — right-side heavy frosted panel
   ------------------------------------------------------------------ */
export function GlassDrawer({
    open,
    onClose,
    title,
    children,
    footer,
    width = 'w-full max-w-md',
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    children: ReactNode;
    footer?: ReactNode;
    width?: string;
}) {
    const reduce = useReducedMotion();
    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    className="fixed inset-0 z-[70] flex justify-end"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: DUR.fast, ease: EASE_OUT }}
                    role="dialog"
                    aria-modal="true"
                    aria-label={title}
                >
                    <div className="absolute inset-0 bg-[var(--scrim)]" onClick={onClose} />
                    <motion.aside
                        initial={{ x: reduce ? 0 : '100%', opacity: 0 }}
                        animate={{ x: 0, opacity: 1 }}
                        exit={{ x: reduce ? 0 : '100%', opacity: 0 }}
                        transition={{ duration: DUR.slow, ease: EASE_OUT }}
                        className={`sims-glass-heavy relative z-10 flex h-full flex-col ${width} rounded-r-none`}
                    >
                        <div className="flex items-center justify-between border-b border-subtle px-5 py-4">
                            <h2 className="text-base font-bold text-strong">{title}</h2>
                            <button
                                onClick={onClose}
                                aria-label="Tutup panel"
                                className="rounded-lg p-1.5 text-muted hover:bg-[var(--surface-muted)] hover:text-strong"
                            >
                                <svg
                                    width="16"
                                    height="16"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                >
                                    <path d="M18 6 6 18M6 6l12 12" />
                                </svg>
                            </button>
                        </div>
                        <div className="sims-scroll flex-1 overflow-y-auto px-5 py-4">{children}</div>
                        {footer && (
                            <div className="flex items-center justify-end gap-2 border-t border-subtle px-5 py-3">
                                {footer}
                            </div>
                        )}
                    </motion.aside>
                </motion.div>
            )}
        </AnimatePresence>
    );
}

/* ------------------------------------------------------------------
   LivePulseDot — green live pulse for WA status (Delivered/Active)
   ------------------------------------------------------------------ */
export function LivePulseDot({ tone = 'emerald', label }: { tone?: 'emerald' | 'gold' | 'red'; label?: string }) {
    const colors = {
        emerald: 'var(--accent-glow)',
        gold: 'var(--gold-bright)',
        red: 'var(--status-danger)',
    } as const;
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className="sims-live-dot" style={{ background: colors[tone] }} aria-hidden="true" />
            {label && <span className="text-xs font-medium text-muted">{label}</span>}
        </span>
    );
}

/* ------------------------------------------------------------------
   AutosaveIndicator — pulsing dot → green check
   ------------------------------------------------------------------ */
export function AutosaveIndicator({ state }: { state: 'saving' | 'saved' | 'error' }) {
    const label = state === 'saving' ? 'Menyimpan…' : state === 'saved' ? 'Tersimpan' : 'Gagal menyimpan';
    return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted" aria-live="polite">
            {state === 'saving' && (
                <motion.span
                    className="inline-block size-2 rounded-full bg-[var(--gold-bright)]"
                    animate={{ scale: [1, 1.35, 1], opacity: [0.6, 1, 0.6] }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: EASE_OUT }}
                />
            )}
            {state === 'saved' && (
                <motion.svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="var(--accent-glow)"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ duration: DUR.base, ease: EASE_OUT }}
                >
                    <path d="M20 6 9 17l-5-5" />
                </motion.svg>
            )}
            {state === 'error' && <span className="size-2 rounded-full bg-[var(--status-danger)]" />}
            {label}
        </span>
    );
}

/* ------------------------------------------------------------------
   DensitySwitcher — segmented control with shared layoutId pill
   ------------------------------------------------------------------ */
export function DensitySwitcher({
    value,
    onChange,
    options,
    groupId = 'density',
}: {
    value: string;
    onChange: (v: string) => void;
    options: { value: string; label: string }[];
    groupId?: string;
}) {
    const reduce = useReducedMotion();
    return (
        <div
            className="sims-glass-pill inline-flex items-center gap-0.5 p-1"
            role="tablist"
            aria-label="Kepadatan tabel"
        >
            {options.map((opt) => {
                const active = value === opt.value;
                return (
                    <button
                        key={opt.value}
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(opt.value)}
                        className={`relative rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                            active ? 'text-[var(--accent-contrast)]' : 'text-muted hover:text-strong'
                        }`}
                    >
                        {active && (
                            <motion.span
                                layoutId={`${groupId}-pill`}
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                className="absolute inset-0 rounded-full bg-[var(--accent)]"
                                style={reduce ? { transition: 'none' } : undefined}
                            />
                        )}
                        <span className="relative z-10">{opt.label}</span>
                    </button>
                );
            })}
        </div>
    );
}

/* ------------------------------------------------------------------
   GlassTabs — tabs with shared layoutId glass pill
   ------------------------------------------------------------------ */
export function GlassTabs({
    value,
    onChange,
    tabs,
    idPrefix = 'tabs',
}: {
    value: string;
    onChange: (v: string) => void;
    tabs: { value: string; label: string; icon?: ReactNode }[];
    idPrefix?: string;
}) {
    return (
        <div className="sims-glass-pill inline-flex max-w-full items-center gap-0.5 overflow-x-auto p-1" role="tablist">
            {tabs.map((tab) => {
                const active = value === tab.value;
                return (
                    <button
                        key={tab.value}
                        role="tab"
                        aria-selected={active}
                        onClick={() => onChange(tab.value)}
                        className={`relative inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                            active ? 'text-strong' : 'text-muted hover:text-strong'
                        }`}
                    >
                        {active && (
                            <motion.span
                                layoutId={`${idPrefix}-pill`}
                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                className="absolute inset-0 rounded-full bg-[var(--surface-card)] shadow-[var(--shadow-card),var(--glass-highlight)] ring-1 ring-[var(--border-subtle)]"
                            />
                        )}
                        <span className="relative z-10 inline-flex items-center gap-1.5">
                            {tab.icon}
                            {tab.label}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}

/* ------------------------------------------------------------------
   TactileButton wrapper — press scale 0.98
   ------------------------------------------------------------------ */
export function Pressable({
    children,
    className = '',
    onClick,
}: {
    children: ReactNode;
    className?: string;
    onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
}) {
    const reduce = useReducedMotion();
    return (
        <motion.button
            type="button"
            onClick={onClick}
            whileTap={reduce ? undefined : { scale: 0.98 }}
            transition={{ duration: DUR.fast, ease: EASE_OUT }}
            className={className}
        >
            {children}
        </motion.button>
    );
}
