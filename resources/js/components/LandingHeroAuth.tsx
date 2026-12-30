import { usePage } from '@inertiajs/react';
import {
    ArrowDownRight,
    ArrowRight,
    BadgeCheck,
    BookOpen,
    CreditCard,
    GraduationCap,
    KeyRound,
    LayoutGrid,
    RefreshCw,
    ShieldCheck,
    Sparkles,
    Users,
} from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AmbientCanvas, EASE_OUT } from './Glass';
import AuthEntryPortal, { type AuthMode } from './AuthEntryPortal';

const JENJANG = ['SD', 'SMP', 'SMA', 'SMK'] as const;

const jenjangMeta: Record<string, { label: string; phases: string; accent: string; modules: string[] }> = {
    SD: {
        label: 'Sekolah Dasar',
        phases: 'Fase A–C',
        accent: 'var(--jenjang-sd)',
        modules: ['Guru Kelas', 'E-Rapor direct_class_teacher', 'SPMB tanpa calistung', 'Tanpa PKL/jurusan'],
    },
    SMP: {
        label: 'Menengah Pertama',
        phases: 'Fase D',
        accent: 'var(--jenjang-smp)',
        modules: ['Guru Mapel + Wali Kelas', 'Guru BK & Kokurikuler', 'SPMB', 'Tanpa PKL/jurusan'],
    },
    SMA: {
        label: 'Menengah Atas',
        phases: 'Fase E–F',
        accent: 'var(--jenjang-sma)',
        modules: ['Peminatan & mapel pilihan', 'Guru BK', 'SPMB', 'E-Rapor two_step'],
    },
    SMK: {
        label: 'Menengah Kejuruan',
        phases: 'Fase E–F',
        accent: 'var(--jenjang-smk)',
        modules: ['Konsentrasi Keahlian', 'Kepala Bengkel/Lab (TEFA/UKK)', 'PKL & BKK', 'E-Rapor two_step'],
    },
};

const features = [
    { icon: BookOpen, title: 'E-Rapor', desc: 'Intrakurikuler, kokurikuler, state machine Kemendikdasmen.' },
    {
        icon: BadgeCheck,
        title: 'SPMB',
        desc: 'Kuota per jenjang, jalur domisili/prestasi, tanpa calistung kelas 1 SD.',
    },
    { icon: CreditCard, title: 'SPP & WhatsApp Gateway', desc: 'Tagihan massal, verifikasi transfer, kwitansi + WA.' },
    {
        icon: LayoutGrid,
        title: 'Gating per Jenjang',
        desc: 'Modul SMK/PKL/BKK muncul otomatis hanya untuk jenjang yang tepat.',
    },
];

interface SharedProps {
    auth?: { name?: string } | null;
    [key: string]: unknown;
}

export default function LandingHeroAuth() {
    const reduce = useReducedMotion();
    const { props } = usePage<SharedProps>();
    const signedIn = Boolean(props.auth);

    const [mode, setMode] = useState<AuthMode>('login');
    const [jenjang, setJenjang] = useState<string>('SMK');
    const portalRef = useRef<HTMLDivElement | null>(null);

    // Sync initial mode from ?mode=register on first mount (SSR-safe).
    useEffect(() => {
        if (typeof window === 'undefined') return;
        const m = new URLSearchParams(window.location.search).get('mode');
        if (m === 'register') setMode('register');
    }, []);

    const openMode = useCallback(
        (next: AuthMode) => {
            setMode(next);
            if (typeof window !== 'undefined') {
                const url = new URL(window.location.href);
                if (next === 'register') url.searchParams.set('mode', 'register');
                else url.searchParams.delete('mode');
                window.history.replaceState(null, '', url.toString());
            }
            // On mobile the portal sits below the hero; scroll it into view gently.
            if (portalRef.current && window.matchMedia('(max-width: 1023px)').matches) {
                portalRef.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
            }
        },
        [reduce],
    );

    const activeMeta = useMemo(() => jenjangMeta[jenjang] ?? jenjangMeta.SMK, [jenjang]);

    const fadeUp = reduce
        ? {}
        : {
              initial: { opacity: 0, y: 10 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.35, ease: EASE_OUT },
          };

    return (
        <AmbientCanvas className="min-h-screen">
            {/* Top bar */}
            <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--surface-card)]/70 backdrop-blur-xl">
                <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4">
                    <div className="flex items-center gap-2.5">
                        <img
                            src="/logo-sims-64.png"
                            alt="Logo SIMS"
                            className="size-9 rounded-xl bg-white object-contain p-1 ring-1 ring-white/10"
                        />
                        <div className="leading-tight">
                            <p className="text-base font-extrabold tracking-tight text-strong">SIMS</p>
                            <p className="hidden text-[10px] uppercase tracking-wider text-muted sm:block">
                                Manajemen Sekolah
                            </p>
                        </div>
                    </div>

                    <span className="ml-2 hidden items-center gap-1.5 rounded-full border border-subtle bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-semibold text-body sm:inline-flex">
                        <GraduationCap className="size-3.5 text-[var(--accent)]" />
                        SD • SMP • SMA • SMK
                    </span>

                    <div className="ml-auto flex items-center gap-2">
                        {signedIn ? (
                            <a
                                href="/dashboard"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98]"
                            >
                                Buka Dashboard <ArrowRight className="size-3.5" />
                            </a>
                        ) : (
                            <>
                                <button
                                    type="button"
                                    onClick={() => openMode('login')}
                                    className="rounded-xl border border-subtle bg-[var(--surface-subtle)] px-3 py-2 text-xs font-semibold text-strong transition hover:bg-[var(--surface-muted)] active:scale-[0.98]"
                                >
                                    Masuk
                                </button>
                                <button
                                    type="button"
                                    onClick={() => openMode('register')}
                                    className="inline-flex rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] active:scale-[0.98]"
                                >
                                    <span className="hidden sm:inline">Registrasi Sekolah</span>
                                    <span className="sm:hidden">Daftar</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* Hero + Auth portal */}
            <main className="mx-auto grid max-w-6xl items-start gap-6 px-4 py-6 lg:grid-cols-2 lg:gap-10 lg:py-12">
                {/* Left column */}
                <motion.section {...fadeUp} className="min-w-0 order-2 lg:order-1">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--gold)]/35 bg-[var(--gold-soft)] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--gold)]">
                        <Sparkles className="size-3.5" /> Dapodik-Style Permanent Registration
                    </span>

                    <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-strong sm:text-4xl">
                        Satu sistem untuk <span className="sims-text-gradient-emerald">SD, SMP, SMA, SMK</span>{' '}
                        multi-unit.
                    </h1>
                    <p className="mt-3 max-w-xl text-sm leading-relaxed text-body sm:text-base">
                        Kelola E-Rapor, SPMB, presensi, tagihan SPP &amp; WhatsApp Gateway dalam satu tenant per NPSN.
                        Modul dan jabatan menyesuaikan jenjang sekolah secara otomatis — tanpa akun murid atau orang
                        tua.
                    </p>

                    {/* 3 feature glass pills */}
                    <div className="mt-5 grid gap-2 sm:grid-cols-3">
                        {[
                            { icon: ShieldCheck, title: 'Kode Permanen per NPSN', hint: 'SIMS-<J>-<NPSN>-<SUFFIX>' },
                            { icon: Users, title: 'RBAC Multi-Jabatan', hint: 'Scope rombel/mapel/SK' },
                            { icon: RefreshCw, title: 'Reset Password Operator', hint: 'Tanpa OTP email/SMS' },
                        ].map((p) => {
                            const Icon = p.icon;
                            return (
                                <div key={p.title} className="sims-card flex items-start gap-2.5 p-3">
                                    <span className="flex size-8 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                                        <Icon className="size-4" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-xs font-bold text-strong">{p.title}</span>
                                        <span className="sims-num block text-[10px] text-muted">{p.hint}</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* Jenjang switcher (shared layoutId pill) */}
                    <div className="mt-5">
                        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                            Adaptasi modul per jenjang
                        </p>
                        <div className="sims-glass-pill inline-flex flex-wrap items-center gap-0.5 p-1">
                            {JENJANG.map((j) => {
                                const on = jenjang === j;
                                return (
                                    <button
                                        key={j}
                                        type="button"
                                        onClick={() => setJenjang(j)}
                                        className={`relative rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                                            on ? 'text-strong' : 'text-muted hover:text-strong'
                                        }`}
                                    >
                                        {on && (
                                            <motion.span
                                                layoutId="landing-jenjang-pill"
                                                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                                className="absolute inset-0 rounded-full bg-[var(--surface-card)] shadow-[var(--shadow-card),var(--glass-highlight)] ring-1 ring-[var(--border-subtle)]"
                                            />
                                        )}
                                        <span className="relative z-10">{j}</span>
                                    </button>
                                );
                            })}
                        </div>

                        <div className="sims-card mt-3 p-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <span
                                    className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-bold"
                                    style={{
                                        background: `color-mix(in srgb, ${activeMeta.accent} 14%, transparent)`,
                                        color: activeMeta.accent,
                                    }}
                                >
                                    {jenjang}
                                </span>
                                <span className="text-sm font-semibold text-strong">{activeMeta.label}</span>
                                <span className="ml-auto text-xs text-muted">{activeMeta.phases}</span>
                            </div>
                            <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                                {activeMeta.modules.map((m) => (
                                    <li key={m} className="flex items-center gap-1.5 text-xs text-body">
                                        <ArrowDownRight className="size-3.5 shrink-0 text-[var(--accent)]" />
                                        {m}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>

                    {/* Value summary */}
                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                        {features.map((f) => {
                            const Icon = f.icon;
                            return (
                                <div
                                    key={f.title}
                                    className="flex items-start gap-2.5 rounded-2xl border border-subtle bg-[var(--surface-subtle)] p-3"
                                >
                                    <span className="mt-0.5 text-[var(--accent)]">
                                        <Icon className="size-4" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-xs font-bold text-strong">{f.title}</span>
                                        <span className="block text-[11px] leading-relaxed text-muted">{f.desc}</span>
                                    </span>
                                </div>
                            );
                        })}
                    </div>

                    {/* Quick CTA row (mobile) */}
                    {!signedIn && (
                        <div className="mt-5 flex flex-wrap gap-2 lg:hidden">
                            <button
                                type="button"
                                onClick={() => openMode('login')}
                                className="flex-1 rounded-xl border border-subtle bg-[var(--surface-subtle)] px-3 py-2.5 text-sm font-semibold text-strong active:scale-[0.98]"
                            >
                                Masuk
                            </button>
                            <button
                                type="button"
                                onClick={() => openMode('register')}
                                className="flex-1 rounded-xl bg-[var(--accent)] px-3 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] active:scale-[0.98]"
                            >
                                Registrasi Sekolah
                            </button>
                        </div>
                    )}
                </motion.section>

                {/* Right column: Auth portal */}
                <motion.section
                    ref={portalRef}
                    {...(reduce
                        ? {}
                        : {
                              initial: { opacity: 0, y: 10 },
                              animate: { opacity: 1, y: 0 },
                              transition: { duration: 0.35, ease: EASE_OUT, delay: 0.08 },
                          })}
                    className="min-w-0 scroll-mt-20 order-1 lg:order-2 lg:sticky lg:top-24"
                >
                    {signedIn ? (
                        <div className="sims-glass-heavy p-6 text-center">
                            <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                                <KeyRound className="size-6" />
                            </div>
                            <h2 className="text-lg font-bold text-strong">Anda sudah masuk</h2>
                            <p className="mt-1 text-sm text-muted">Lanjutkan ke dashboard unit sekolah Anda.</p>
                            <a
                                href="/dashboard"
                                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-sm font-semibold text-[var(--accent-contrast)] active:scale-[0.98]"
                            >
                                Buka Dashboard <ArrowRight className="size-4" />
                            </a>
                        </div>
                    ) : (
                        <AuthEntryPortal mode={mode} onModeChange={setMode} initialJenjang={jenjang} />
                    )}

                    <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                        <ShieldCheck className="size-3.5 text-[var(--accent)]" />
                        Sesi cookie HttpOnly internal · tanpa token/connect Cloudflare
                    </p>
                </motion.section>
            </main>

            {/* Footer */}
            <footer className="mx-auto max-w-6xl px-4 py-6 text-center text-[11px] text-muted">
                SIMS — Sistem Informasi Manajemen Sekolah · SD / SMP / SMA / SMK
            </footer>
        </AmbientCanvas>
    );
}
