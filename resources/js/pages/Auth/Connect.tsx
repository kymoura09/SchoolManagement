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
                    <div className="w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl">
                        <div className="mb-4 flex items-center gap-2 text-[#2e7d32]">
                            <KeyRound className="size-5" />
                            <h1 className="text-lg font-bold text-slate-800">Token API Anda</h1>
                        </div>
                        <p className="mb-3 text-sm text-slate-500">
                            Halo {name}. Salin token ini ke portal SIMS di GitHub Pages.
                        </p>
                        <code className="block break-all rounded-xl bg-slate-100 p-4 text-sm text-slate-800">{token}</code>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            <Head title="Hubungkan Portal — SIMS" />
            <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#0f2744] via-[#1e293b] to-[#2e7d32] p-4">
                <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
                    <div className="mb-5 flex items-center gap-3">
                        <div className="flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
                            <img src="/logo-sims-192.png" alt="Logo SIMS" className="size-full object-contain" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-800">Hubungkan Portal SIMS</h1>
                            <p className="text-sm text-slate-500">Masuk untuk mendapatkan token akses</p>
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
                            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Email</span>
                            <input
                                type="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2e7d32] focus:ring-2 focus:ring-[#2e7d32]/20"
                                required
                            />
                            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                        </label>
                        <label className="block">
                            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">Kata Sandi</span>
                            <input
                                type="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-[#2e7d32] focus:ring-2 focus:ring-[#2e7d32]/20"
                                required
                            />
                            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                        </label>
                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-[#2e7d32] py-2.5 text-sm font-semibold text-white hover:bg-[#256628] disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk & Dapatkan Token'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
