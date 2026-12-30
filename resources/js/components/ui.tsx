import { usePage } from '@inertiajs/react';
import type {
    ButtonHTMLAttributes,
    InputHTMLAttributes,
    ReactNode,
    SelectHTMLAttributes,
    TextareaHTMLAttributes,
} from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT } from './Glass';

/* ------------------------------------------------------------------
   Primitives — token-bound (light/dark via CSS variables)
   ------------------------------------------------------------------ */

export function Card({
    title,
    subtitle,
    actions,
    children,
    className = '',
    padded = true,
}: {
    title?: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
    className?: string;
    padded?: boolean;
}) {
    return (
        <section className={`sims-card ${padded ? 'p-5' : ''} ${className}`}>
            {(title || actions) && (
                <div
                    className={`flex items-start justify-between gap-3 ${padded ? 'mb-4' : 'border-b border-subtle px-5 py-4'}`}
                >
                    <div>
                        {title && <h2 className="text-sm font-bold tracking-tight text-strong">{title}</h2>}
                        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

const statTones: Record<string, string> = {
    slate: 'bg-[#1e293b] text-white',
    emerald: 'bg-[#2e7d32] text-white',
    gold: 'bg-[#f2b705] text-slate-900',
    navy: 'bg-[#0f2744] text-white',
};

export function Stat({ label, value, tone = 'slate' }: { label: string; value: string | number; tone?: string }) {
    return (
        <div className={`rounded-2xl p-5 ${statTones[tone] ?? statTones.slate}`}>
            <p className="text-[11px] font-semibold uppercase tracking-wider opacity-70">{label}</p>
            <p className="mt-2 text-2xl font-extrabold tabular-nums">{value}</p>
        </div>
    );
}

export function Field({
    label,
    error,
    hint,
    children,
}: {
    label: string;
    error?: string;
    hint?: string;
    children: ReactNode;
}) {
    return (
        <label className="block">
            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</span>
            {children}
            {hint && !error && <span className="mt-1 block text-xs text-faint">{hint}</span>}
            {error && <span className="mt-1 block text-xs font-medium text-[var(--status-danger)]">{error}</span>}
        </label>
    );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={`sims-input ${props.className ?? ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
    return <select {...props} className={`sims-input ${props.className ?? ''}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea {...props} className={`sims-input ${props.className ?? ''}`} />;
}

export function Button({
    children,
    variant = 'primary',
    size = 'md',
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: 'primary' | 'secondary' | 'danger' | 'gold' | 'ghost';
    size?: 'sm' | 'md';
}) {
    const reduce = useReducedMotion();
    const variants: Record<string, string> = {
        primary:
            'bg-[var(--accent)] text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] shadow-[0_8px_20px_-8px_var(--accent-glow)]',
        secondary:
            'border border-subtle bg-[var(--surface-subtle)] text-strong hover:bg-[var(--surface-muted)] backdrop-blur-xl',
        danger: 'bg-[var(--status-danger)] text-white hover:opacity-90',
        gold: 'bg-[var(--gold)] text-slate-900 hover:brightness-95',
        ghost: 'text-body hover:bg-[var(--surface-muted)]',
    };
    const sizes: Record<string, string> = {
        sm: 'px-2.5 py-1.5 text-xs',
        md: 'px-4 py-2 text-sm',
    };
    return (
        <motion.button
            {...(props as React.ComponentProps<typeof motion.button>)}
            whileTap={reduce || props.disabled ? undefined : { scale: 0.98 }}
            transition={{ duration: 0.15, ease: EASE_OUT }}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${sizes[size]} ${props.className ?? ''}`}
        >
            {children}
        </motion.button>
    );
}

const badgeTones: Record<string, string> = {
    slate: 'bg-[var(--surface-muted)] text-body',
    emerald: 'bg-[var(--status-success-soft)] text-[var(--status-success)]',
    gold: 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
    red: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
    navy: 'bg-[var(--status-info-soft)] text-[var(--status-info)]',
};

export function Badge({
    children,
    tone = 'slate',
    dot = false,
    className = '',
}: {
    children: ReactNode;
    tone?: string;
    dot?: boolean | 'live';
    className?: string;
}) {
    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap ${badgeTones[tone] ?? badgeTones.slate} ${className}`}
        >
            {dot === 'live' && <span className="sims-live-dot bg-current" aria-hidden="true" />}
            {dot === true && <span className="size-1.5 rounded-full bg-current" />}
            {children}
        </span>
    );
}

/** Jenjang badge — SD blue, SMP violet, SMA teal, SMK amber. */
export function JenjangBadge({ jenjang, className = '' }: { jenjang: string; className?: string }) {
    const styles: Record<string, string> = {
        SD: 'bg-[var(--jenjang-sd)]/12 text-[var(--jenjang-sd)] ring-1 ring-[var(--jenjang-sd)]/20',
        SMP: 'bg-[var(--jenjang-smp)]/12 text-[var(--jenjang-smp)] ring-1 ring-[var(--jenjang-smp)]/20',
        SMA: 'bg-[var(--jenjang-sma)]/12 text-[var(--jenjang-sma)] ring-1 ring-[var(--jenjang-sma)]/20',
        SMK: 'bg-[var(--jenjang-smk)]/16 text-[var(--jenjang-smk)] ring-1 ring-[var(--gold-bright)]/35',
    };
    return (
        <span
            className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold tracking-wide ${styles[jenjang] ?? styles.SD} ${className}`}
        >
            {jenjang}
        </span>
    );
}

export function Flash() {
    const page = usePage();
    const flash = (page as unknown as { flash?: { toast?: string } }).flash;
    const errors = (page.props as unknown as { errors?: Record<string, string> }).errors;
    const toast = flash?.toast;
    const errorList = errors ? Object.values(errors) : [];

    return (
        <>
            {typeof toast === 'string' && (
                <div className="sims-animate-in mb-4 rounded-xl border border-[var(--status-success)]/30 bg-[var(--status-success-soft)] px-4 py-3 text-sm font-medium text-[var(--status-success)]">
                    {toast}
                </div>
            )}
            {errorList.length > 0 && (
                <div className="sims-animate-in mb-4 rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] px-4 py-3 text-sm text-[var(--status-danger)]">
                    {errorList.map((err, i) => (
                        <p key={i}>{err}</p>
                    ))}
                </div>
            )}
        </>
    );
}

/* ------------------------------------------------------------------
   Loading & empty states
   ------------------------------------------------------------------ */

export function Skeleton({ className = '' }: { className?: string }) {
    return <div className={`sims-skeleton ${className}`} />;
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
    return (
        <div className="space-y-2" aria-hidden="true">
            {Array.from({ length: rows }).map((_, r) => (
                <div key={r} className="grid gap-3" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0,1fr))` }}>
                    {Array.from({ length: cols }).map((_, c) => (
                        <Skeleton key={c} className="h-8" />
                    ))}
                </div>
            ))}
        </div>
    );
}

export function EmptyState({
    icon,
    title,
    description,
    primary,
    secondary,
}: {
    icon?: ReactNode;
    title: string;
    description: string;
    primary?: { label: string; onClick: () => void };
    secondary?: { label: string; onClick: () => void };
}) {
    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-strong bg-[var(--surface-subtle)] px-6 py-10 text-center">
            {icon && (
                <div className="mb-3 flex size-12 items-center justify-center rounded-2xl bg-[var(--surface-muted)] text-muted">
                    {icon}
                </div>
            )}
            <h3 className="text-sm font-bold text-strong">{title}</h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>
            {(primary || secondary) && (
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    {primary && (
                        <Button type="button" size="sm" onClick={primary.onClick}>
                            {primary.label}
                        </Button>
                    )}
                    {secondary && (
                        <Button type="button" size="sm" variant="secondary" onClick={secondary.onClick}>
                            {secondary.label}
                        </Button>
                    )}
                </div>
            )}
        </div>
    );
}
