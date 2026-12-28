import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import type { Classroom, Invoice, Payment, SchoolUnit } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    invoices: Invoice[];
    payments: Payment[];
    classrooms: Classroom[];
}

export default function FinanceIndex({ unit, units, invoices, payments, classrooms }: Props) {
    const generateForm = useForm({
        classroom_id: classrooms[0]?.id ?? 0,
        title: 'SPP Bulanan',
        amount: 350000,
        due_date: new Date().toISOString().slice(0, 10),
    });
    const paymentForm = useForm({ invoice_id: invoices[0]?.id ?? 0, amount: 0, method: 'transfer', reference: '', proof_url: '' });

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="Keuangan / SPP — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Keuangan / E-Billing</h1>
                <p className="text-sm text-slate-500">Tagihan SPP massal, verifikasi bukti pembayaran, kwitansi digital, dan tunggakan.</p>
            </div>

            <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <Card title="Generate Tagihan Massal" subtitle="Satu rombel, satu bulan">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            generateForm.post('/finance/invoices/generate', { preserveScroll: true });
                        }}
                    >
                        <Field label="Rombel">
                            <Select value={generateForm.data.classroom_id} onChange={(e) => generateForm.setData('classroom_id', Number(e.target.value))}>
                                {classrooms.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Judul Tagihan">
                            <Input value={generateForm.data.title} onChange={(e) => generateForm.setData('title', e.target.value)} />
                        </Field>
                        <Field label="Nominal (Rp)">
                            <Input type="number" value={generateForm.data.amount} onChange={(e) => generateForm.setData('amount', Number(e.target.value))} />
                        </Field>
                        <Field label="Jatuh Tempo">
                            <Input type="date" value={generateForm.data.due_date} onChange={(e) => generateForm.setData('due_date', e.target.value)} />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Buat Tagihan & Kirim WhatsApp</Button>
                    </form>
                </Card>

                <Card title="Catat Pembayaran Manual" subtitle="Masuk antrean verifikasi bendahara">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            paymentForm.post('/finance/payments', { preserveScroll: true, onSuccess: () => paymentForm.reset() });
                        }}
                    >
                        <Field label="Tagihan">
                            <Select value={paymentForm.data.invoice_id} onChange={(e) => paymentForm.setData('invoice_id', Number(e.target.value))}>
                                {invoices.map((inv) => (
                                    <option key={inv.id} value={inv.id}>{inv.invoice_number} — {inv.title}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Nominal (Rp)">
                            <Input type="number" value={paymentForm.data.amount} onChange={(e) => paymentForm.setData('amount', Number(e.target.value))} />
                        </Field>
                        <Field label="Metode">
                            <Select value={paymentForm.data.method} onChange={(e) => paymentForm.setData('method', e.target.value)}>
                                <option value="transfer">Transfer Manual</option>
                                <option value="qris">QRIS</option>
                                <option value="va">Virtual Account</option>
                                <option value="cash">Tunai</option>
                            </Select>
                        </Field>
                        <Field label="Referensi">
                            <Input value={paymentForm.data.reference} onChange={(e) => paymentForm.setData('reference', e.target.value)} />
                        </Field>
                        <Field label="URL Bukti">
                            <Input value={paymentForm.data.proof_url} onChange={(e) => paymentForm.setData('proof_url', e.target.value)} placeholder="https://..." />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Kirim Pembayaran</Button>
                    </form>
                </Card>
            </div>

            <Card title="Tagihan & Tunggakan" className="mb-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">Nomor</th>
                                <th className="py-2">Judul</th>
                                <th className="py-2">Nominal</th>
                                <th className="py-2">Dibayar</th>
                                <th className="py-2">Jatuh Tempo</th>
                                <th className="py-2">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {invoices.map((inv) => (
                                <tr key={inv.id} className="border-t border-slate-100">
                                    <td className="py-2 font-mono text-xs">{inv.invoice_number}</td>
                                    <td className="py-2">{inv.title}</td>
                                    <td className="py-2">Rp{inv.amount.toLocaleString('id-ID')}</td>
                                    <td className="py-2">Rp{inv.paid_amount.toLocaleString('id-ID')}</td>
                                    <td className="py-2">{inv.due_date.slice(0, 10)}</td>
                                    <td className="py-2">
                                        <Badge tone={inv.status === 'paid' ? 'emerald' : inv.status === 'partial' ? 'gold' : 'red'}>
                                            {inv.status}
                                        </Badge>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Card title="Antrean Verifikasi Bukti Pembayaran">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">Tagihan</th>
                                <th className="py-2">Nominal</th>
                                <th className="py-2">Metode</th>
                                <th className="py-2">Status</th>
                                <th className="py-2">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {payments.map((p) => (
                                <tr key={p.id} className="border-t border-slate-100">
                                    <td className="py-2 font-mono text-xs">{p.invoice?.invoice_number ?? `#${p.invoice_id}`}</td>
                                    <td className="py-2">Rp{p.amount.toLocaleString('id-ID')}</td>
                                    <td className="py-2 capitalize">{p.method}</td>
                                    <td className="py-2">
                                        <Badge tone={p.status === 'verified' ? 'emerald' : p.status === 'rejected' ? 'red' : 'gold'}>
                                            {p.status}
                                        </Badge>
                                    </td>
                                    <td className="py-2">
                                        {p.status === 'pending' && (
                                            <div className="flex gap-1.5">
                                                <VerifyButton id={p.id} action="verify" label="Verifikasi" color="bg-[#2e7d32]" />
                                                <VerifyButton id={p.id} action="reject" label="Tolak" color="bg-red-600" />
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AppLayout>
    );
}

function VerifyButton({ id, action, label, color }: { id: number; action: string; label: string; color: string }) {
    return (
        <button
            onClick={() => {
                const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
                void fetch(`/finance/payments/${id}/verify`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                    body: JSON.stringify({ action }),
                }).then(() => window.location.reload());
            }}
            className={`rounded-lg px-2.5 py-1 text-xs font-semibold text-white ${color}`}
        >
            {label}
        </button>
    );
}
