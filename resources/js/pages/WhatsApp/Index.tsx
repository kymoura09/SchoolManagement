import { Head, useForm } from '@inertiajs/react';
import { RefreshCw, Send } from 'lucide-react';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import AppLayout from '../../layouts/AppLayout';
import type { SchoolUnit, WAGatewayConfig, WAMessageLog, WAMessageTemplate } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    config?: WAGatewayConfig | null;
    templates: WAMessageTemplate[];
    logs: WAMessageLog[];
}

const statusTone: Record<string, string> = {
    queued: 'gold',
    sent: 'navy',
    delivered: 'emerald',
    read: 'emerald',
    failed: 'red',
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

    const resend = (log: WAMessageLog) => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch('/whatsapp/logs/resend', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ log_id: log.id }),
        }).then(() => window.location.reload());
    };

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="WhatsApp Gateway — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">WhatsApp Gateway</h1>
                <p className="text-sm text-slate-500">
                    Provider-agnostic: Official Cloud API (template Utility) atau Unofficial Gateway untuk testing.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Konfigurasi Gateway">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            configForm.post('/whatsapp/config', { preserveScroll: true });
                        }}
                    >
                        <Field label="Provider">
                            <Select value={configForm.data.provider} onChange={(e) => configForm.setData('provider', e.target.value)}>
                                <option value="official_cloud_api">Official Cloud API / BSP</option>
                                <option value="unofficial">Unofficial (testing)</option>
                            </Select>
                        </Field>
                        <Field label="Phone Number ID">
                            <Input value={configForm.data.phone_number_id} onChange={(e) => configForm.setData('phone_number_id', e.target.value)} placeholder="1234567890" />
                        </Field>
                        <Field label="Access Token">
                            <Input type="password" value={configForm.data.access_token} onChange={(e) => configForm.setData('access_token', e.target.value)} placeholder="EAAG..." />
                        </Field>
                        <Field label="Webhook Verify Token">
                            <Input value={configForm.data.webhook_verify_token} onChange={(e) => configForm.setData('webhook_verify_token', e.target.value)} />
                        </Field>
                        <Field label="Webhook Secret (HMAC)">
                            <Input value={configForm.data.webhook_secret} onChange={(e) => configForm.setData('webhook_secret', e.target.value)} />
                        </Field>
                        <label className="flex items-center gap-2 text-sm text-slate-600">
                            <input type="checkbox" checked={configForm.data.is_active} onChange={(e) => configForm.setData('is_active', e.target.checked)} />
                            Gateway aktif
                        </label>
                        <Button type="submit" className="sm:col-span-2">Simpan Konfigurasi</Button>
                    </form>
                    <p className="mt-3 text-xs text-slate-500">
                        Webhook URL: <code className="rounded bg-slate-100 px-1.5 py-0.5">/api/webhooks/whatsapp/{unit.id}</code>
                    </p>
                </Card>

                <Card title="Template Pesan" subtitle="Tagihan baru, jatuh tempo, reminder, kwitansi">
                    <ul className="space-y-2 text-sm">
                        {templates.map((t) => (
                            <li key={t.id} className="rounded-xl bg-slate-50 px-3 py-2">
                                <p className="font-semibold text-slate-700">{t.name} <span className="text-xs font-normal text-slate-400">({t.event_type})</span></p>
                                <p className="mt-1 text-slate-500">{t.body}</p>
                            </li>
                        ))}
                        {templates.length === 0 && (
                            <li className="rounded-xl bg-slate-50 px-3 py-4 text-center text-slate-400">
                                Template default dibuat saat onboarding unit.
                            </li>
                        )}
                    </ul>
                </Card>
            </div>

            <Card title="Log Pengiriman" subtitle="Nomor ter-masking di UI · resend untuk pesan gagal" className="mt-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">Penerima</th>
                                <th className="py-2">Event</th>
                                <th className="py-2">Status</th>
                                <th className="py-2">Attempts</th>
                                <th className="py-2">Idempotency Key</th>
                                <th className="py-2">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {logs.map((log) => (
                                <tr key={log.id} className="border-t border-slate-100">
                                    <td className="py-2 font-mono text-xs">{log.masked_recipient}</td>
                                    <td className="py-2">{log.event_type}</td>
                                    <td className="py-2">
                                        <Badge tone={statusTone[log.status] ?? 'slate'}>{log.status}</Badge>
                                    </td>
                                    <td className="py-2">{log.attempts}</td>
                                    <td className="max-w-48 truncate py-2 font-mono text-xs text-slate-500">{log.idempotency_key}</td>
                                    <td className="py-2">
                                        <button
                                            onClick={() => resend(log)}
                                            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                                        >
                                            {log.status === 'failed' ? <RefreshCw className="size-3.5" /> : <Send className="size-3.5" />}
                                            Resend
                                        </button>
                                    </td>
                                </tr>
                            ))}
                            {logs.length === 0 && (
                                <tr>
                                    <td colSpan={6} className="py-6 text-center text-slate-400">
                                        Belum ada log pengiriman.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AppLayout>
    );
}
