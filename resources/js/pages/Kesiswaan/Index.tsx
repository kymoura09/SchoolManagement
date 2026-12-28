import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select, Textarea } from '../../components/ui';
import type { Attendance, Classroom, SchoolUnit, Student, TeachingJournal } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    classrooms: Classroom[];
    students: Student[];
    attendances: Attendance[];
    journals: TeachingJournal[];
}

export default function KesiswaanIndex({ unit, units, classrooms, students, attendances, journals }: Props) {
    const attendanceForm = useForm({
        student_id: students[0]?.id ?? 0,
        classroom_id: String(students[0]?.classroom_id ?? ''),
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

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="Kesiswaan & Presensi — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Kesiswaan & Presensi</h1>
                <p className="text-sm text-slate-500">Presensi harian (manual / QR) dan jurnal KBM.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Presensi Harian">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            attendanceForm.post('/kesiswaan/attendances', { preserveScroll: true });
                        }}
                    >
                        <Field label="Murid">
                            <Select value={attendanceForm.data.student_id} onChange={(e) => attendanceForm.setData('student_id', Number(e.target.value))}>
                                {students.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Tanggal">
                            <Input type="date" value={attendanceForm.data.date} onChange={(e) => attendanceForm.setData('date', e.target.value)} />
                        </Field>
                        <Field label="Status">
                            <Select value={attendanceForm.data.status} onChange={(e) => attendanceForm.setData('status', e.target.value)}>
                                <option value="hadir">Hadir</option>
                                <option value="sakit">Sakit</option>
                                <option value="izin">Izin</option>
                                <option value="alpha">Tanpa Keterangan</option>
                            </Select>
                        </Field>
                        <Field label="Metode">
                            <Select value={attendanceForm.data.method} onChange={(e) => attendanceForm.setData('method', e.target.value)}>
                                <option value="manual">Manual</option>
                                <option value="qr">QR Code</option>
                            </Select>
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Simpan Presensi</Button>
                    </form>

                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs uppercase text-slate-500">
                                    <th className="py-2">Murid</th>
                                    <th className="py-2">Tanggal</th>
                                    <th className="py-2">Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                {attendances.map((a) => (
                                    <tr key={a.id} className="border-t border-slate-100">
                                        <td className="py-2">#{a.student_id}</td>
                                        <td className="py-2">{a.date.slice(0, 10)}</td>
                                        <td className="py-2">
                                            <Badge tone={a.status === 'hadir' ? 'emerald' : a.status === 'alpha' ? 'red' : 'gold'}>
                                                {a.status}
                                            </Badge>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>

                <Card title="Jurnal KBM">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            journalForm.post('/kesiswaan/journals', { preserveScroll: true, onSuccess: () => journalForm.setData('topic', '') });
                        }}
                    >
                        <Field label="Rombel">
                            <Select value={journalForm.data.classroom_id} onChange={(e) => journalForm.setData('classroom_id', String(e.target.value))}>
                                <option value="">—</option>
                                {classrooms.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Tanggal">
                            <Input type="date" value={journalForm.data.date} onChange={(e) => journalForm.setData('date', e.target.value)} />
                        </Field>
                        <Field label="Topik / Materi" error={journalForm.errors.topic}>
                            <Textarea rows={2} className="sm:col-span-2" value={journalForm.data.topic} onChange={(e) => journalForm.setData('topic', e.target.value)} required />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Simpan Jurnal</Button>
                    </form>

                    <ul className="mt-4 space-y-2 text-sm">
                        {journals.map((j) => (
                            <li key={j.id} className="rounded-xl bg-slate-50 px-3 py-2">
                                <p className="text-xs text-slate-500">{j.date.slice(0, 10)}</p>
                                <p className="font-medium text-slate-700">{j.topic}</p>
                            </li>
                        ))}
                    </ul>
                </Card>
            </div>
        </AppLayout>
    );
}
