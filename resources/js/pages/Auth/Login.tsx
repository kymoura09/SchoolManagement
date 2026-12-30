import { Head, useForm } from '@inertiajs/react';
import { Lock, Mail } from 'lucide-react';
import { Flash } from '../../components/ui';

export default function Login() {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <>
            <Head title="Masuk — SIMS" />
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] p-4">
                <div className="sims-card w-full max-w-md p-8">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[var(--border-subtle)]">
                            <img src="/logo-sims-192.png" alt="Logo SIMS" className="size-full object-contain" />
                        </div>
                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight text-strong">SIMS</h1>
                            <p className="text-sm text-muted">Sistem Informasi Manajemen Sekolah</p>
                        </div>
                    </div>

                    <Flash />

                    <form onSubmit={submit} className="space-y-4">
                        <label className="block">
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                                Email
                            </span>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="sims-input pl-9"
                                    placeholder="admin@sekolah.sch.id"
                                    required
                                />
                            </div>
                            {errors.email && <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.email}</p>}
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                                Kata Sandi
                            </span>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="sims-input pl-9"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                            {errors.password && (
                                <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.password}</p>
                            )}
                        </label>

                        <label className="flex items-center gap-2 text-sm text-body">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="size-4 rounded border-strong"
                            />
                            Ingat saya
                        </label>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>

                    <div className="mt-5 rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3 text-xs leading-relaxed text-muted">
                        <strong className="text-body">
                            Tidak ada lupa password mandiri / akun murid atau orang tua.
                        </strong>{' '}
                        Reset password hanya dilakukan oleh <strong>Operator Sekolah</strong> (Kepala TU) di unit Anda
                        melalui menu Akun Staf. Hubungi operator sekolah untuk mendapatkan kata sandi sementara.
                    </div>
                </div>
            </div>
        </>
    );
}
