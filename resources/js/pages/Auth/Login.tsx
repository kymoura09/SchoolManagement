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
                <div className="w-full max-w-md rounded-3xl bg-white p-8 shadow-2xl">
                    <div className="mb-6 flex items-center gap-3">
                        <div className="flex size-12 items-center justify-center overflow-hidden rounded-2xl bg-white p-1 shadow-sm ring-1 ring-slate-200">
                            <img src="/logo-sims-192.png" alt="Logo SIMS" className="size-full object-contain" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-800">SIMS</h1>
                            <p className="text-sm text-slate-500">Sistem Informasi Manajemen Sekolah</p>
                        </div>
                    </div>

                    <Flash />

                    <form onSubmit={submit} className="space-y-4">
                        <label className="block">
                            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Email
                            </span>
                            <div className="relative">
                                <Mail className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
                                <input
                                    type="email"
                                    value={data.email}
                                    onChange={(e) => setData('email', e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#2e7d32] focus:ring-2 focus:ring-[#2e7d32]/20"
                                    placeholder="admin@sekolah.sch.id"
                                    required
                                />
                            </div>
                            {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
                        </label>

                        <label className="block">
                            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                                Kata Sandi
                            </span>
                            <div className="relative">
                                <Lock className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
                                <input
                                    type="password"
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    className="w-full rounded-xl border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-[#2e7d32] focus:ring-2 focus:ring-[#2e7d32]/20"
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                            {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
                        </label>

                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input
                                type="checkbox"
                                checked={data.remember}
                                onChange={(e) => setData('remember', e.target.checked)}
                                className="size-4 rounded border-slate-300"
                            />
                            Ingat saya
                        </label>

                        <button
                            type="submit"
                            disabled={processing}
                            className="w-full rounded-xl bg-[#2e7d32] py-2.5 text-sm font-semibold text-white transition hover:bg-[#256628] disabled:opacity-60"
                        >
                            {processing ? 'Memproses...' : 'Masuk'}
                        </button>
                    </form>
                </div>
            </div>
        </>
    );
}
