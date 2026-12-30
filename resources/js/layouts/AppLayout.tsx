import { Link, router, usePage } from '@inertiajs/react';
import {
    BookOpen,
    Briefcase,
    ChevronDown,
    ChevronLeft,
    ClipboardCheck,
    Command,
    CreditCard,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageCircle,
    Moon,
    Search,
    School,
    Sun,
    UserCheck,
    X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState, type ReactNode } from 'react';
import { useTheme } from '../lib/theme';
import type { AbilityMap, AuthUser, MenuItem, SchoolUnit, Student } from '../types/sims';
import CommandPalette from '../components/CommandPalette';
import { AmbientCanvas, EASE_OUT } from '../components/Glass';
import { JenjangBadge } from '../components/ui';

interface SharedProps {
    name: string;
    status: string | null;
    auth?: AuthUser;
    abilities?: AbilityMap;
    menu?: MenuItem[];
    roles?: string[];
    [key: string]: unknown;
}

const navSections: {
    label: string;
    items: { href: string; label: string; icon: typeof School; roles?: string[] }[];
}[] = [
    {
        label: 'Utama',
        items: [
            { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { href: '/master-data', label: 'Master Data & Rombel', icon: School },
            { href: '/users', label: 'Akun Guru & Staf', icon: UserCheck },
            { href: '/kesiswaan', label: 'Kesiswaan & Presensi', icon: ClipboardCheck },
        ],
    },
    {
        label: 'Akademik & Penerimaan',
        items: [
            { href: '/spmb', label: 'SPMB', icon: UserCheck },
            { href: '/erapor', label: 'E-Rapor', icon: BookOpen },
            { href: '/smk', label: 'PKL & BKK', icon: Briefcase },
        ],
    },
    {
        label: 'Keuangan & Komunikasi',
        items: [
            { href: '/finance', label: 'Keuangan / SPP', icon: CreditCard },
            { href: '/whatsapp', label: 'WhatsApp Gateway', icon: MessageCircle },
        ],
    },
];

/**
 * Sidebar entries visible to the user. The server is the source of truth:
 * `props.menu` is already filtered by RBAC permission and jenjang gates. When
 * `menu` is absent (legacy payload) we fall back to the full nav.
 */
function visibleNav(menu: MenuItem[] | undefined, unit?: SchoolUnit | null) {
    if (!Array.isArray(menu) || menu.length === 0) return navSections;
    const allowed = new Set(menu.map((m) => m.href));
    return navSections
        .map((section) => ({
            ...section,
            items: section.items.filter((item) => {
                if (item.href === '/smk' && unit && unit.jenjang !== 'SMK') return false;
                return allowed.has(item.href);
            }),
        }))
        .filter((section) => section.items.length > 0);
}

const COLLAPSE_KEY = 'sims-sidebar-collapsed';

export default function AppLayout({
    unit,
    units,
    students = [],
    children,
}: {
    unit?: SchoolUnit | null;
    units?: SchoolUnit[];
    students?: Student[];
    children: ReactNode;
}) {
    const { props, url } = usePage<SharedProps>();
    const user = props.auth;
    const sections = visibleNav(props.menu, unit);
    const { isDark, toggle } = useTheme();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [collapsed, setCollapsed] = useState(() => {
        try {
            return localStorage.getItem(COLLAPSE_KEY) === '1';
        } catch {
            return false;
        }
    });
    const [paletteOpen, setPaletteOpen] = useState(false);
    const [unitMenuOpen, setUnitMenuOpen] = useState(false);

    useEffect(() => {
        try {
            localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0');
        } catch {
            /* ignore */
        }
    }, [collapsed]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setPaletteOpen(true);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, []);

    const switchUnit = (id: number) => {
        setUnitMenuOpen(false);
        router.post(`/units/${id}/switch`);
    };

    const isSuper = user?.role === 'super_admin';
    const canSwitch = isSuper && (units?.length ?? 0) > 0;

    return (
        <AmbientCanvas className="flex text-body">
            {/* Mobile backdrop */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 bg-slate-950/40 lg:hidden" onClick={() => setMobileOpen(false)} />
            )}

            {/* Sidebar — Dark Slate / Deep Navy */}
            <aside
                className={`fixed inset-y-0 left-0 z-50 flex shrink-0 flex-col bg-[#1e293b] text-slate-200 transition-all duration-200 lg:sticky lg:top-0 lg:h-screen ${
                    mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                } ${collapsed ? 'w-[76px]' : 'w-64'}`}
            >
                {/* Brand */}
                <div
                    className={`flex h-16 shrink-0 items-center gap-2 border-b border-slate-700/60 ${collapsed ? 'justify-center px-2' : 'px-4'}`}
                >
                    <img
                        src="/logo-sims-64.png"
                        alt="Logo SIMS"
                        className="size-9 shrink-0 rounded-xl bg-white object-contain p-1"
                    />
                    {!collapsed && (
                        <div className="min-w-0 leading-tight">
                            <p className="text-base font-extrabold tracking-tight text-white">SIMS</p>
                            <p className="truncate text-[10px] uppercase tracking-wider text-slate-400">
                                Manajemen Sekolah
                            </p>
                        </div>
                    )}
                    <button
                        className={`ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white ${collapsed ? 'hidden' : ''} lg:flex`}
                        onClick={() => setCollapsed((v) => !v)}
                        aria-label="Ciutkan sidebar"
                        title="Ciutkan sidebar"
                    >
                        <ChevronLeft className="size-4" />
                    </button>
                    <button
                        className="ml-auto rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white lg:hidden"
                        onClick={() => setMobileOpen(false)}
                        aria-label="Tutup menu"
                    >
                        <X className="size-4" />
                    </button>
                </div>

                {/* Expand button when collapsed */}
                {collapsed && (
                    <button
                        onClick={() => setCollapsed(false)}
                        className="mx-auto mt-2 hidden rounded-lg p-1.5 text-slate-400 hover:bg-slate-700 hover:text-white lg:block"
                        aria-label="Lebarkan sidebar"
                    >
                        <Menu className="size-4" />
                    </button>
                )}

                {/* Nav */}
                <nav className="sims-scroll flex-1 space-y-4 overflow-y-auto px-3 py-4">
                    {sections.map((section) => (
                        <div key={section.label}>
                            {!collapsed && (
                                <p className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                    {section.label}
                                </p>
                            )}
                            <div className="space-y-0.5">
                                {section.items.map((item) => {
                                    const Icon = item.icon;
                                    const active = url === item.href || url.startsWith(`${item.href}/`);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            title={collapsed ? item.label : undefined}
                                            className={`relative flex items-center gap-3 rounded-xl px-2.5 py-2 text-sm font-medium transition ${
                                                active
                                                    ? 'text-white'
                                                    : 'text-slate-300 hover:bg-white/5 hover:text-white'
                                            } ${collapsed ? 'justify-center' : ''}`}
                                        >
                                            {active && (
                                                <motion.span
                                                    layoutId="nav-active-pill"
                                                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                                                    className="absolute inset-0 rounded-xl bg-[var(--accent)] shadow-[0_10px_24px_-10px_var(--accent-glow)] ring-1 ring-white/10"
                                                />
                                            )}
                                            <Icon className="relative z-10 size-[18px] shrink-0" />
                                            {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    ))}
                </nav>

                {/* User footer */}
                <div className="border-t border-slate-700/60 p-3">
                    {user && (
                        <div
                            className={`mb-2 flex items-center gap-2.5 rounded-xl bg-slate-800/70 px-2.5 py-2 ${collapsed ? 'justify-center' : ''}`}
                        >
                            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-[#2e7d32] text-xs font-bold text-white">
                                {user.name.slice(0, 1).toUpperCase()}
                            </div>
                            {!collapsed && (
                                <div className="min-w-0 leading-tight">
                                    <p className="truncate text-xs font-semibold text-white">{user.name}</p>
                                    <p className="truncate text-[10px] text-slate-400">{user.roleLabel}</p>
                                </div>
                            )}
                        </div>
                    )}
                    <Link
                        href="/logout"
                        method="post"
                        as="button"
                        title="Keluar"
                        className={`flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 px-2.5 py-2 text-xs font-semibold text-slate-300 hover:bg-red-600 hover:text-white ${
                            collapsed ? 'px-0' : ''
                        }`}
                    >
                        <LogOut className="size-4" />
                        {!collapsed && 'Keluar'}
                    </Link>
                </div>
            </aside>

            {/* Main column */}
            <div className="flex min-w-0 flex-1 flex-col">
                {/* Topbar — quiet chrome */}
                <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-white/10 bg-[var(--surface-card)]/70 px-3 backdrop-blur-xl lg:px-6">
                    <button
                        onClick={() => setMobileOpen(true)}
                        className="rounded-lg p-2 text-muted hover:bg-[var(--surface-muted)] lg:hidden"
                        aria-label="Buka menu"
                    >
                        <Menu className="size-5" />
                    </button>

                    {/* Multi-unit switcher */}
                    <div className="relative">
                        {unit ? (
                            <button
                                onClick={() => canSwitch && setUnitMenuOpen((v) => !v)}
                                className={`flex items-center gap-2 rounded-xl border border-subtle bg-[var(--surface-subtle)] px-2.5 py-1.5 text-left transition ${
                                    canSwitch ? 'hover:bg-[var(--surface-muted)]' : 'cursor-default'
                                }`}
                            >
                                <JenjangBadge jenjang={unit.jenjang} />
                                <div className="min-w-0 leading-tight">
                                    <p className="max-w-[42vw] truncate text-sm font-semibold text-strong lg:max-w-xs">
                                        {unit.name}
                                    </p>
                                    <p className="truncate text-[11px] text-muted">
                                        NPSN {unit.npsn} · Fase {unit.config_flags.fases.join('-') || '-'}
                                    </p>
                                </div>
                                {canSwitch && <ChevronDown className="size-4 shrink-0 text-muted" />}
                            </button>
                        ) : (
                            <span className="text-sm font-medium text-muted">Belum ada unit aktif</span>
                        )}

                        {unitMenuOpen && canSwitch && units && (
                            <>
                                <div className="fixed inset-0 z-40" onClick={() => setUnitMenuOpen(false)} />
                                <div className="sims-glass-heavy sims-animate-in absolute top-full left-0 z-50 mt-2 w-80 overflow-hidden p-1.5">
                                    <p className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-faint">
                                        Pindah Unit Sekolah
                                    </p>
                                    <div className="sims-scroll max-h-72 overflow-y-auto">
                                        {units.map((u) => (
                                            <button
                                                key={u.id}
                                                onClick={() => switchUnit(u.id)}
                                                className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition ${
                                                    u.id === unit?.id
                                                        ? 'bg-[var(--surface-muted)]'
                                                        : 'hover:bg-[var(--surface-subtle)]'
                                                }`}
                                            >
                                                <JenjangBadge jenjang={u.jenjang} />
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate font-medium text-strong">
                                                        {u.name}
                                                    </span>
                                                    <span className="block text-[11px] text-muted">NPSN {u.npsn}</span>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Command palette trigger */}
                    <button
                        onClick={() => setPaletteOpen(true)}
                        className="ml-auto flex items-center gap-2 rounded-xl border border-subtle bg-[var(--surface-subtle)] px-2.5 py-2 text-sm text-muted transition hover:bg-[var(--surface-muted)]"
                        aria-label="Buka pencarian cepat"
                    >
                        <Search className="size-4" />
                        <span className="hidden sm:inline">Cari cepat...</span>
                        <kbd className="hidden items-center gap-0.5 rounded-md border border-subtle bg-[var(--surface-card)] px-1.5 py-0.5 text-[10px] font-semibold sm:flex">
                            <Command className="size-3" /> K
                        </kbd>
                    </button>

                    {/* Theme toggle */}
                    <button
                        onClick={toggle}
                        className="rounded-xl border border-subtle bg-[var(--surface-subtle)] p-2 text-muted transition hover:bg-[var(--surface-muted)]"
                        aria-label={isDark ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'}
                        title={isDark ? 'Mode terang' : 'Mode gelap'}
                    >
                        {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
                    </button>
                </header>

                <main className="sims-scroll flex-1 p-4 lg:p-6">
                    <AnimatePresence mode="wait" initial={false}>
                        <motion.div
                            key={url}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -6 }}
                            transition={{ duration: 0.25, ease: EASE_OUT }}
                        >
                            {children}
                        </motion.div>
                    </AnimatePresence>
                </main>
            </div>

            <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} students={students} />
        </AmbientCanvas>
    );
}
