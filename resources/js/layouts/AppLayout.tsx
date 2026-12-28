import { Link, router, usePage } from '@inertiajs/react';
import {
    BarChart3,
    BookOpen,
    Briefcase,
    ClipboardCheck,
    CreditCard,
    LayoutDashboard,
    LogOut,
    MessageCircle,
    School,
    UserCheck,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { AuthUser, SchoolUnit } from '../types/sims';

interface SharedProps {
    name: string;
    status: string | null;
    auth?: AuthUser;
    [key: string]: unknown;
}

const navItems = [
    { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/master-data', label: 'Master Data & Rombel', icon: School },
    { href: '/spmb', label: 'SPMB', icon: UserCheck },
    { href: '/kesiswaan', label: 'Kesiswaan & Presensi', icon: ClipboardCheck },
    { href: '/erapor', label: 'E-Rapor', icon: BookOpen },
    { href: '/finance', label: 'Keuangan / SPP', icon: CreditCard },
    { href: '/whatsapp', label: 'WhatsApp Gateway', icon: MessageCircle },
    { href: '/smk', label: 'PKL & BKK (SMK)', icon: Briefcase },
];

export default function AppLayout({
    unit,
    units,
    children,
}: {
    unit?: SchoolUnit | null;
    units?: SchoolUnit[];
    children: ReactNode;
}) {
    const { props, url } = usePage<SharedProps>();
    const user = props.auth;
    const [open, setOpen] = useState(false);

    const switchUnit = (id: number) => {
        router.post(`/units/${id}/switch`);
    };

    return (
        <div className="flex min-h-screen bg-slate-100 text-slate-800">
            <aside
                className={`fixed inset-y-0 left-0 z-40 w-64 transform bg-[#1e293b] text-slate-200 transition-transform lg:static lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'
                    }`}
            >
                <div className="flex h-16 items-center gap-2 border-b border-slate-700 px-5">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
                        <img src="/logo-sims-64.png" alt="Logo SIMS" className="size-full object-contain" />
                    </span>
                    <span className="text-lg font-semibold tracking-tight">SIMS</span>
                    <span className="ml-auto rounded bg-[#2e7d32] px-2 py-0.5 text-[10px] font-semibold uppercase">
                        Multi-Unit
                    </span>
                </div>
                <nav className="flex-1 space-y-1 p-3">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const active = url === item.href || url.startsWith(`${item.href}/`);
                        return (
                            <Link
                                key={item.href}
                                href={item.href}
                                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${active
                                        ? 'bg-[#2e7d32] text-white'
                                        : 'text-slate-300 hover:bg-slate-700/60 hover:text-white'
                                    }`}
                            >
                                <Icon className="size-4.5 shrink-0" />
                                {item.label}
                            </Link>
                        );
                    })}
                </nav>
                <div className="border-t border-slate-700 p-3">
                    {user && (
                        <div className="mb-2 rounded-xl bg-slate-800/70 px-3 py-2">
                            <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                            <p className="truncate text-xs text-slate-400">{user.roleLabel}</p>
                        </div>
                    )}
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-red-600 hover:text-white"
                    >
                        <LogOut className="size-4" /> Keluar
                    </Link>
                </div>
            </aside>

            <div className="flex min-h-screen flex-1 flex-col">
                <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
                    <button
                        onClick={() => setOpen((v) => !v)}
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
                        aria-label="Toggle menu"
                    >
                        <BarChart3 className="size-5" />
                    </button>

                    {unit ? (
                        <div className="flex items-center gap-2">
                            <School className="size-5 text-[#2e7d32]" />
                            <div className="leading-tight">
                                <p className="text-sm font-semibold text-slate-800">{unit.name}</p>
                                <p className="text-xs text-slate-500">
                                    NPSN {unit.npsn} · {unit.jenjang} · Fase{' '}
                                    {unit.config_flags.fases.length ? unit.config_flags.fases.join('-') : '-'}
                                </p>
                            </div>
                        </div>
                    ) : (
                        <span className="text-sm font-medium text-slate-500">Belum ada unit aktif</span>
                    )}

                    {units && units.length > 0 && (
                        <select
                            className="ml-auto rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm"
                            value={unit?.id ?? ''}
                            onChange={(e) => switchUnit(Number(e.target.value))}
                        >
                            {units.map((u) => (
                                <option key={u.id} value={u.id}>
                                    {u.name} ({u.jenjang})
                                </option>
                            ))}
                        </select>
                    )}
                </header>

                <main className="flex-1 p-4 lg:p-6">{children}</main>
            </div>
        </div>
    );
}
