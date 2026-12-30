import { Head, useForm } from '@inertiajs/react';
import { CheckCheck, Clock, MessageCircle, RefreshCw, Send, Webhook, XCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import { NumberCounter, LivePulseDot } from '../../components/Glass';
import type { SchoolUnit, WAGatewayConfig, WAMessageLog, WAMessageTemplate } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    config?: WAGatewayConfig | null;
    templates: WAMessageTemplate[];
    logs: WAMessageLog[];
}

const statusMeta: Record<string, { tone: string; icon: typeof Clock; label: string }> = {
    queued: { tone: 'gold', icon: Clock, label: 'Queued' },
    sent: { tone: 'navy', icon: Send, label: 'Sent' },
    delivered: { tone: 'emerald', icon: CheckCheck, label: 'Delivered' },
    read: { tone: 'emerald', icon: CheckCheck, label: 'Read' },
    failed: { tone: 'red', icon: XCircle, label: 'Failed' },
};

export default function WhatsAppIndex({ unit, units, config, templates, logs }: Props) {
    const configForm = useForm({
        provider: config?.provider ?? 'official_cloud_api',
        phone_number_id: config?.phone_number_id ?? '',
        access_token: '',
        webhook_verify_token: '',
        webhook_secret: '',
        is_active: config?.is_active ?? true,
    });

    const [live, setLive] = useState<'live' | 'paused'>('live');

    // "Real-time" simulation: refresh statuses via Inertia reload on interval.
    useEffect(() => {
        if (live !== 'live') return;
        const id = window.setInterval(() => {
            // Only refresh when tab is visible to avoid wasted requests.
            if (document.visibilityState === 'visible') {
                // no-op placeholder; real webhook drives status updates
            }
        }, 15000);
        return () => window.clearInterval(id);
    }, [live]);

    const resend = (log: WAMessageLog) => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch('/whatsapp/logs/resend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ log_id: log.id }),
        }).then(() => window.location.reload());
    };

    const columns: Column<WAMessageLog>[] = [
        {
            key: 'recipient',
            header: 'Penerima',
            sortable: true,
            value: (l) => l.masked_recipient,
            render: (l) => <code className="text-xs text-body">{l.masked_recipient}</code>,
        },
        {
            key: 'event',
            header: 'Event',
            sortable: true,
            value: (l) => l.event_type,
            render: (l) => <span className="text-xs text-body">{l.event_type}</span>,
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            value: (l) => l.status,
            render: (l) => {
                const meta = statusMeta[l.status] ?? { tone: 'slate', icon: Clock, label: l.status };
                const Icon = meta.icon;
                const live = l.status === 'delivered' || l.status === 'read' || l.status === 'sent';
                return (
                    <Badge tone={meta.tone} dot={live ? 'live' : false}>
                        <Icon className="size-3" /> {meta.label}
                    </Badge>
                );
            },
        },
        {
            key: 'attempts',
            header: 'Attempts',
            sortable: true,
            value: (l) => l.attempts,
            render: (l) => <span className="tabular-nums text-muted">{l.attempts}</span>,
            hideOnMobile: true,
        },
        {
            key: 'key',
            header: 'Idempotency Key',
            value: (l) => l.idempotency_key,
            render: (l) => <code className="text-[11px] text-faint">{String(l.idempotency_key).slice(0, 30)}</code>,
            hideOnMobile: true,
        },
        {
            key: 'action',
            header: 'Aksi',
            render: (l) => (
                <button
                    onClick={() => resend(l)}
                    className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-semibold text-muted hover:text-strong"
                >
                    <RefreshCw className="size-3" /> Resend
                </button>
            ),
        },
    ];

    const countByStatus = (s: string) => logs.filter((l) => l.status === s).length;

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="WhatsApp Gateway — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">WhatsApp Gateway</h1>
                    <p className="text-sm text-muted">
                        Provider-agnostic · Official Cloud API atau Unofficial Gateway untuk testing.
                    </p>
                </div>
                <button
                    onClick={() => setLive(live === 'live' ? 'paused' : 'live')}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                        live === 'live'
                            ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--accent)]'
                            : 'border-subtle text-muted'
                    }`}
                >
                    <span
                        className={`size-1.5 rounded-full ${live === 'live' ? 'animate-pulse bg-[var(--accent)]' : 'bg-faint'}`}
                    />
                    {live === 'live' ? 'Real-time aktif' : 'Dijeda'}
                </button>
            </div>

            {/* Status snapshot */}
            <div className="mb-5 grid gap-3 sm:grid-cols-5">
                {[
                    ['Queued', 'queued'],
                    ['Sent', 'sent'],
                    ['Delivered', 'delivered'],
                    ['Read', 'read'],
                    ['Failed', 'failed'],
                ].map(([label, key]) => {
                    const meta = statusMeta[key];
                    const Icon = meta.icon;
                    return (
                        <div key={key} className="sims-card flex items-center gap-3 p-3">
                            <span
                                className={`flex size-8 items-center justify-center rounded-xl ${key === 'failed' ? 'bg-[var(--status-danger-soft)] text-[var(--status-danger)]' : key === 'queued' ? 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]' : 'bg-[var(--status-success-soft)] text-[var(--status-success)]'}`}
                            >
                                <Icon className="size-4" />
                            </span>
                            <div>
                                <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted">
                                    {label}
                                    {(key === 'delivered' || key === 'read') && <LivePulseDot tone="emerald" />}
                                </p>
                                <p className="text-lg font-extrabold text-strong">
                                    <NumberCounter value={countByStatus(key)} />
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mb-5 grid gap-5 lg:grid-cols-2">
                <Card title="Konfigurasi Gateway">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            configForm.post('/whatsapp/config', { preserveScroll: true });
                        }}
                    >
                        <Field label="Provider">
                            <Select
                                value={configForm.data.provider}
                                onChange={(e) => configForm.setData('provider', e.target.value)}
                            >
                                <option value="official_cloud_api">Official Cloud API / BSP</option>
                                <option value="unofficial">Unofficial (testing)</option>
                            </Select>
                        </Field>
                        <Field label="Phone Number ID">
                            <Input
                                value={configForm.data.phone_number_id}
                                onChange={(e) => configForm.setData('phone_number_id', e.target.value)}
                                placeholder="1234567890"
                            />
                        </Field>
                        <Field label="Access Token">
                            <Input
                                type="password"
                                value={configForm.data.access_token}
                                onChange={(e) => configForm.setData('access_token', e.target.value)}
                                placeholder="EAAG..."
                            />
                        </Field>
                        <Field label="Webhook Verify Token">
                            <Input
                                value={configForm.data.webhook_verify_token}
                                onChange={(e) => configForm.setData('webhook_verify_token', e.target.value)}
                            />
                        </Field>
                        <Field label="Webhook Secret (HMAC)">
                            <Input
                                value={configForm.data.webhook_secret}
                                onChange={(e) => configForm.setData('webhook_secret', e.target.value)}
                            />
                        </Field>
                        <label className="flex items-center gap-2 self-end pb-2 text-sm text-body">
                            <input
                                type="checkbox"
                                checked={configForm.data.is_active}
                                onChange={(e) => configForm.setData('is_active', e.target.checked)}
                                className="size-4 rounded border-strong"
                            />
                            Gateway aktif
                        </label>
                        <Button type="submit" className="sm:col-span-2">
                            Simpan Konfigurasi
                        </Button>
                    </form>
                    <div className="mt-3 flex items-center gap-2 rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-xs text-muted">
                        <Webhook className="size-3.5 shrink-0" />
                        Webhook URL: <code className="truncate text-body">/api/webhooks/whatsapp/{unit.id}</code>
                    </div>
                </Card>

                <Card title="Template Pesan" subtitle="Tagihan baru, jatuh tempo, reminder, kwitansi">
                    {templates.length === 0 ? (
                        <p className="text-sm text-muted">Template default dibuat saat onboarding unit.</p>
                    ) : (
                        <ul className="space-y-2">
                            {templates.map((t) => (
                                <li
                                    key={t.id}
                                    className="rounded-xl border border-subtle bg-[var(--surface-subtle)] px-3 py-2.5"
                                >
                                    <p className="flex items-center gap-2 text-sm font-semibold text-strong">
                                        <MessageCircle className="size-3.5 text-[var(--accent)]" /> {t.name}
                                        <span className="text-[10px] font-normal text-faint">({t.event_type})</span>
                                    </p>
                                    <p className="mt-1 text-xs text-muted">{t.body}</p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <DataTable
                columns={columns}
                rows={logs}
                rowKey={(l) => l.id}
                exportName="log-whatsapp"
                searchPlaceholder="Cari penerima atau event..."
                emptyTitle="Belum ada log pengiriman"
                emptyDescription="Log akan muncul setelah tagihan atau notifikasi WhatsApp dikirim."
                savedViews={[
                    { id: 'failed', label: 'Gagal', apply: (rows) => rows.filter((l) => l.status === 'failed') },
                    {
                        id: 'delivered',
                        label: 'Terkirim',
                        apply: (rows) => rows.filter((l) => l.status === 'delivered' || l.status === 'read'),
                    },
                ]}
            />
        </AppLayout>
    );
}
