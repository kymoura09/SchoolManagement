import { Head, useForm } from '@inertiajs/react';
import { KeyRound } from 'lucide-react';

export default function Connect({ returnTo, token, name }: { returnTo: string; token?: string; name?: string }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        return_to: returnTo ?? '',
    });

    if (token) {
        return (
            <>
                <Head title="Token Siap — SIMS" />
                <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] p-4">
                    <div className="sims-card w-full max-w-lg p-8">
                        <div className="mb-4 flex items-center gap-2 text-[var(--accent)]">
                            <KeyRound className="size-5" />
                            <h1 className="text-lg font-bold text-strong">Token API Anda</h1>
                        </div>
                        <p className="mb-3 text-sm text-muted">Halo {name}. Salin token ini ke portal SIMS di GitHub Pages.</p>
                        <code className="block break-all rounded-xl bg-[var(--surface-muted)] p-4 text-sm text-strong">{token}</code>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Hubungkan Portal — SIMS" />
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] p-4">
                <div className="sims-card w-full max-w-md p-8">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white p-1.5 shadow-sm ring-1 ring-[var(--border-subtle)]">
                            <img src="/logo-sims-192.png" alt="Logo SIMS" className="size-full object-contain" />
                        </div>
                        <div>
                            <h1 className="text-xl font-extrabold tracking-tight text-strong">Hubungkan Portal SIMS</h1>
                            <p className="text-sm text-muted">Masuk untuk mendapatkan token akses</p>
                        </div>
                    </div>

                    <form
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            post('/connect');
                        }}
                    >
                        <label className="block">
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">Email</span>
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="sims-input"
                                required
                            />
                            {errors.email && <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.email}</p>}
                        </label>
                        <label className="block">
                            <span className="mb-1 block text-[11px] font-semibold uppercase tracking-wider text-muted">Kata Sandi</span>
                            <input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="sims-input"
                                required
                            />
                            {errors.password && <p className="mt-1 text-xs text-[var(--status-danger)]">{errors.password}</p>}
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-[var(--accent)] py-2.5 text-sm font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)] disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk & Dapatkan Token'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
