import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import type { AcademicYear, Classroom, Major, SchoolUnit, Student, Subject, Teacher } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    years: AcademicYear[];
    majors: Major[];
    classrooms: Classroom[];
    subjects: Subject[];
    teachers: Teacher[];
    students: Student[];
}

export default function MasterDataIndex({ unit, units, years, majors, classrooms, subjects, teachers, students }: Props) {
    const yearForm = useForm({ name: '', starts_on: '', ends_on: '', semester: 'ganjil' });
    const majorForm = useForm({ code: '', name: '', program_type: unit.config_flags.jurusan_enabled ? 'kompetensi_keahlian' : 'peminatan' });
    const classroomForm = useForm({ academic_year_id: years[0]?.id ?? 0, major_id: '', name: '', phase: '', grade: '' });
    const subjectForm = useForm({ code: '', name: '', phase: '', hours_per_week: 2 });
    const teacherForm = useForm({ name: '', nip: '', position: 'guru', phone: '' });
    const studentForm = useForm({ classroom_id: '', name: '', nisn: '', nipd: '', gender: 'L', phone: '' });

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="Master Data — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Master Data & Rombel</h1>
                <p className="text-sm text-slate-500">Kelola tahun ajaran, rombel, mapel, guru, dan data induk murid.</p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Tahun Ajaran & Semester">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            yearForm.post('/master-data/years', { preserveScroll: true, onSuccess: () => yearForm.reset() });
                        }}
                    >
                        <Field label="Nama" error={yearForm.errors.name}>
                            <Input value={yearForm.data.name} onChange={(e) => yearForm.setData('name', e.target.value)} placeholder="2026/2027" required />
                        </Field>
                        <Field label="Semester">
                            <Select value={yearForm.data.semester} onChange={(e) => yearForm.setData('semester', e.target.value)}>
                                <option value="ganjil">Ganjil</option>
                                <option value="genap">Genap</option>
                            </Select>
                        </Field>
                        <Field label="Mulai">
                            <Input type="date" value={yearForm.data.starts_on} onChange={(e) => yearForm.setData('starts_on', e.target.value)} required />
                        </Field>
                        <Field label="Selesai">
                            <Input type="date" value={yearForm.data.ends_on} onChange={(e) => yearForm.setData('ends_on', e.target.value)} required />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Simpan Tahun Ajaran</Button>
                    </form>
                    <ul className="mt-4 space-y-2 text-sm">
                        {years.map((y) => (
                            <li key={y.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                                <span className="font-medium">{y.name} · {y.semester}</span>
                                {y.is_active && <Badge tone="emerald">Aktif</Badge>}
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Jurusan / Peminatan" subtitle={unit.config_flags.jurusan_enabled || unit.config_flags.peminatan_enabled ? 'Aktif untuk jenjang ini' : 'Nonaktif untuk SD/SMP'}>
                    <form
                        className="grid gap-3 sm:grid-cols-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            majorForm.post('/master-data/majors', { preserveScroll: true, onSuccess: () => majorForm.reset() });
                        }}
                    >
                        <Field label="Kode" error={majorForm.errors.code}>
                            <Input value={majorForm.data.code} onChange={(e) => majorForm.setData('code', e.target.value)} placeholder="TKJ" required />
                        </Field>
                        <Field label="Nama" error={majorForm.errors.name}>
                            <Input value={majorForm.data.name} onChange={(e) => majorForm.setData('name', e.target.value)} placeholder="Teknik Komputer & Jaringan" required />
                        </Field>
                        <Field label="Tipe">
                            <Select value={majorForm.data.program_type} onChange={(e) => majorForm.setData('program_type', e.target.value)}>
                                <option value="kompetensi_keahlian">Kompetensi Keahlian</option>
                                <option value="peminatan">Peminatan</option>
                                <option value="umum">Umum</option>
                            </Select>
                        </Field>
                        <Button type="submit" className="sm:col-span-3" disabled={!unit.config_flags.jurusan_enabled && !unit.config_flags.peminatan_enabled}>
                            Tambah Jurusan
                        </Button>
                    </form>
                    <ul className="mt-4 flex flex-wrap gap-2 text-sm">
                        {majors.map((m) => (
                            <li key={m.id} className="rounded-lg bg-slate-100 px-3 py-1.5">
                                <span className="font-semibold">{m.code}</span> · {m.name}
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Rombel">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            classroomForm.post('/master-data/classrooms', { preserveScroll: true, onSuccess: () => classroomForm.reset() });
                        }}
                    >
                        <Field label="Tahun Ajaran">
                            <Select value={classroomForm.data.academic_year_id} onChange={(e) => classroomForm.setData('academic_year_id', Number(e.target.value))}>
                                {years.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Jurusan (opsional)">
                            <Select value={classroomForm.data.major_id} onChange={(e) => classroomForm.setData('major_id', e.target.value)}>
                                <option value="">—</option>
                                {majors.map((m) => (
                                    <option key={m.id} value={m.id}>{m.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Nama Rombel" error={classroomForm.errors.name}>
                            <Input value={classroomForm.data.name} onChange={(e) => classroomForm.setData('name', e.target.value)} placeholder="X TKJ 1" required />
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Fase">
                                <Input value={classroomForm.data.phase} onChange={(e) => classroomForm.setData('phase', e.target.value)} placeholder="E" />
                            </Field>
                            <Field label="Tingkat">
                                <Input value={classroomForm.data.grade} onChange={(e) => classroomForm.setData('grade', e.target.value)} placeholder="10" />
                            </Field>
                        </div>
                        <Button type="submit" className="sm:col-span-2">Tambah Rombel</Button>
                    </form>
                    <ul className="mt-4 space-y-2 text-sm">
                        {classrooms.map((c) => (
                            <li key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                                <span className="font-medium">{c.name}</span>
                                <span className="text-slate-500">{c.major?.name ?? 'Tanpa jurusan'}</span>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Mata Pelajaran">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            subjectForm.post('/master-data/subjects', { preserveScroll: true, onSuccess: () => subjectForm.reset() });
                        }}
                    >
                        <Field label="Kode" error={subjectForm.errors.code}>
                            <Input value={subjectForm.data.code} onChange={(e) => subjectForm.setData('code', e.target.value)} placeholder="MTK" required />
                        </Field>
                        <Field label="Nama" error={subjectForm.errors.name}>
                            <Input value={subjectForm.data.name} onChange={(e) => subjectForm.setData('name', e.target.value)} placeholder="Matematika" required />
                        </Field>
                        <Field label="Fase">
                            <Input value={subjectForm.data.phase} onChange={(e) => subjectForm.setData('phase', e.target.value)} placeholder="D" />
                        </Field>
                        <Field label="Jam / Minggu">
                            <Input type="number" value={subjectForm.data.hours_per_week} onChange={(e) => subjectForm.setData('hours_per_week', Number(e.target.value))} min={1} />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Tambah Mapel</Button>
                    </form>
                    <ul className="mt-4 flex flex-wrap gap-2 text-sm">
                        {subjects.map((s) => (
                            <li key={s.id} className="rounded-lg bg-slate-100 px-3 py-1.5">
                                <span className="font-semibold">{s.code}</span> · {s.name}
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Data Guru / Operator">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            teacherForm.post('/master-data/teachers', { preserveScroll: true, onSuccess: () => teacherForm.reset() });
                        }}
                    >
                        <Field label="Nama" error={teacherForm.errors.name}>
                            <Input value={teacherForm.data.name} onChange={(e) => teacherForm.setData('name', e.target.value)} required />
                        </Field>
                        <Field label="NIP">
                            <Input value={teacherForm.data.nip} onChange={(e) => teacherForm.setData('nip', e.target.value)} />
                        </Field>
                        <Field label="Jabatan">
                            <Select value={teacherForm.data.position} onChange={(e) => teacherForm.setData('position', e.target.value)}>
                                <option value="guru">Guru</option>
                                <option value="wali_kelas">Wali Kelas</option>
                                <option value="guru_bk">Guru BK</option>
                                <option value="operator">Operator</option>
                            </Select>
                        </Field>
                        <Field label="Telepon">
                            <Input value={teacherForm.data.phone} onChange={(e) => teacherForm.setData('phone', e.target.value)} />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Tambah Guru</Button>
                    </form>
                    <ul className="mt-4 space-y-2 text-sm">
                        {teachers.map((t) => (
                            <li key={t.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2">
                                <span className="font-medium">{t.name}</span>
                                <Badge>{t.position}</Badge>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Data Induk Murid" subtitle="NISN, NIPD, dan rombel_id">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            studentForm.post('/master-data/students', { preserveScroll: true, onSuccess: () => studentForm.reset() });
                        }}
                    >
                        <Field label="Nama" error={studentForm.errors.name}>
                            <Input value={studentForm.data.name} onChange={(e) => studentForm.setData('name', e.target.value)} required />
                        </Field>
                        <Field label="Rombel">
                            <Select value={studentForm.data.classroom_id} onChange={(e) => studentForm.setData('classroom_id', e.target.value)}>
                                <option value="">—</option>
                                {classrooms.map((c) => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="NISN">
                            <Input value={studentForm.data.nisn} onChange={(e) => studentForm.setData('nisn', e.target.value)} maxLength={10} />
                        </Field>
                        <Field label="NIPD">
                            <Input value={studentForm.data.nipd} onChange={(e) => studentForm.setData('nipd', e.target.value)} />
                        </Field>
                        <Field label="L/P">
                            <Select value={studentForm.data.gender} onChange={(e) => studentForm.setData('gender', e.target.value)}>
                                <option value="L">Laki-laki</option>
                                <option value="P">Perempuan</option>
                            </Select>
                        </Field>
                        <Field label="No. WhatsApp">
                            <Input value={studentForm.data.phone} onChange={(e) => studentForm.setData('phone', e.target.value)} placeholder="0812..." />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Tambah Murid</Button>
                    </form>
                    <div className="mt-4 overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="text-left text-xs uppercase text-slate-500">
                                    <th className="py-2">Nama</th>
                                    <th className="py-2">NISN</th>
                                    <th className="py-2">Rombel</th>
                                </tr>
                            </thead>
                            <tbody>
                                {students.map((s) => (
                                    <tr key={s.id} className="border-t border-slate-100">
                                        <td className="py-2 font-medium">{s.name}</td>
                                        <td className="py-2">{s.nisn ?? '-'}</td>
                                        <td className="py-2">{s.classroom?.name ?? '-'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
        </AppLayout>
    );
}
