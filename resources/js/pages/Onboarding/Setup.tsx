import { Head, useForm } from '@inertiajs/react';
import { Check, ChevronRight, ShieldCheck, Sparkles } from 'lucide-react';
import { Badge, Field, Flash, Input, Select } from '../../components/ui';
import type { ConfigFlags } from '../../types/sims';

interface Props {
    units: { id: number; name: string; jenjang: string; npsn: string }[];
    isSuper: boolean;
    jenjang: string[];
    flagsByLevel: Record<string, ConfigFlags>;
}

const levelMeta: Record<string, { label: string; description: string }> = {
    SD: { label: 'SD', description: 'Sekolah Dasar · Fase A–C' },
    SMP: { label: 'SMP', description: 'Sekolah Menengah Pertama · Fase D' },
    SMA: { label: 'SMA', description: 'Sekolah Menengah Atas · Fase E–F' },
    SMK: { label: 'SMK', description: 'Sekolah Menengah Kejuruan · Fase E–F' },
};

export default function OnboardingSetup({ units, isSuper, jenjang, flagsByLevel }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        jenjang: 'SD',
        npsn: '',
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/onboarding');
    };

    const preview = flagsByLevel[data.jenjang];

    return (
        <>
            <Head title="Onboarding Unit Sekolah — SIMS" />
            <div className="min-h-screen bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] px-4 py-10">
                <div className="mx-auto max-w-5xl">
                    <div className="mb-6 flex items-center gap-3 text-white">
                        <div className="flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-sm">
                            <img src="/logo-sims-192.png" alt="Logo SIMS" className="size-full object-contain" />
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold">Setup Awal Unit Sekolah</h1>
                            <p className="text-sm text-slate-300">
                                Isi data sekolah untuk mengaktifkan tenant multi-unit berbasis NPSN.
                            </p>
                        </div>
                    </div>

                    {isSuper && units.length > 0 && (
                        <div className="mb-4 rounded-2xl bg-white/10 p-4 text-sm text-white">
                            <p className="mb-2 font-semibold">Unit terdaftar ({units.length})</p>
                            <div className="flex flex-wrap gap-2">
                                {units.map((u) => (
                                    <span key={u.id} className="rounded-lg bg-white/15 px-3 py-1.5 text-xs">
                                        {u.name} · {u.jenjang} · {u.npsn}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="grid gap-6 lg:grid-cols-5">
                        <form onSubmit={submit} className="space-y-4 rounded-3xl bg-white p-6 shadow-2xl lg:col-span-3">
                            <Flash />

                            <Field label="Nama Sekolah" error={errors.name}>
                                <Input
                                    value={data.name}
                                    onChange={(e) => setData('name', e.target.value)}
                                    placeholder="SD Negeri 1 Nusantara"
                                    required
                                />
                            </Field>

                            <Field label="Tingkat / Jenjang Sekolah" error={errors.jenjang}>
                                <Select value={data.jenjang} onChange={(e) => setData('jenjang', e.target.value)}>
                                    {jenjang.map((j) => (
                                        <option key={j} value={j}>
                                            {levelMeta[j]?.label ?? j} — {levelMeta[j]?.description}
                                        </option>
                                    ))}
                                </Select>
                            </Field>

                            <Field label="NPSN (8 digit angka)" error={errors.npsn}>
                                <Input
                                    value={data.npsn}
                                    onChange={(e) => setData('npsn', e.target.value.replace(/\D/g, '').slice(0, 8))}
                                    inputMode="numeric"
                                    maxLength={8}
                                    placeholder="01234567"
                                    required
                                />
                                <p className="mt-1 text-xs text-slate-500">
                                    Disimpan sebagai teks agar leading zero aman. NPSN & jenjang terkunci setelah dibuat.
                                </p>
                            </Field>

                            <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                                <ShieldCheck className="mt-0.5 size-4 shrink-0" />
                                Perubahan NPSN / jenjang hanya dapat dilakukan melalui verifikasi admin yayasan agar riwayat
                                SPMB, sinkronisasi, dan E-Rapor tetap konsisten.
                            </div>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2e7d32] py-2.5 text-sm font-semibold text-white transition hover:bg-[#256628] disabled:opacity-60"
                            >
                                {processing ? 'Menyimpan...' : 'Buat Unit & Lanjutkan'}
                                <ChevronRight className="size-4" />
                            </button>
                        </form>

                        <div className="rounded-3xl bg-white/10 p-6 text-white backdrop-blur lg:col-span-2">
                            <div className="mb-4 flex items-center gap-2">
                                <Sparkles className="size-5 text-[#f2b705]" />
                                <h2 className="font-semibold">Preview Profil Jenjang</h2>
                            </div>

                            {preview ? (
                                <div className="space-y-3 text-sm">
                                    <div className="flex flex-wrap gap-1.5">
                                        <Badge tone="gold">{data.jenjang}</Badge>
                                        {preview.fases.map((f) => (
                                            <Badge key={f} tone="emerald">
                                                Fase {f}
                                            </Badge>
                                        ))}
                                    </div>
                                    <ul className="space-y-2">
                                        {[
                                            ['Jurusan / Kompetensi Keahlian', preview.jurusan_enabled],
                                            ['PKL / Prakerin', preview.pkl_enabled],
                                            ['BKK / Tracer Study', preview.bkk_enabled],
                                            ['Peminatan / Mapel Pilihan', preview.peminatan_enabled || preview.pilihan_mapel_enabled],
                                            ['SPMB tanpa tes calistung (kelas 1)', preview.spmb_no_calistung],
                                        ].map(([label, enabled]) => (
                                            <li key={String(label)} className="flex items-center justify-between gap-2 rounded-xl bg-white/10 px-3 py-2">
                                                <span>{label}</span>
                                                {enabled ? (
                                                    <span className="flex items-center gap-1 text-emerald-300">
                                                        <Check className="size-4" /> Aktif
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400">Nonaktif</span>
                                                )}
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            ) : (
                                <p className="text-sm text-slate-300">Pilih jenjang untuk melihat profil konfigurasi.</p>
                            )}

                            <div className="mt-6 rounded-xl bg-white/10 p-4 text-xs text-slate-200">
                                <p className="mb-1 font-semibold text-white">Checklist setelah onboarding</p>
                                <ol className="list-decimal space-y-1 pl-4">
                                    <li>Tahun Ajaran & Semester</li>
                                    <li>Rombel (dan Jurusan untuk SMA/SMK)</li>
                                    <li>Akun Guru / Operator & Murid</li>
                                </ol>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
}
