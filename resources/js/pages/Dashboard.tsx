import { Head, router } from '@inertiajs/react';
import {
    ArrowRight,
    BadgeCheck,
    BookOpen,
    CalendarDays,
    CheckCircle2,
    Circle,
    ClipboardCheck,
    CreditCard,
    ListChecks,
    Receipt,
    Users,
    Wallet,
} from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { AiSummaryBar, KpiCard, Sparkline, type KpiCardProps } from '../components/DashboardWidgets';
import { GlassModal, LivePulseDot, Reveal } from '../components/Glass';
import { Badge, Button, Card, Flash } from '../components/ui';
import { useState } from 'react';
import type { AcademicYear, AuthUser, SchoolUnit, Student } from '../types/sims';

interface QueueItem {
    id: number;
    title: string;
    detail: string;
    href: string;
    kind: string;
    badge: string;
    tone: string;
}

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    students?: Student[];
    auth?: AuthUser;
    years: AcademicYear[];
    summary: {
        classrooms: number;
        students: number;
        teachers: number;
        registrations: number;
        invoices: number;
        unpaid_invoices: number;
        report_cards: number;
        attendance_today: number;
        pending_payments: number;
        pending_docs: number;
        pending_reports: number;
    };
    queue: QueueItem[];
    aiLines: string[];
    role: string;
    roleLabel: string;
    widgets: string[];
    setup: { key: string; label: string; done: boolean }[];
    setupDone: number;
}

const queueIcons: Record<string, typeof ListChecks> = {
    spmb: BadgeCheck,
    finance: Receipt,
    erapor: BookOpen,
    master: CalendarDays,
};

function greetingFor(name?: string) {
    const hour = new Date().getHours();
    const part =
        hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam';
    return name ? `${part}, ${name} 👋` : `${part} 👋`;
}

export default function Dashboard({
    unit,
    units,
    students,
    auth,
    summary,
    queue,
    aiLines,
    role: _role,
    roleLabel,
    widgets,
    setup,
    setupDone,
}: Props) {
    const [queueModal, setQueueModal] = useState<QueueItem | null>(null);
    const attendancePct = summary.students > 0 ? Math.round((summary.attendance_today / summary.students) * 100) : 0;
    const collectionPct =
        summary.invoices > 0 ? Math.round(((summary.invoices - summary.unpaid_invoices) / summary.invoices) * 100) : 0;

    const kpis: Record<string, KpiCardProps> = {
        kehadiran: {
            label: 'Kehadiran Hari Ini',
            value: `${attendancePct}%`,
            hint: `${summary.attendance_today} dari ${summary.students} murid tercatat`,
            icon: ClipboardCheck,
            tone: attendancePct >= 90 ? 'emerald' : attendancePct >= 70 ? 'gold' : 'danger',
        },
        status_rapor: {
            label: 'Status E-Rapor',
            value: summary.report_cards,
            hint: `${summary.pending_reports} draft menunggu input nilai`,
            icon: BookOpen,
            tone: summary.pending_reports > 0 ? 'gold' : 'emerald',
        },
        kuota_spmb: {
            label: 'Pendaftar SPMB',
            value: summary.registrations,
            hint: `${summary.pending_docs} berkas menunggu verifikasi`,
            icon: Users,
            tone: 'navy',
        },
        kolektibilitas: {
            label: 'Kolektibilitas SPP',
            value: `${collectionPct}%`,
            hint:
                summary.unpaid_invoices > 0 ? `${summary.unpaid_invoices} tagihan belum lunas` : 'Semua tagihan lunas',
            icon: Wallet,
            tone: collectionPct >= 80 ? 'emerald' : collectionPct >= 50 ? 'gold' : 'danger',
        },
        kpi_invoices: {
            label: 'Tagihan Aktif',
            value: summary.invoices,
            hint: `${summary.unpaid_invoices} belum lunas`,
            icon: CreditCard,
            tone: 'navy',
        },
        tunggakan: {
            label: 'Tunggakan',
            value: summary.unpaid_invoices,
            hint: 'Tagihan SPP belum lunas',
            icon: Receipt,
            tone: summary.unpaid_invoices > 0 ? 'danger' : 'emerald',
        },
        tagihan: {
            label: 'Tagihan Saya',
            value: summary.unpaid_invoices,
            hint: 'Periksa tagihan & kwitansi',
            icon: Receipt,
            tone: summary.unpaid_invoices > 0 ? 'gold' : 'emerald',
        },
        rapor: {
            label: 'Rapor Semester',
            value: summary.report_cards,
            hint: 'Rapor tersedia untuk dilihat',
            icon: BookOpen,
            tone: 'emerald',
        },
    };

    const visibleKpis = widgets.map((w) => kpis[w]).filter(Boolean);
    const showQueue = widgets.includes('action_queue');

    const trend = [62, 70, 66, 78, 74, 82, 88];
    const collectionTrend = [55, 60, 64, 70, 68, 76, collectionPct];

    return (
        <AppLayout unit={unit} units={units} students={students}>
            <Head title="Dashboard — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">Dashboard</h1>
                    <p className="text-sm text-muted">
                        {unit.name} · <Badge tone="slate">{roleLabel}</Badge>
                    </p>
                </div>
            </div>

            {/* AI-native executive summary */}
            <div className="mb-5">
                <AiSummaryBar
                    greeting={greetingFor(auth?.name)}
                    lines={aiLines}
                    action={
                        <button
                            onClick={() => router.visit(queue[0]?.href ?? '/dashboard')}
                            className="inline-flex items-center gap-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-semibold text-[var(--accent-contrast)] hover:bg-[var(--accent-hover)]"
                        >
                            Tindak lanjut <ArrowRight className="size-3.5" />
                        </button>
                    }
                />
            </div>

            {/* KPI — maksimal 4 */}
            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {visibleKpis.slice(0, 4).map((kpi, i) => (
                    <Reveal key={i} delay={i * 0.05}>
                        <KpiCard {...kpi} />
                    </Reveal>
                ))}
            </div>

            <div className="grid gap-5 lg:grid-cols-3">
                {/* Action queue */}
                {showQueue && (
                    <Card
                        title="Antrean Tindakan"
                        subtitle="Ringkasan pekerjaan yang butuh perhatian"
                        className="lg:col-span-2"
                        actions={
                            queue.length > 0 ? (
                                <Badge tone="gold" dot>
                                    {queue.length} item
                                </Badge>
                            ) : (
                                <Badge tone="emerald" dot>
                                    Bersih
                                </Badge>
                            )
                        }
                    >
                        {queue.length === 0 ? (
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-strong bg-[var(--surface-subtle)] px-6 py-8 text-center">
                                <CheckCircle2 className="size-8 text-[var(--status-success)]" />
                                <p className="mt-2 text-sm font-semibold text-strong">Semua beres!</p>
                                <p className="text-xs text-muted">
                                    Tidak ada antrean verifikasi atau tindakan mendesak saat ini.
                                </p>
                            </div>
                        ) : (
                            <ul className="space-y-2">
                                {queue.map((item) => {
                                    const Icon = queueIcons[item.kind] ?? ListChecks;
                                    return (
                                        <li key={item.id}>
                                            <button
                                                onClick={() => setQueueModal(item)}
                                                className="group flex w-full items-center gap-3 rounded-xl border border-subtle bg-[var(--surface-subtle)] px-4 py-3 text-left transition hover:bg-[var(--surface-muted)]"
                                            >
                                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-card)] text-muted ring-1 ring-[var(--border-subtle)]">
                                                    <Icon className="size-4.5" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-semibold text-strong">
                                                        {item.title}
                                                    </span>
                                                    <span className="block truncate text-xs text-muted">
                                                        {item.detail}
                                                    </span>
                                                </span>
                                                <Badge tone={item.tone}>{item.badge}</Badge>
                                                <ArrowRight className="size-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-muted" />
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </Card>
                )}

                {/* Trend — simple, quiet chart */}
                <Card title="Tren Kehadiran" subtitle="7 hari terakhir">
                    <div className="text-[var(--accent)]">
                        <Sparkline points={trend} />
                    </div>
                    <div className="mt-2 flex items-end justify-between">
                        <div>
                            <p className="text-2xl font-extrabold tabular-nums text-strong">{attendancePct}%</p>
                            <p className="text-xs text-muted">Kehadiran hari ini</p>
                        </div>
                        <Badge tone={trend[trend.length - 1] >= trend[trend.length - 2] ? 'emerald' : 'red'}>
                            {trend[trend.length - 1] >= trend[trend.length - 2] ? '+' : ''}
                            {trend[trend.length - 1] - trend[trend.length - 2]}% vs kemarin
                        </Badge>
                    </div>
                    <div className="mt-4 border-t border-subtle pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                            Kolektibilitas SPP
                        </p>
                        <div className="mt-1 text-[var(--status-info)]">
                            <Sparkline points={collectionTrend} />
                        </div>
                    </div>
                </Card>
            </div>

            {/* Setup checklist — progressive disclosure, tampil sampai selesai */}
            {setupDone < setup.length && (
                <Card
                    title="Lengkapi Setup Unit"
                    subtitle={`${setupDone}/${setup.length} langkah selesai`}
                    className="mt-5"
                >
                    <div className="mb-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                            className="h-full rounded-full bg-[var(--accent)] transition-all"
                            style={{ width: `${Math.round((setupDone / setup.length) * 100)}%` }}
                        />
                    </div>
                    <ul className="grid gap-2 sm:grid-cols-2">
                        {setup.map((item) => (
                            <li
                                key={item.key}
                                className="flex items-center gap-3 rounded-xl border border-subtle px-4 py-3 text-sm"
                            >
                                {item.done ? (
                                    <CheckCircle2 className="size-5 shrink-0 text-[var(--accent)]" />
                                ) : (
                                    <Circle className="size-5 shrink-0 text-faint" />
                                )}
                                <span className={item.done ? 'text-muted line-through' : 'font-medium text-strong'}>
                                    {item.label}
                                </span>
                            </li>
                        ))}
                    </ul>
                </Card>
            )}
            <GlassModal
                open={queueModal !== null}
                onClose={() => setQueueModal(null)}
                title={queueModal?.title ?? ''}
                subtitle={queueModal?.detail}
                size="sm"
                footer={
                    <>
                        <Button type="button" variant="secondary" size="sm" onClick={() => setQueueModal(null)}>
                            Nanti
                        </Button>
                        <Button
                            type="button"
                            size="sm"
                            onClick={() => {
                                const href = queueModal?.href ?? '/dashboard';
                                setQueueModal(null);
                                router.visit(href);
                            }}
                        >
                            Tindak lanjut
                        </Button>
                    </>
                }
            >
                <div className="flex items-center gap-2">
                    <LivePulseDot tone="gold" />
                    <p className="text-sm text-body">
                        Item ini menunggu tindakan Anda di modul {queueModal?.kind ?? 'terkait'}. Buka halaman untuk
                        memprosesnya.
                    </p>
                </div>
            </GlassModal>
        </AppLayout>
    );
}
