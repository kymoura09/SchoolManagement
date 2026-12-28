import { usePage } from '@inertiajs/react';
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';

export function Card({
    title,
    subtitle,
    actions,
    children,
    className = '',
}: {
    title?: string;
    subtitle?: string;
    actions?: ReactNode;
    children: ReactNode;
    className?: string;
}) {
    return (
        <section className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm ${className}`}>
            {(title || actions) && (
                <div className="mb-4 flex items-start justify-between gap-3">
                    <div>
                        {title && <h2 className="text-base font-semibold text-slate-800">{title}</h2>}
                        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
                    </div>
                    {actions}
                </div>
            )}
            {children}
        </section>
    );
}

export function Stat({ label, value, tone = 'slate' }: { label: string; value: string | number; tone?: string }) {
    const tones: Record<string, string> = {
        slate: 'bg-[#1e293b] text-white',
        emerald: 'bg-[#2e7d32] text-white',
        gold: 'bg-[#f2b705] text-slate-900',
        navy: 'bg-[#0f2744] text-white',
    };
    return (
        <div className={`rounded-2xl p-5 shadow-sm ${tones[tone] ?? tones.slate}`}>
            <p className="text-xs font-medium uppercase tracking-wide opacity-75">{label}</p>
            <p className="mt-2 text-2xl font-bold">{value}</p>
        </div>
    );
}

export function Field({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
    return (
        <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</span>
            {children}
            {error && <span className="mt-1 block text-xs font-medium text-red-600">{error}</span>}
        </label>
    );
}

const inputClass =
    'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none transition focus:border-[#2e7d32] focus:ring-2 focus:ring-[#2e7d32]/20';

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
    return <input {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
    return <select {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
    return <textarea {...props} className={`${inputClass} ${props.className ?? ''}`} />;
}

export function Button({
    children,
    variant = 'primary',
    ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'gold' }) {
    const variants = {
        primary: 'bg-[#2e7d32] text-white hover:bg-[#256628]',
        secondary: 'bg-slate-100 text-slate-700 hover:bg-slate-200',
        danger: 'bg-red-600 text-white hover:bg-red-700',
        gold: 'bg-[#f2b705] text-slate-900 hover:bg-[#d9a404]',
    };
    return (
        <button
            {...props}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant]} ${props.className ?? ''}`}
        >
            {children}
        </button>
    );
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: string }) {
    const tones: Record<string, string> = {
        slate: 'bg-slate-100 text-slate-700',
        emerald: 'bg-emerald-100 text-emerald-800',
        gold: 'bg-amber-100 text-amber-800',
        red: 'bg-red-100 text-red-700',
        navy: 'bg-blue-100 text-blue-800',
    };
    return (
        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone] ?? tones.slate}`}>
            {children}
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
                <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
                    {toast}
                </div>
            )}
            {errorList.length > 0 && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {errorList.map((err, i) => (
                        <p key={i}>{err}</p>
                    ))}
                </div>
            )}
        </>
    );
}
