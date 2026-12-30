import { router } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    Briefcase,
    ClipboardCheck,
    CreditCard,
    LayoutDashboard,
    MessageCircle,
    Plus,
    Search,
    School,
    UserCheck,
    Users,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { Student } from '../types/sims';

export interface CommandItem {
    id: string;
    group: string;
    label: string;
    hint?: string;
    keywords?: string;
    icon: typeof Search;
    run: () => void;
}

interface Props {
    open: boolean;
    onClose: () => void;
    students?: Student[];
    canSwitchUnit?: boolean;
}

/**
 * Command Palette (Cmd/Ctrl + K).
 * Groups: navigasi halaman, aksi cepat, dan pencarian murid (nama / NISN).
 */
export default function CommandPalette({ open, onClose, students = [] }: Props) {
    const [query, setQuery] = useState('');
    const [active, setActive] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    const items = useMemo<CommandItem[]>(() => {
        const go = (href: string) => () => {
            onClose();
            router.visit(href);
        };

        const navigation: CommandItem[] = [
            {
                id: 'nav-dashboard',
                group: 'Navigasi',
                label: 'Dashboard',
                icon: LayoutDashboard,
                run: go('/dashboard'),
            },
            {
                id: 'nav-master',
                group: 'Navigasi',
                label: 'Master Data & Rombel',
                icon: School,
                run: go('/master-data'),
            },
            {
                id: 'nav-spmb',
                group: 'Navigasi',
                label: 'SPMB — Penerimaan Murid Baru',
                icon: UserCheck,
                run: go('/spmb'),
            },
            {
                id: 'nav-kesiswaan',
                group: 'Navigasi',
                label: 'Kesiswaan & Presensi',
                icon: ClipboardCheck,
                run: go('/kesiswaan'),
            },
            { id: 'nav-erapor', group: 'Navigasi', label: 'E-Rapor', icon: BookOpen, run: go('/erapor') },
            { id: 'nav-finance', group: 'Navigasi', label: 'Keuangan / SPP', icon: CreditCard, run: go('/finance') },
            {
                id: 'nav-whatsapp',
                group: 'Navigasi',
                label: 'WhatsApp Gateway',
                icon: MessageCircle,
                run: go('/whatsapp'),
            },
            { id: 'nav-smk', group: 'Navigasi', label: 'PKL & BKK (SMK)', icon: Briefcase, run: go('/smk') },
        ];

        const actions: CommandItem[] = [
            {
                id: 'act-payment',
                group: 'Aksi Cepat',
                label: 'Catat Pembayaran SPP',
                hint: 'Keuangan',
                icon: Plus,
                keywords: 'bayar tagihan spp',
                run: go('/finance'),
            },
            {
                id: 'act-score',
                group: 'Aksi Cepat',
                label: 'Input Nilai E-Rapor',
                hint: 'E-Rapor',
                icon: BookOpen,
                keywords: 'nilai rapor intrakurikuler',
                run: go('/erapor'),
            },
            {
                id: 'act-attendance',
                group: 'Aksi Cepat',
                label: 'Catat Presensi Harian',
                hint: 'Kesiswaan',
                icon: ClipboardCheck,
                keywords: 'absen hadir qr',
                run: go('/kesiswaan'),
            },
            {
                id: 'act-register',
                group: 'Aksi Cepat',
                label: 'Daftarkan Pendaftar SPMB',
                hint: 'SPMB',
                icon: Users,
                keywords: 'baru murid',
                run: go('/spmb'),
            },
        ];

        const studentItems: CommandItem[] = students.slice(0, 40).map((s) => ({
            id: `student-${s.id}`,
            group: 'Murid',
            label: s.name,
            hint: `${s.nisn ? `NISN ${s.nisn}` : 'Tanpa NISN'}${s.classroom?.name ? ` · ${s.classroom.name}` : ''}`,
            keywords: `${s.name} ${s.nisn ?? ''} ${s.nipd ?? ''} ${s.classroom?.name ?? ''}`,
            icon: Users,
            run: () => {
                onClose();
                router.visit(`/master-data?student=${s.id}`);
            },
        }));

        return [...navigation, ...actions, ...studentItems];
    }, [students, onClose]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return items.filter((i) => i.group !== 'Murid').slice(0, 12);
        return items
            .filter((i) => `${i.label} ${i.hint ?? ''} ${i.keywords ?? ''}`.toLowerCase().includes(q))
            .slice(0, 20);
    }, [items, query]);

    useEffect(() => {
        if (open) {
            setQuery('');
            setActive(0);
            setTimeout(() => inputRef.current?.focus(), 30);
        }
    }, [open]);

    useEffect(() => {
        setActive(0);
    }, [query]);

    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            } else if (e.key === 'ArrowDown') {
                e.preventDefault();
                setActive((a) => Math.min(a + 1, filtered.length - 1));
            } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setActive((a) => Math.max(a - 1, 0));
            } else if (e.key === 'Enter') {
                e.preventDefault();
                filtered[active]?.run();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [open, filtered, active, onClose]);

    useEffect(() => {
        const el = listRef.current?.querySelector('[data-active="true"]');
        el?.scrollIntoView({ block: 'nearest' });
    }, [active]);

    if (!open) return null;

    let lastGroup = '';
    return (
        <div
            className="fixed inset-0 z-[100] flex items-start justify-center bg-slate-950/45 px-4 pt-[12vh] backdrop-blur-[2px]"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
            role="dialog"
            aria-modal="true"
            aria-label="Command palette"
        >
            <div className="w-full max-w-xl overflow-hidden rounded-2xl border border-subtle bg-[var(--surface-card)] shadow-[var(--shadow-pop)]">
                <div className="flex items-center gap-2 border-b border-subtle px-4 py-3">
                    <Search className="size-4 shrink-0 text-faint" />
                    <input
                        ref={inputRef}
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari halaman, murid (nama/NISN), atau aksi cepat..."
                        className="w-full bg-transparent text-sm text-strong outline-none placeholder:text-faint"
                    />
                    <kbd className="hidden rounded-md border border-subtle bg-[var(--surface-subtle)] px-1.5 py-0.5 text-[10px] font-semibold text-muted sm:block">
                        ESC
                    </kbd>
                </div>

                <div ref={listRef} className="sims-scroll max-h-[52vh] overflow-y-auto p-2">
                    {filtered.length === 0 && (
                        <p className="px-3 py-8 text-center text-sm text-muted">Tidak ada hasil untuk “{query}”.</p>
                    )}
                    {filtered.map((item, idx) => {
                        const Icon = item.icon;
                        const showGroup = item.group !== lastGroup;
                        lastGroup = item.group;
                        return (
                            <div key={item.id}>
                                {showGroup && (
                                    <p className="px-3 pt-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-faint">
                                        {item.group}
                                    </p>
                                )}
                                <button
                                    data-active={idx === active}
                                    onMouseEnter={() => setActive(idx)}
                                    onClick={item.run}
                                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                                        idx === active ? 'bg-[var(--surface-muted)] text-strong' : 'text-body'
                                    }`}
                                >
                                    <Icon className="size-4 shrink-0 text-muted" />
                                    <span className="min-w-0 flex-1">
                                        <span className="block truncate font-medium">{item.label}</span>
                                        {item.hint && (
                                            <span className="block truncate text-xs text-faint">{item.hint}</span>
                                        )}
                                    </span>
                                    <ArrowRight
                                        className={`size-3.5 shrink-0 ${idx === active ? 'text-muted' : 'text-transparent'}`}
                                    />
                                </button>
                            </div>
                        );
                    })}
                </div>

                <div className="flex items-center justify-between border-t border-subtle px-4 py-2 text-[11px] text-faint">
                    <span>↑↓ navigasi · Enter pilih · Esc tutup</span>
                    <span>{filtered.length} hasil</span>
                </div>
            </div>
        </div>
    );
}
