import { Head, useForm } from '@inertiajs/react';
import { KeyRound, Lock } from 'lucide-react';
import { Flash } from '../../components/ui';

export default function ChangePassword({ mustChange }: { mustChange?: boolean }) {
    const { data, setData, post, processing, errors } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    return (
        <>
            <Head title="Ganti Kata Sandi — SIMS" />
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] p-4">
                <div className="sims-card w-full max-w-md p-8">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                            <KeyRound className="size-6" />
                        </div>
                        <div>
                            <h1 className="text-lg font-extrabold tracking-tight text-strong">Ganti Kata Sandi</h1>
                            <p className="text-sm text-muted">
                                {mustChange
                                    ? 'Sandi sementara dari operator wajib diganti.'
                                    : 'Perbarui kata sandi akun Anda.'}
                            </p>
                        </div>
                    </div>

                    <Flash />

                    <form
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            post('/ganti-password');
                        }}
                    >
                        {[
                            ['current_password', 'Kata Sandi Saat Ini', 'current_password'],
                            ['password', 'Kata Sandi Baru (min. 8 karakter)', 'new-password'],
                            ['password_confirmation', 'Konfirmasi Kata Sandi Baru', 'new-password'],
                        ].map(([key, label, auto]) => (
                            <label key={key} className="block">
                                <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">
                                    {label}
                                </span>
                                <div className="relative">
                                    <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-faint" />
                                    <input
                                        type="password"
                                        value={(data as unknown as Record<string, string>)[key]}
                                        onChange={(e) => setData(key as keyof typeof data, e.target.value)}
                                        className="sims-input pl-9"
                                        required
                                        autoComplete={auto}
                                    />
                                </div>
                                {errors[key as keyof typeof errors] && (
                                    <p className="mt-1 text-xs text-[var(--status-danger)]">
                                        {errors[key as keyof typeof errors]}
                                    </p>
                                )}
                            </label>
                        ))}

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] transition hover:bg-[var(--accent-hover)] disabled:opacity-60"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan Kata Sandi'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
