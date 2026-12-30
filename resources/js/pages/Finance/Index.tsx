import { Head, useForm } from '@inertiajs/react';
import { BadgeCheck, Banknote, CheckCircle2, FileImage, Receipt, ShieldCheck, XCircle } from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, EmptyState, Field, Flash, Input, Select } from '../../components/ui';
import type { Classroom, Invoice, Payment, SchoolUnit, Student } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    students?: Student[];
    invoices: Invoice[];
    payments: Payment[];
    classrooms: Classroom[];
}

export default function FinanceIndex({ unit, units, students, invoices, payments, classrooms }: Props) {
    const [selectedPaymentId, setSelectedPaymentId] = useState<number | null>(
        payments.find((p) => p.status === 'pending')?.id ?? payments[0]?.id ?? null,
    );

    const selectedPayment = useMemo(
        () => payments.find((p) => p.id === selectedPaymentId) ?? null,
        [payments, selectedPaymentId],
    );
    const selectedInvoice = useMemo(
        () =>
            selectedPayment
                ? (invoices.find((i) => i.id === selectedPayment.invoice_id) ?? selectedPayment.invoice)
                : null,
        [invoices, selectedPayment],
    );

    const generateForm = useForm({
        classroom_id: classrooms[0]?.id ?? 0,
        title: 'SPP Bulanan',
        amount: 350000,
        due_date: new Date().toISOString().slice(0, 10),
    });

    const paymentForm = useForm({
        invoice_id: invoices[0]?.id ?? 0,
        amount: 0,
        method: 'transfer',
        reference: '',
        proof_url: '',
    });

    const verify = (id: number, action: 'verify' | 'reject') => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/finance/payments/${id}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ action }),
        }).then(() => window.location.reload());
    };

    const pending = payments.filter((p) => p.status === 'pending');
    const paidCount = invoices.filter((i) => i.status === 'paid').length;
    const collectionPct = invoices.length > 0 ? Math.round((paidCount / invoices.length) * 100) : 0;

    const invoiceColumns: Column<Invoice>[] = [
        {
            key: 'number',
            header: 'Nomor',
            sortable: true,
            value: (i) => i.invoice_number,
            render: (i) => <code className="text-xs text-body">{i.invoice_number}</code>,
        },
        {
            key: 'title',
            header: 'Judul',
            sortable: true,
            value: (i) => i.title,
            render: (i) => <span className="font-medium text-strong">{i.title}</span>,
        },
        {
            key: 'amount',
            header: 'Nominal',
            sortable: true,
            value: (i) => i.amount,
            render: (i) => <span className="tabular-nums">Rp{i.amount.toLocaleString('id-ID')}</span>,
        },
        {
            key: 'paid',
            header: 'Dibayar',
            sortable: true,
            value: (i) => i.paid_amount,
            render: (i) => <span className="tabular-nums text-muted">Rp{i.paid_amount.toLocaleString('id-ID')}</span>,
            hideOnMobile: true,
        },
        {
            key: 'due',
            header: 'Jatuh Tempo',
            sortable: true,
            value: (i) => i.due_date,
            render: (i) => String(i.due_date).slice(0, 10),
            hideOnMobile: true,
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            value: (i) => i.status,
            render: (i) => (
                <Badge tone={i.status === 'paid' ? 'emerald' : i.status === 'partial' ? 'gold' : 'red'} dot>
                    {i.status}
                </Badge>
            ),
        },
    ];

    return (
        <AppLayout unit={unit} units={units} students={students}>
            <Head title="Keuangan / SPP — SIMS" />
            <Flash />

            <div className="mb-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-strong">Keuangan / E-Billing</h1>
                <p className="text-sm text-muted">
                    Rekonsiliasi pembayaran, tagihan SPP massal, kwitansi digital, dan tunggakan.
                </p>
            </div>

            {/* Quick metrics */}
            <div className="mb-5 grid gap-4 sm:grid-cols-3">
                <div className="sims-card p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Kolektibilitas</p>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-strong">{collectionPct}%</p>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]">
                        <div
                            className="h-full rounded-full bg-[var(--accent)]"
                            style={{ width: `${collectionPct}%` }}
                        />
                    </div>
                </div>
                <div className="sims-card p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Menunggu Verifikasi</p>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-strong">{pending.length}</p>
                    <p className="mt-1 text-xs text-muted">Bukti transfer masuk antrean</p>
                </div>
                <div className="sims-card p-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">Tagihan Belum Lunas</p>
                    <p className="mt-1 text-2xl font-extrabold tabular-nums text-strong">
                        {invoices.filter((i) => i.status !== 'paid').length}
                    </p>
                    <p className="mt-1 text-xs text-muted">Dari {invoices.length} tagihan</p>
                </div>
            </div>

            {/* Split-view reconciliation */}
            <div className="mb-5 grid gap-5 lg:grid-cols-5">
                {/* Left: queue */}
                <Card
                    title="Antrean Rekonsiliasi"
                    subtitle="Pilih bukti untuk ditinjau"
                    className="lg:col-span-2"
                    padded={false}
                >
                    <div className="sims-scroll max-h-[420px] overflow-y-auto p-3">
                        {payments.length === 0 ? (
                            <EmptyState
                                icon={<Receipt className="size-5" />}
                                title="Belum ada pembayaran"
                                description="Catat pembayaran manual atau tunggu bukti transfer dari orang tua."
                            />
                        ) : (
                            <ul className="space-y-1.5">
                                {payments.map((p) => {
                                    const active = p.id === selectedPaymentId;
                                    return (
                                        <li key={p.id}>
                                            <button
                                                onClick={() => setSelectedPaymentId(p.id)}
                                                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition ${
                                                    active
                                                        ? 'border-[var(--accent)] bg-[var(--accent-soft)]'
                                                        : 'border-subtle bg-[var(--surface-subtle)] hover:bg-[var(--surface-muted)]'
                                                }`}
                                            >
                                                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-card)] text-muted ring-1 ring-[var(--border-subtle)]">
                                                    <Receipt className="size-4" />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-xs font-semibold text-strong">
                                                        {p.invoice?.invoice_number ?? `#${p.invoice_id}`}
                                                    </span>
                                                    <span className="block text-[11px] text-muted">
                                                        Rp{p.amount.toLocaleString('id-ID')} · {p.method}
                                                    </span>
                                                </span>
                                                <Badge
                                                    tone={
                                                        p.status === 'verified'
                                                            ? 'emerald'
                                                            : p.status === 'rejected'
                                                              ? 'red'
                                                              : 'gold'
                                                    }
                                                    dot
                                                >
                                                    {p.status}
                                                </Badge>
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </Card>

                {/* Right: evidence preview + actions */}
                <Card
                    title="Pratinjau Bukti & Verifikasi"
                    subtitle="Tinjau lalu verifikasi atau tolak"
                    className="lg:col-span-3"
                >
                    {!selectedPayment ? (
                        <EmptyState
                            icon={<FileImage className="size-5" />}
                            title="Pilih pembayaran di sebelah kiri"
                            description="Pratinjau bukti transfer dan aksi verifikasi akan tampil di sini."
                        />
                    ) : (
                        <div className="space-y-4">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div className="rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                                        Tagihan
                                    </p>
                                    <p className="mt-0.5 text-sm font-bold text-strong">
                                        {selectedInvoice?.invoice_number ?? `#${selectedPayment.invoice_id}`}
                                    </p>
                                    <p className="text-xs text-muted">{selectedInvoice?.title ?? '-'}</p>
                                </div>
                                <div className="rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3">
                                    <p className="text-[10px] font-semibold uppercase tracking-wider text-muted">
                                        Nominal Dibayar
                                    </p>
                                    <p className="mt-0.5 text-sm font-bold text-strong tabular-nums">
                                        Rp{selectedPayment.amount.toLocaleString('id-ID')}
                                    </p>
                                    <p className="text-xs text-muted capitalize">{selectedPayment.method}</p>
                                </div>
                            </div>

                            {/* Evidence preview */}
                            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-strong bg-[var(--surface-subtle)] px-6 py-10 text-center">
                                <FileImage className="size-10 text-faint" />
                                <p className="mt-2 text-sm font-semibold text-strong">
                                    {selectedPayment.proof_url
                                        ? 'Bukti transfer terlampir'
                                        : 'Bukti transfer belum diunggah'}
                                </p>
                                <p className="mt-0.5 max-w-sm truncate text-xs text-muted">
                                    {selectedPayment.proof_url ??
                                        'Transfer manual tanpa bukti — verifikasi berdasarkan referensi.'}
                                </p>
                                <p className="mt-2 text-[11px] text-faint">
                                    Referensi: {selectedPayment.reference ?? '—'}
                                </p>
                            </div>

                            {selectedPayment.status === 'pending' ? (
                                <div className="flex flex-wrap gap-2">
                                    <Button type="button" onClick={() => verify(selectedPayment.id, 'verify')}>
                                        <BadgeCheck className="size-4" /> Verifikasi &amp; Kirim Kwitansi
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="danger"
                                        onClick={() => verify(selectedPayment.id, 'reject')}
                                    >
                                        <XCircle className="size-4" /> Tolak
                                    </Button>
                                </div>
                            ) : (
                                <div className="flex items-center gap-2 text-sm text-muted">
                                    {selectedPayment.status === 'verified' ? (
                                        <>
                                            <CheckCircle2 className="size-4 text-[var(--status-success)]" /> Pembayaran
                                            sudah diverifikasi.
                                        </>
                                    ) : (
                                        <>
                                            <XCircle className="size-4 text-[var(--status-danger)]" /> Pembayaran
                                            ditolak.
                                        </>
                                    )}
                                </div>
                            )}
                        </div>
                    )}
                </Card>
            </div>

            {/* Generate + manual payment */}
            <div className="mb-5 grid gap-5 lg:grid-cols-2">
                <Card title="Generate Tagihan Massal" subtitle="Satu rombel, satu bulan">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            generateForm.post('/finance/invoices/generate', { preserveScroll: true });
                        }}
                    >
                        <Field label="Rombel">
                            <Select
                                value={generateForm.data.classroom_id}
                                onChange={(e) => generateForm.setData('classroom_id', Number(e.target.value))}
                            >
                                {classrooms.map((c) => (
                                    <option key={c.id} value={c.id}>
                                        {c.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Judul Tagihan">
                            <Input
                                value={generateForm.data.title}
                                onChange={(e) => generateForm.setData('title', e.target.value)}
                            />
                        </Field>
                        <Field label="Nominal (Rp)">
                            <Input
                                type="number"
                                value={generateForm.data.amount}
                                onChange={(e) => generateForm.setData('amount', Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Jatuh Tempo">
                            <Input
                                type="date"
                                value={generateForm.data.due_date}
                                onChange={(e) => generateForm.setData('due_date', e.target.value)}
                            />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">
                            <Banknote className="size-4" /> Buat Tagihan &amp; Kirim WhatsApp
                        </Button>
                    </form>
                </Card>

                <Card title="Catat Pembayaran Manual" subtitle="Masuk antrean verifikasi bendahara">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            paymentForm.post('/finance/payments', {
                                preserveScroll: true,
                                onSuccess: () => paymentForm.reset(),
                            });
                        }}
                    >
                        <Field label="Tagihan">
                            <Select
                                value={paymentForm.data.invoice_id}
                                onChange={(e) => paymentForm.setData('invoice_id', Number(e.target.value))}
                            >
                                {invoices.map((inv) => (
                                    <option key={inv.id} value={inv.id}>
                                        {inv.invoice_number} — {inv.title}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Nominal (Rp)">
                            <Input
                                type="number"
                                value={paymentForm.data.amount}
                                onChange={(e) => paymentForm.setData('amount', Number(e.target.value))}
                            />
                        </Field>
                        <Field label="Metode">
                            <Select
                                value={paymentForm.data.method}
                                onChange={(e) => paymentForm.setData('method', e.target.value)}
                            >
                                <option value="transfer">Transfer Manual</option>
                                <option value="qris">QRIS</option>
                                <option value="va">Virtual Account</option>
                                <option value="cash">Tunai</option>
                            </Select>
                        </Field>
                        <Field label="Referensi">
                            <Input
                                value={paymentForm.data.reference}
                                onChange={(e) => paymentForm.setData('reference', e.target.value)}
                            />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">
                            <ShieldCheck className="size-4" /> Kirim Pembayaran
                        </Button>
                    </form>
                </Card>
            </div>

            {/* Invoices data table */}
            <DataTable
                columns={invoiceColumns}
                rows={invoices}
                rowKey={(i) => i.id}
                exportName="tagihan-spp"
                searchPlaceholder="Cari nomor atau judul tagihan..."
                emptyIcon={<Receipt className="size-5" />}
                emptyTitle="Belum ada tagihan"
                emptyDescription="Buat tagihan SPP massal per rombel atau tambahkan pembayaran manual."
                savedViews={[
                    { id: 'unpaid', label: 'Belum Lunas', apply: (rows) => rows.filter((i) => i.status !== 'paid') },
                    { id: 'paid', label: 'Lunas', apply: (rows) => rows.filter((i) => i.status === 'paid') },
                ]}
            />
        </AppLayout>
    );
}
