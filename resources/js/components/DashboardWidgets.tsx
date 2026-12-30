import { ArrowDownRight, ArrowUpRight, Sparkles, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { NumberCounter, SpecularCard } from './Glass';

export interface KpiCardProps {
    label: string;
    value: string | number;
    hint?: string;
    icon: LucideIcon;
    tone?: 'emerald' | 'gold' | 'navy' | 'danger' | 'slate';
    delta?: { value: string; direction: 'up' | 'down'; positive: boolean };
}

const toneStyles: Record<string, string> = {
    emerald: 'bg-[var(--status-success-soft)] text-[var(--status-success)]',
    gold: 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]',
    navy: 'bg-[var(--status-info-soft)] text-[var(--status-info)]',
    danger: 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]',
    slate: 'bg-[var(--surface-muted)] text-muted',
};

export function KpiCard({ label, value, hint, icon: Icon, tone = 'slate', delta }: KpiCardProps) {
    const numeric = typeof value === 'number';
    const pctMatch = typeof value === 'string' && /^(\d+(?:\.\d+)?)%$/.exec(value);
    return (
        <SpecularCard className="p-4">
            <div className="flex items-start justify-between gap-2">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">{label}</p>
                <span
                    className={`flex size-8 shrink-0 items-center justify-center rounded-xl backdrop-blur-sm ${toneStyles[tone]} ring-1 ring-inset ring-white/10`}
                >
                    <Icon className="size-4" />
                </span>
            </div>
            <div className="mt-2 text-2xl font-extrabold text-strong">
                {numeric ? (
                    <NumberCounter value={value as number} />
                ) : pctMatch ? (
                    <NumberCounter value={Number(pctMatch[1])} suffix="%" />
                ) : (
                    <span className="sims-num">{value}</span>
                )}
            </div>
            <div className="mt-1 flex items-center gap-2 text-xs text-muted">
                {delta && (
                    <span
                        className={`inline-flex items-center gap-0.5 font-semibold ${
                            delta.positive ? 'text-[var(--status-success)]' : 'text-[var(--status-danger)]'
                        }`}
                    >
                        {delta.direction === 'up' ? (
                            <ArrowUpRight className="size-3.5" />
                        ) : (
                            <ArrowDownRight className="size-3.5" />
                        )}
                        {delta.value}
                    </span>
                )}
                {hint && <span className="truncate">{hint}</span>}
            </div>
        </SpecularCard>
    );
}

/**
 * AI-native executive summary bar: concise, actionable, inline (bukan chatbot).
 */
export function AiSummaryBar({ greeting, lines, action }: { greeting: string; lines: string[]; action?: ReactNode }) {
    if (lines.length === 0) return null;
    return (
        <div className="sims-animate-in relative overflow-hidden rounded-2xl border border-[var(--accent)]/25 bg-[var(--surface-card)] backdrop-blur-xl shadow-[var(--shadow-card),var(--glass-highlight)] p-4">
            <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-contrast)]">
                    <Sparkles className="size-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                        Ringkasan Harian AI
                        <span className="rounded-md bg-[var(--accent)]/12 px-1.5 py-0.5 text-[9px] font-semibold normal-case tracking-normal">
                            otomatis
                        </span>
                    </p>
                    <p className="mt-1 text-sm font-semibold text-strong">{greeting}</p>
                    <ul className="mt-2 space-y-1">
                        {lines.map((line, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm text-body">
                                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-[var(--accent)]" />
                                <span>{line}</span>
                            </li>
                        ))}
                    </ul>
                </div>
                {action && <div className="hidden shrink-0 sm:block">{action}</div>}
            </div>
        </div>
    );
}

export function Sparkline({ points, className = '' }: { points: number[]; className?: string }) {
    if (points.length < 2) return null;
    const max = Math.max(...points);
    const min = Math.min(...points);
    const span = max - min || 1;
    const w = 120;
    const h = 36;
    const coords = points.map((p, i) => `${(i / (points.length - 1)) * w},${h - ((p - min) / span) * (h - 6) - 3}`);
    const path = `M${coords.join(' L')}`;
    const area = `M0,${h} L${coords.join(' L')} L${w},${h} Z`;
    return (
        <svg
            viewBox={`0 0 ${w} ${h}`}
            className={`h-9 w-full ${className}`}
            preserveAspectRatio="none"
            aria-hidden="true"
        >
            <path d={area} fill="currentColor" opacity="0.12" />
            <path
                d={path}
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
            />
        </svg>
    );
}
