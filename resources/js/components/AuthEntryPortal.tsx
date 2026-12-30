import { useForm } from '@inertiajs/react';
import { ArrowRight, Check, KeyRound, Lock, Mail, School, ShieldCheck, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassTabs, Reveal } from './Glass';
import { Field, Input, JenjangBadge } from './ui';
import type { ConfigFlags } from '../types/sims';

export type AuthMode = 'login' | 'register';

export interface AuthEntryPortalProps {
    /** Controlled mode. Falls back to the `?mode=register` query when omitted. */
    mode?: AuthMode;
    onModeChange?: (mode: AuthMode) => void;
    /** Initial jenjang for the register form (from the hero switcher). */
    initialJenjang?: string;
    /** Anchor id so hero CTAs can scroll to the portal. */
    anchorId?: string;
}

const JENJANG = ['SD', 'SMP', 'SMA', 'SMK'] as const;

const levelMeta: Record<string, { label: string; phases: string }> = {
    SD: { label: 'Sekolah Dasar', phases: 'Fase A–C' },
    SMP: { label: 'Menengah Pertama', phases: 'Fase D' },
    SMA: { label: 'Menengah Atas', phases: 'Fase E–F' },
    SMK: { label: 'Menengah Kejuruan', phases: 'Fase E–F' },
};

function queryMode(): AuthMode {
    if (typeof window === 'undefined') return 'login';
    const m = new URLSearchParams(window.location.search).get('mode');
    return m === 'register' ? 'register' : 'login';
}

/**
 * AuthEntryPortal — the single glass entry point with two modes:
 *   - login: email + password (same-origin session cookie, no external token)
 *   - register: Dapodik-style school registration (Nama, NPSN, Jenjang,
 *     operator email + password), which issues a permanent registration code.
 * Syncs its mode with `?mode=register` and calls back to the controlled parent.
 */
export default function AuthEntryPortal({
    mode,
    onModeChange,
    initialJenjang = 'SD',
    anchorId = 'auth-portal',
}: AuthEntryPortalProps) {
    const [internalMode, setInternalMode] = useState<AuthMode>(() => mode ?? queryMode());
    const active: AuthMode = mode ?? internalMode;

    const setMode = (next: AuthMode) => {
        setInternalMode(next);
        onModeChange?.(next);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            if (next === 'register') url.searchParams.set('mode', 'register');
            else url.searchParams.delete('mode');
            window.history.replaceState(null, '', url.toString());
        }
    };

    useEffect(() => {
        if (mode === undefined) setInternalMode(queryMode());
    }, [mode]);

    const login = useForm({ email: '', password: '', remember: false });
    const register = useForm({
        name: '',
        jenjang: initialJenjang,
        npsn: '',
        operator_name: '',
        operator_email: '',
        admin_password: '',
        password_confirmation: '',
    });

    useEffect(() => {
        register.setData('jenjang', initialJenjang);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialJenjang]);

    const submitLogin = (e: React.FormEvent) => {
        e.preventDefault();
        login.post('/login');
    };

    const submitRegister = (e: React.FormEvent) => {
        e.preventDefault();
        register.post('/onboarding');
    };

    const bothErrors = {
        ...login.errors,
        ...register.errors,
    } as Record<string, string | undefined>;

    return (
        <div id={anchorId} className="sims-glass-heavy relative overflow-hidden p-5 sm:p-6">
            {/* Ambient sheen */}
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-[var(--accent)]/20 blur-3xl"
            />
            <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-[var(--gold)]/10 blur-3xl"
            />

            <div className="relative z-10">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/logo-sims-64.png"
                            alt="Logo SIMS"
                            className="size-10 rounded-xl bg-white object-contain p-1 ring-1 ring-white/10"
                        />
                        <div className="leading-tight">
                            <p className="text-sm font-extrabold tracking-tight text-strong">Portal SIMS</p>
                            <p className="text-[11px] text-muted">Masuk atau daftarkan sekolah</p>
                        </div>
                    </div>
                    <GlassTabs
                        idPrefix="auth-mode"
                        value={active}
                        onChange={(v) => setMode(v as AuthMode)}
                        tabs={[
                            { value: 'login', label: 'Masuk' },
                            { value: 'register', label: 'Registrasi Sekolah' },
                        ]}
                    />
                </div>

                {bothErrors && Object.keys(bothErrors).length > 0 && (
                    <div className="mb-3 rounded-xl border border-[var(--status-danger)]/30 bg-[var(--status-danger-soft)] px-3 py-2 text-xs text-[var(--status-danger)]">
                        {Object.values(bothErrors)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((msg, i) => (
                                <p key={i}>{msg}</p>
                            ))}
                    </div>
                )}

                {active === 'login' ? (
                    <Reveal key="login">
                        <form onSubmit={submitLogin} className="space-y-3.5">
                            <Field label="Email" error={login.errors.email}>
                                <div className="relative">
                                    <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                    <Input
                                        type="email"
                                        value={login.data.email}
                                        onChange={(e) => login.setData('email', e.target.value)}
                                        className="pl-9"
                                        placeholder="operator@sekolah.sch.id"
                                        autoComplete="username"
                                        required
                                    />
                                </div>
                            </Field>
                            <Field label="Kata Sandi" error={login.errors.password}>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                    <Input
                                        type="password"
                                        value={login.data.password}
                                        onChange={(e) => login.setData('password', e.target.value)}
                                        className="pl-9"
                                        placeholder="••••••••"
                                        autoComplete="current-password"
                                        required
                                    />
                                </div>
                            </Field>
                            <label className="flex items-center gap-2 text-sm text-body">
                                <input
                                    type="checkbox"
                                    checked={login.data.remember}
                                    onChange={(e) => login.setData('remember', e.target.checked)}
                                    className="size-4 rounded border-strong"
                                />
                                Ingat saya
                            </label>
                            <button
                                type="submit"
                                disabled={login.processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60"
                            >
                                {login.processing ? 'Memproses...' : 'Masuk'} <ArrowRight className="size-4" />
                            </button>
                        </form>

                        <div className="mt-4 rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-muted">
                            <strong className="text-body">Akun hanya untuk Yayasan, Operator &amp; Guru.</strong> Tidak
                            ada lupa password mandiri, akun murid atau orang tua. Reset password dilakukan{' '}
                            <strong>Operator Sekolah</strong> (Kepala TU) — hubungi operator untuk kata sandi sementara.
                        </div>
                    </Reveal>
                ) : (
                    <Reveal key="register">
                        <form onSubmit={submitRegister} className="space-y-3.5">
                            <div className="flex flex-col gap-1.5 rounded-xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-2.5 text-[11px] leading-relaxed text-body sm:flex-row sm:items-start sm:gap-2">
                                <ShieldCheck className="size-4 shrink-0 text-[var(--accent)]" />
                                <span className="min-w-0 break-words">
                                    Registrasi gaya Dapodik: kode permanen{' '}
                                    <code className="sims-num whitespace-nowrap">
                                        SIMS-&lt;JENJANG&gt;-&lt;NPSN&gt;-&lt;SUFFIX&gt;
                                    </code>{' '}
                                    diterbitkan otomatis dan tidak berubah antar tahun ajaran.
                                </span>
                            </div>

                            <Field label="Nama Sekolah" error={register.errors.name}>
                                <div className="relative">
                                    <School className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                    <Input
                                        value={register.data.name}
                                        onChange={(e) => register.setData('name', e.target.value)}
                                        className="pl-9"
                                        placeholder="SMK Negeri 1 Nusantara"
                                        required
                                    />
                                </div>
                            </Field>

                            <Field label="Tingkat / Jenjang Sekolah" error={register.errors.jenjang}>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {JENJANG.map((j) => {
                                        const on = register.data.jenjang === j;
                                        return (
                                            <button
                                                key={j}
                                                type="button"
                                                onClick={() => register.setData('jenjang', j)}
                                                className={`rounded-xl border px-2.5 py-2 text-left transition active:scale-[0.98] ${
                                                    on
                                                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/20'
                                                        : 'border-subtle bg-[var(--surface-subtle)] hover:bg-[var(--surface-muted)]'
                                                }`}
                                            >
                                                <span className="flex items-center justify-between">
                                                    <JenjangBadge jenjang={j} />
                                                    {on && <Check className="size-3.5 text-[var(--accent)]" />}
                                                </span>
                                                <span className="mt-1 block text-[10px] font-medium text-muted">
                                                    {levelMeta[j]?.phases}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="NPSN (8 digit)" error={register.errors.npsn}>
                                    <Input
                                        value={register.data.npsn}
                                        onChange={(e) =>
                                            register.setData('npsn', e.target.value.replace(/\D/g, '').slice(0, 8))
                                        }
                                        inputMode="numeric"
                                        maxLength={8}
                                        placeholder="01234567"
                                        required
                                        className="sims-num tracking-widest"
                                    />
                                </Field>
                                <Field label="Email Operator Utama" error={register.errors.operator_email}>
                                    <Input
                                        type="email"
                                        value={register.data.operator_email}
                                        onChange={(e) => register.setData('operator_email', e.target.value)}
                                        placeholder="operator@sekolah.sch.id"
                                        autoComplete="username"
                                        required
                                    />
                                </Field>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Password Operator" error={register.errors.admin_password}>
                                    <div className="relative">
                                        <KeyRound className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                        <Input
                                            type="password"
                                            value={register.data.admin_password}
                                            onChange={(e) => register.setData('admin_password', e.target.value)}
                                            className="pl-9"
                                            placeholder="Min. 8 karakter"
                                            autoComplete="new-password"
                                            required
                                        />
                                    </div>
                                </Field>
                                <Field label="Konfirmasi Password" error={register.errors.password_confirmation}>
                                    <Input
                                        type="password"
                                        value={register.data.password_confirmation}
                                        onChange={(e) => register.setData('password_confirmation', e.target.value)}
                                        placeholder="••••••••"
                                        autoComplete="new-password"
                                        required
                                    />
                                </Field>
                            </div>

                            <button
                                type="submit"
                                disabled={register.processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98] disabled:opacity-60"
                            >
                                {register.processing ? 'Mendaftarkan...' : 'Registrasi Sekolah'}{' '}
                                <UserPlus className="size-4" />
                            </button>
                            <p className="text-center text-[11px] text-muted">
                                NPSN yang sudah terdaftar akan diarahkan ke alur masuk / klaim unit.
                            </p>
                        </form>
                    </Reveal>
                )}
            </div>
        </div>
    );
}

// Re-export the type used by the register preview so callers can share it.
export type { ConfigFlags };
