import { Head, useForm } from '@inertiajs/react';
import { ArrowRight, Check, ChevronRight, Copy, KeyRound, ShieldCheck, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { Badge, Button, Field, Flash, Input, JenjangBadge } from '../../components/ui';
import { GlassModal } from '../../components/Glass';
import type { ConfigFlags } from '../../types/sims';

interface Props {
    units: { id: number; name: string; jenjang: string; npsn: string }[];
    isSuper: boolean;
    jenjang: string[];
    flagsByLevel: Record<string, ConfigFlags>;
}

const levelMeta: Record<string, { label: string; description: string; phases: string }> = {
    SD: { label: 'SD', description: 'Sekolah Dasar', phases: 'Fase A–C' },
    SMP: { label: 'SMP', description: 'Sekolah Menengah Pertama', phases: 'Fase D' },
    SMA: { label: 'SMA', description: 'Sekolah Menengah Atas', phases: 'Fase E–F' },
    SMK: { label: 'SMK', description: 'Sekolah Menengah Kejuruan', phases: 'Fase E–F' },
};

const moduleRows: [string, keyof ConfigFlags, string][] = [
    ['Jurusan / Kompetensi Keahlian', 'jurusan_enabled', 'Hanya untuk SMK'],
    ['PKL / Prakerin', 'pkl_enabled', 'Hanya untuk SMK'],
    ['BKK / Tracer Study', 'bkk_enabled', 'Hanya untuk SMK'],
    ['Peminatan / Mapel Pilihan', 'peminatan_enabled', 'SMA & SMK'],
    ['SPMB tanpa tes calistung', 'spmb_no_calistung', 'Kelas 1 SD'],
];

export default function OnboardingSetup({ units, isSuper, jenjang, flagsByLevel }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        jenjang: 'SD',
        npsn: '',
        operator_name: '',
        operator_email: '',
        admin_password: '',
        password_confirmation: '',
    });
    const [codeOpen, setCodeOpen] = useState(false);
    const [issuedCode, setIssuedCode] = useState('');
    const [copied, setCopied] = useState(false);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/onboarding', {
            onSuccess: (page) => {
                const flash = (page as unknown as { flash?: { registration_code?: string } }).flash;
                if (flash?.registration_code) {
                    setIssuedCode(flash.registration_code);
                    setCodeOpen(true);
                }
            },
        });
    };

    const copyCode = async () => {
        try {
            await navigator.clipboard.writeText(issuedCode);
            setCopied(true);
            setTimeout(() => setCopied(false), 1600);
        } catch {
            /* ignore */
        }
    };

    const preview = flagsByLevel[data.jenjang];

    return (
        <>
            <Head title="Onboarding Unit Sekolah — SIMS" />
            <div className="min-h-screen bg-[var(--surface-canvas)]">
                <div className="mx-auto grid min-h-screen max-w-6xl gap-0 px-4 py-6 lg:grid-cols-5 lg:gap-6 lg:py-10">
                    {/* Left: form */}
                    <div className="flex flex-col justify-center lg:col-span-3">
                        <div className="mb-5 flex items-center gap-3">
                            <img
                                src="/logo-sims-64.png"
                                alt="Logo SIMS"
                                className="size-12 rounded-2xl bg-white object-contain p-1.5 ring-1 ring-[var(--border-subtle)]"
                            />
                            <div>
                                <h1 className="text-2xl font-extrabold tracking-tight text-strong">
                                    Setup Awal Unit Sekolah
                                </h1>
                                <p className="text-sm text-muted">
                                    Satu layar untuk mengaktifkan tenant multi-unit berbasis NPSN.
                                </p>
                            </div>
                        </div>

                        {isSuper && units.length > 0 && (
                            <div className="mb-4 rounded-2xl border border-subtle bg-[var(--surface-card)] p-3">
                                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                    Unit terdaftar ({units.length})
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                    {units.map((u) => (
                                        <span
                                            key={u.id}
                                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--surface-subtle)] px-2.5 py-1.5 text-xs text-body"
                                        >
                                            <JenjangBadge jenjang={u.jenjang} /> {u.name} · {u.npsn}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <form onSubmit={submit} className="sims-card space-y-4 p-6">
                            <Flash />

                            <Field label="Nama Sekolah" error={errors.name}>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="SD Negeri 1 Nusantara"
                                    required
                                    autoFocus
                                />
                            </Field>

                            <Field label="Tingkat / Jenjang Sekolah" error={errors.jenjang}>
                                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                                    {jenjang.map((j) => {
                                        const active = data.jenjang === j;
                                        return (
                                            <button
                                                key={j}
                                                type="button"
                                                onClick={() => setData('jenjang', j)}
                                                className={`rounded-xl border px-3 py-3 text-left transition ${
                                                    active
                                                        ? 'border-[var(--accent)] bg-[var(--accent-soft)] ring-2 ring-[var(--accent)]/20'
                                                        : 'border-subtle bg-[var(--surface-subtle)] hover:bg-[var(--surface-muted)]'
                                                }`}
                                            >
                                                <span className="flex items-center gap-1.5">
                                                    <JenjangBadge jenjang={j} />
                                                    {active && <Check className="size-3.5 text-[var(--accent)]" />}
                                                </span>
                                                <span className="mt-1.5 block text-xs font-semibold text-strong">
                                                    {levelMeta[j]?.description}
                                                </span>
                                                <span className="block text-[10px] text-muted">
                                                    {levelMeta[j]?.phases}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>

                            <Field
                                label="NPSN (8 digit angka)"
                                error={errors.npsn}
                                hint="Disimpan sebagai teks agar leading zero aman. NPSN & jenjang terkunci setelah dibuat."
                            >
                                <Input
                                    value={data.npsn}
                                    onChange={(e) => setData('npsn', e.target.value.replace(/\D/g, '').slice(0, 8))}
                                    inputMode="numeric"
                                    maxLength={8}
                                    placeholder="01234567"
                                    required
                                    className="font-mono tracking-widest"
                                />
                            </Field>

                            <Field label="Nama Operator Utama" error={errors.operator_name}>
                                <Input
                                    value={data.operator_name}
                                    onChange={(e) => setData('operator_name', e.target.value)}
                                    placeholder="Kepala TU / Operator (opsional — default otomatis)"
                                />
                            </Field>

                            <Field
                                label="Email Operator Utama"
                                error={errors.operator_email}
                                hint="Dipakai untuk masuk pertama kali. Akun ini menjadi Operator Unit (ktu_operator) di unit ini."
                            >
                                <Input
                                    type="email"
                                    value={data.operator_email}
                                    onChange={(e) => setData('operator_email', e.target.value)}
                                    placeholder="operator@sekolah.sch.id"
                                    required
                                    autoComplete="username"
                                />
                            </Field>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field
                                    label="Password Admin / Operator Awal"
                                    error={errors.admin_password}
                                    hint="Minimal 8 karakter, di-hash aman."
                                >
                                    <Input
                                        type="password"
                                        value={data.admin_password}
                                        onChange={(e) => setData('admin_password', e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        autoComplete="new-password"
                                    />
                                </Field>
                                <Field label="Konfirmasi Password" error={errors.password_confirmation}>
                                    <Input
                                        type="password"
                                        value={data.password_confirmation}
                                        onChange={(e) => setData('password_confirmation', e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        autoComplete="new-password"
                                    />
                                </Field>
                            </div>

                            <div className="flex items-start gap-2 rounded-xl border border-[var(--status-warning)]/30 bg-[var(--status-warning-soft)] p-3 text-xs text-[var(--status-warning)]">
                                <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                                Perubahan NPSN / jenjang hanya dapat dilakukan melalui verifikasi admin yayasan agar
                                riwayat SPMB, sinkronisasi, dan E-Rapor tetap konsisten.
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                            >
                                {processing ? 'Menyimpan...' : 'Buat Unit & Lanjutkan'}
                                <ChevronRight className="size-4" />
                            </button>
                        </form>
                    </div>

                    {/* Right: live preview panel */}
                    <div className="mt-5 lg:col-span-2 lg:mt-0">
                        <div className="sims-card sticky top-6 overflow-hidden">
                            <div className="bg-[#1e293b] px-5 py-4 text-white">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="size-4 text-[#f2b705]" />
                                    <h2 className="text-sm font-bold">Live Preview Profil Jenjang</h2>
                                </div>
                                <p className="mt-1 text-xs text-slate-400">
                                    Modul yang otomatis aktif saat unit dibuat.
                                </p>
                            </div>

                            <div className="p-5">
                                <div className="mb-4 flex items-center gap-2">
                                    <JenjangBadge jenjang={data.jenjang} />
                                    <span className="text-sm font-semibold text-strong">
                                        {levelMeta[data.jenjang]?.description}
                                    </span>
                                    {preview && (
                                        <span className="ml-auto text-xs text-muted">
                                            Fase {preview.fases.join(' · ')}
                                        </span>
                                    )}
                                </div>

                                {preview ? (
                                    <ul className="space-y-2">
                                        {moduleRows.map(([label, key, scope]) => {
                                            const enabled = Boolean(preview[key]);
                                            return (
                                                <li
                                                    key={key}
                                                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm transition ${
                                                        enabled
                                                            ? 'border-[var(--accent)]/30 bg-[var(--accent-soft)]'
                                                            : 'border-subtle bg-[var(--surface-subtle)]'
                                                    }`}
                                                >
                                                    <span className="min-w-0">
                                                        <span
                                                            className={`block text-xs font-semibold ${enabled ? 'text-strong' : 'text-muted'}`}
                                                        >
                                                            {label}
                                                        </span>
                                                        <span className="block text-[10px] text-faint">{scope}</span>
                                                    </span>
                                                    {enabled ? (
                                                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[var(--accent)]">
                                                            <Check className="size-3.5" /> Aktif
                                                        </span>
                                                    ) : (
                                                        <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-faint">
                                                            <X className="size-3.5" /> Nonaktif
                                                        </span>
                                                    )}
                                                </li>
                                            );
                                        })}
                                    </ul>
                                ) : (
                                    <p className="text-sm text-muted">
                                        Pilih jenjang untuk melihat profil konfigurasi.
                                    </p>
                                )}

                                <div className="mt-5 rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3">
                                    <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                        Langkah berikutnya setelah onboarding
                                    </p>
                                    <ol className="space-y-1 text-xs text-body">
                                        <li className="flex items-center gap-1.5">
                                            <Badge tone="emerald">1</Badge> Tahun Ajaran &amp; Semester
                                        </li>
                                        <li className="flex items-center gap-1.5">
                                            <Badge tone="emerald">2</Badge> Rombel{' '}
                                            {data.jenjang === 'SMK' || data.jenjang === 'SMA' ? '& Jurusan' : ''}
                                        </li>
                                        <li className="flex items-center gap-1.5">
                                            <Badge tone="emerald">3</Badge> Akun Guru / Operator &amp; Data Murid
                                        </li>
                                    </ol>
                                    <ArrowRight className="mt-2 size-3.5 text-faint" />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <GlassModal
                open={codeOpen}
                onClose={() => setCodeOpen(false)}
                title="Kode Registrasi Permanen"
                subtitle="Simpan kode ini — tidak berubah antar tahun ajaran"
                size="sm"
                footer={
                    <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                            setCodeOpen(false);
                            window.location.href = '/dashboard';
                        }}
                    >
                        Lanjut ke Dashboard
                    </Button>
                }
            >
                <div className="flex items-center gap-2 text-[var(--accent)]">
                    <KeyRound className="size-5" />
                    <p className="text-xs text-muted">Kode registrasi unit sekolah Anda:</p>
                </div>
                <div className="mt-3 flex items-center gap-2 rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3">
                    <code className="sims-num flex-1 break-all text-sm font-bold text-strong">{issuedCode}</code>
                    <button
                        type="button"
                        onClick={copyCode}
                        className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-[var(--surface-card)] px-2 py-1.5 text-xs font-semibold text-body hover:text-strong"
                    >
                        <Copy className="size-3.5" /> {copied ? 'Tersalin' : 'Salin'}
                    </button>
                </div>
                <p className="mt-3 text-xs text-muted">
                    Kode ini dipakai untuk klaim unit, sinkronisasi Dapodik, dan dukungan yayasan. Jangan dibagikan ke
                    pihak tidak berwenang.
                </p>
            </GlassModal>
        </>
    );
}
