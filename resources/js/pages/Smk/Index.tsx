import { Head, useForm } from '@inertiajs/react';
import { Briefcase } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import type { Major, PklPlacement, SchoolUnit, Student } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    placements: PklPlacement[];
    majors: Major[];
    students: Student[];
}

export default function SmkIndex({ unit, units, placements, majors, students }: Props) {
    const form = useForm({
        student_id: students[0]?.id ?? 0,
        major_id: '',
        company_name: '',
        company_address: '',
        supervisor_name: '',
        starts_on: '',
        ends_on: '',
    });

    const smkEnabled = unit.config_flags.pkl_enabled;

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="PKL & BKK — SIMS" />
            <Flash />

            <div className="mb-6 flex items-center gap-2">
                <Briefcase className="size-6 text-[#2e7d32]" />
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Modul Khusus SMK</h1>
                    <p className="text-sm text-slate-500">PKL / Prakerin (DUDI, penempatan, jurnal) dan BKK / Tracer Study.</p>
                </div>
            </div>

            {!smkEnabled ? (
                <Card>
                    <p className="text-sm text-slate-600">
                        Modul ini hanya aktif untuk jenjang SMK. Unit {unit.name} ({unit.jenjang}) tidak memiliki PKL/BKK.
                    </p>
                </Card>
            ) : (
                <div className="grid gap-6 lg:grid-cols-2">
                    <Card title="Penempatan PKL / Prakerin">
                        <form
                            className="grid gap-3 sm:grid-cols-2"
                            onSubmit={(e) => {
                                e.preventDefault();
                                form.post('/smk/placements', {
                                    preserveScroll: true,
                                    onSuccess: () => {
                                        form.setData('company_name', '');
                                        form.setData('company_address', '');
                                    },
                                });
                            }}
                        >
                            <Field label="Murid">
                                <Select value={form.data.student_id} onChange={(e) => form.setData('student_id', Number(e.target.value))}>
                                    {students.map((s) => (
                                        <option key={s.id} value={s.id}>{s.name}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Kompetensi Keahlian">
                                <Select value={form.data.major_id} onChange={(e) => form.setData('major_id', e.target.value)}>
                                    <option value="">—</option>
                                    {majors.map((m) => (
                                        <option key={m.id} value={m.id}>{m.name}</option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Nama DUDI">
                                <Input value={form.data.company_name} onChange={(e) => form.setData('company_name', e.target.value)} required />
                            </Field>
                            <Field label="Alamat DUDI">
                                <Input value={form.data.company_address} onChange={(e) => form.setData('company_address', e.target.value)} />
                            </Field>
                            <Field label="Pembimbing Lapangan">
                                <Input value={form.data.supervisor_name} onChange={(e) => form.setData('supervisor_name', e.target.value)} />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Mulai">
                                    <Input type="date" value={form.data.starts_on} onChange={(e) => form.setData('starts_on', e.target.value)} />
                                </Field>
                                <Field label="Selesai">
                                    <Input type="date" value={form.data.ends_on} onChange={(e) => form.setData('ends_on', e.target.value)} />
                                </Field>
                            </div>
                            <Button type="submit" className="sm:col-span-2">Tambah Penempatan</Button>
                        </form>
                    </Card>

                    <Card title="Daftar Penempatan">
                        <ul className="space-y-2 text-sm">
                            {placements.map((p) => (
                                <li key={p.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                                    <div>
                                        <p className="font-medium text-slate-700">{p.company_name}</p>
                                        <p className="text-xs text-slate-500">Murid #{p.student_id}</p>
                                    </div>
                                    <Badge tone={p.status === 'planned' ? 'gold' : 'emerald'}>{p.status}</Badge>
                                </li>
                            ))}
                            {placements.length === 0 && (
                                <li className="rounded-xl bg-slate-50 px-3 py-4 text-center text-slate-400">Belum ada penempatan PKL.</li>
                            )}
                        </ul>
                    </Card>
                </div>
            )}
        </AppLayout>
    );
}
