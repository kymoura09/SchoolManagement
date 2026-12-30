import { Head, useForm } from '@inertiajs/react';
import { BookOpen, CalendarCheck, QrCode, ScanLine } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, Field, Flash, Input, Select, Textarea } from '../../components/ui';
import type { Attendance, Classroom, SchoolUnit, Student, TeachingJournal } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    students?: Student[];
    classrooms: Classroom[];
    attendances: Attendance[];
    journals: TeachingJournal[];
}

export default function KesiswaanIndex({ unit, units, classrooms, students, attendances, journals }: Props) {
    const studentsList = students ?? [];
    const [tab, setTab] = useState<'presence' | 'journal'>('presence');
    const [qrOpen, setQrOpen] = useState(false);

    const attendanceForm = useForm({
        student_id: studentsList[0]?.id ?? 0,
        classroom_id: String(studentsList[0]?.classroom_id ?? ''),
        date: new Date().toISOString().slice(0, 10),
        status: 'hadir',
        method: 'manual',
    });
    const journalForm = useForm({
        classroom_id: String(classrooms[0]?.id ?? ''),
        subject_id: '',
        teacher_id: '',
        date: new Date().toISOString().slice(0, 10),
        topic: '',
    });

    const attendanceColumns: Column<Attendance>[] = [
        {
            key: 'student',
            header: 'Murid',
            value: (a) => a.student_id,
            render: (a) => <span className="font-medium text-strong">#{a.student_id}</span>,
        },
        {
            key: 'date',
            header: 'Tanggal',
            sortable: true,
            value: (a) => a.date,
            render: (a) => String(a.date).slice(0, 10),
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            value: (a) => a.status,
            render: (a) => (
                <Badge tone={a.status === 'hadir' ? 'emerald' : a.status === 'alpha' ? 'red' : 'gold'} dot>
                    {a.status}
                </Badge>
            ),
        },
        {
            key: 'method',
            header: 'Metode',
            value: (a) => a.method,
            render: (a) => <Badge tone="slate">{a.method}</Badge>,
            hideOnMobile: true,
        },
    ];

    return (
        <AppLayout unit={unit} units={units} students={studentsList}>
            <Head title="Kesiswaan & Presensi — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">Kesiswaan &amp; Presensi</h1>
                    <p className="text-sm text-muted">Presensi harian (manual / QR Code) dan jurnal KBM.</p>
                </div>
                <Button type="button" size="sm" variant="secondary" onClick={() => setQrOpen(true)}>
                    <QrCode className="size-4" /> Presensi QR Cepat
                </Button>
            </div>

            {/* Tabs */}
            <div className="mb-5 flex gap-1 rounded-2xl border border-subtle bg-[var(--surface-card)] p-1.5">
                {[
                    ['presence', 'Presensi Harian', CalendarCheck],
                    ['journal', 'Jurnal KBM', BookOpen],
                ].map(([key, label, Icon]) => {
                    const IconCmp = Icon as typeof CalendarCheck;
                    const active = tab === key;
                    return (
                        <button
                            key={key as string}
                            onClick={() => setTab(key as typeof tab)}
                            className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition sm:flex-none ${
                                active
                                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                                    : 'text-muted hover:text-strong'
                            }`}
                        >
                            <IconCmp className="size-3.5" /> {label as string}
                        </button>
                    );
                })}
            </div>

            {tab === 'presence' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Catat Presensi" subtitle="Pilih murid, tanggal, status">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                attendanceForm.post('/kesiswaan/attendances', { preserveScroll: true });
                            }}
                        >
                            <Field label="Murid">
                                <Select
                                    value={attendanceForm.data.student_id}
                                    onChange={(e) => attendanceForm.setData('student_id', Number(e.target.value))}
                                >
                                    {studentsList.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Tanggal">
                                    <Input
                                        type="date"
                                        value={attendanceForm.data.date}
                                        onChange={(e) => attendanceForm.setData('date', e.target.value)}
                                    />
                                </Field>
                                <Field label="Status">
                                    <Select
                                        value={attendanceForm.data.status}
                                        onChange={(e) => attendanceForm.setData('status', e.target.value)}
                                    >
                                        <option value="hadir">Hadir</option>
                                        <option value="sakit">Sakit</option>
                                        <option value="izin">Izin</option>
                                        <option value="alpha">Tanpa Keterangan</option>
                                    </Select>
                                </Field>
                            </div>
                            <Field label="Metode">
                                <Select
                                    value={attendanceForm.data.method}
                                    onChange={(e) => attendanceForm.setData('method', e.target.value)}
                                >
                                    <option value="manual">Manual</option>
                                    <option value="qr">QR Code</option>
                                </Select>
                            </Field>
                            <Button type="submit">
                                <CalendarCheck className="size-4" /> Simpan Presensi
                            </Button>
                        </form>
                    </Card>
                    <div className="lg:col-span-2">
                        <DataTable
                            columns={attendanceColumns}
                            rows={attendances}
                            rowKey={(a) => a.id}
                            exportName="presensi"
                            searchPlaceholder="Cari murid atau tanggal..."
                            emptyIcon={<CalendarCheck className="size-5" />}
                            emptyTitle="Belum ada presensi"
                            emptyDescription="Mulai catat presensi harian atau gunakan QR Code untuk mempercepat."
                        />
                    </div>
                </div>
            )}

            {tab === 'journal' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Jurnal KBM" subtitle="Catat topik / materi yang diajarkan">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                journalForm.post('/kesiswaan/journals', {
                                    preserveScroll: true,
                                    onSuccess: () => journalForm.setData('topic', ''),
                                });
                            }}
                        >
                            <Field label="Rombel">
                                <Select
                                    value={journalForm.data.classroom_id}
                                    onChange={(e) => journalForm.setData('classroom_id', String(e.target.value))}
                                >
                                    <option value="">—</option>
                                    {classrooms.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Tanggal">
                                <Input
                                    type="date"
                                    value={journalForm.data.date}
                                    onChange={(e) => journalForm.setData('date', e.target.value)}
                                />
                            </Field>
                            <Field label="Topik / Materi" error={journalForm.errors.topic}>
                                <Textarea
                                    rows={3}
                                    value={journalForm.data.topic}
                                    onChange={(e) => journalForm.setData('topic', e.target.value)}
                                    required
                                />
                            </Field>
                            <Button type="submit">Simpan Jurnal</Button>
                        </form>
                    </Card>
                    <Card title="Riwayat Jurnal" className="lg:col-span-2">
                        <ul className="space-y-2">
                            {journals.map((j) => (
                                <li
                                    key={j.id}
                                    className="rounded-xl border border-subtle bg-[var(--surface-subtle)] px-4 py-3"
                                >
                                    <p className="text-[11px] text-faint">{String(j.date).slice(0, 10)}</p>
                                    <p className="text-sm font-medium text-strong">{j.topic}</p>
                                </li>
                            ))}
                            {journals.length === 0 && <li className="text-sm text-muted">Belum ada jurnal KBM.</li>}
                        </ul>
                    </Card>
                </div>
            )}

            {/* Mobile-friendly QR attendance modal */}
            {qrOpen && (
                <div
                    className="fixed inset-0 z-[90] flex items-end justify-center bg-slate-950/50 p-4 sm:items-center"
                    onMouseDown={(e) => e.target === e.currentTarget && setQrOpen(false)}
                >
                    <div className="sims-card sims-animate-in w-full max-w-sm p-6 text-center">
                        <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                            <ScanLine className="size-7" />
                        </div>
                        <h3 className="text-base font-bold text-strong">Presensi QR Code</h3>
                        <p className="mt-1 text-xs text-muted">
                            Tampilkan QR ini kepada murid untuk scan kehadiran di {unit.name}.
                        </p>
                        <div className="mx-auto mt-4 flex size-48 items-center justify-center rounded-2xl border-2 border-dashed border-strong bg-[var(--surface-subtle)]">
                            <QrCode className="size-24 text-faint" />
                        </div>
                        <div className="mt-4 flex gap-2">
                            <Button
                                type="button"
                                className="flex-1"
                                onClick={() => {
                                    setQrOpen(false);
                                    attendanceForm.setData('method', 'qr');
                                }}
                            >
                                Gunakan Mode QR
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex-1"
                                onClick={() => setQrOpen(false)}
                            >
                                Tutup
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
