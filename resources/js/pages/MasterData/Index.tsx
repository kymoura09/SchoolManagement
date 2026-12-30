import { Head, useForm, router } from '@inertiajs/react';
import { CalendarDays, GraduationCap, Layers, School, Users, BookMarked, UserPlus } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, Field, Flash, Input, JenjangBadge, Select } from '../../components/ui';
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

type TabKey = 'students' | 'classrooms' | 'subjects' | 'teachers' | 'years' | 'majors';

export default function MasterDataIndex({
    unit,
    units,
    years,
    majors,
    classrooms,
    subjects,
    teachers,
    students,
}: Props) {
    const [tab, setTab] = useState<TabKey>('students');

    const yearForm = useForm({ name: '', starts_on: '', ends_on: '', semester: 'ganjil' });
    const majorForm = useForm({
        code: '',
        name: '',
        program_type: unit.config_flags.jurusan_enabled ? 'kompetensi_keahlian' : 'peminatan',
    });
    const classroomForm = useForm({
        academic_year_id: years[0]?.id ?? 0,
        major_id: '',
        name: '',
        phase: '',
        grade: '',
    });
    const subjectForm = useForm({ code: '', name: '', phase: '', hours_per_week: 2 });
    const teacherForm = useForm({ name: '', nip: '', position: 'guru', phone: '' });
    const studentForm = useForm({ classroom_id: '', name: '', nisn: '', nipd: '', gender: 'L', phone: '' });

    const tabs: { key: TabKey; label: string; count: number; icon: typeof Users }[] = [
        { key: 'students', label: 'Data Murid', count: students.length, icon: Users },
        { key: 'classrooms', label: 'Rombel', count: classrooms.length, icon: Layers },
        { key: 'subjects', label: 'Mata Pelajaran', count: subjects.length, icon: BookMarked },
        { key: 'teachers', label: 'Guru', count: teachers.length, icon: GraduationCap },
        { key: 'years', label: 'Tahun Ajaran', count: years.length, icon: CalendarDays },
        { key: 'majors', label: 'Jurusan / Peminatan', count: majors.length, icon: School },
    ];

    const studentColumns: Column<Student>[] = [
        {
            key: 'name',
            header: 'Nama',
            sortable: true,
            value: (s) => s.name,
            render: (s) => <span className="font-medium text-strong">{s.name}</span>,
        },
        {
            key: 'nisn',
            header: 'NISN',
            sortable: true,
            value: (s) => s.nisn ?? '',
            render: (s) => <code className="text-xs">{s.nisn ?? '—'}</code>,
        },
        {
            key: 'nipd',
            header: 'NIPD',
            value: (s) => s.nipd ?? '',
            render: (s) => <code className="text-xs text-muted">{s.nipd ?? '—'}</code>,
            hideOnMobile: true,
        },
        {
            key: 'classroom',
            header: 'Rombel',
            sortable: true,
            value: (s) => s.classroom?.name ?? '',
            render: (s) => s.classroom?.name ?? <span className="text-faint">Belum ada rombel</span>,
        },
        {
            key: 'gender',
            header: 'L/P',
            value: (s) => s.gender,
            render: (s) => <Badge tone={s.gender === 'P' ? 'emerald' : 'navy'}>{s.gender}</Badge>,
            hideOnMobile: true,
        },
        {
            key: 'status',
            header: 'Status',
            value: (s) => s.status,
            render: (s) => (
                <Badge tone="emerald" dot>
                    {s.status}
                </Badge>
            ),
        },
    ];

    const classroomColumns: Column<Classroom>[] = [
        {
            key: 'name',
            header: 'Nama Rombel',
            sortable: true,
            value: (c) => c.name,
            render: (c) => <span className="font-medium text-strong">{c.name}</span>,
        },
        {
            key: 'major',
            header: 'Jurusan',
            value: (c) => c.major?.name ?? '',
            render: (c) => c.major?.name ?? <span className="text-faint">Tanpa jurusan</span>,
        },
        {
            key: 'phase',
            header: 'Fase',
            value: (c) => c.phase,
            render: (c) => <Badge tone="slate">{c.phase || '—'}</Badge>,
        },
        { key: 'grade', header: 'Tingkat', value: (c) => c.grade, render: (c) => c.grade || '—', hideOnMobile: true },
    ];

    const subjectColumns: Column<Subject>[] = [
        {
            key: 'code',
            header: 'Kode',
            sortable: true,
            value: (s) => s.code,
            render: (s) => <Badge tone="navy">{s.code}</Badge>,
        },
        {
            key: 'name',
            header: 'Nama Mapel',
            sortable: true,
            value: (s) => s.name,
            render: (s) => <span className="font-medium text-strong">{s.name}</span>,
        },
        { key: 'phase', header: 'Fase', value: (s) => s.phase, render: (s) => s.phase || '—' },
        {
            key: 'hours',
            header: 'Jam / Minggu',
            sortable: true,
            value: (s) => s.hours_per_week,
            render: (s) => <span className="tabular-nums">{s.hours_per_week}</span>,
            hideOnMobile: true,
        },
    ];

    const teacherColumns: Column<Teacher>[] = [
        {
            key: 'name',
            header: 'Nama',
            sortable: true,
            value: (t) => t.name,
            render: (t) => <span className="font-medium text-strong">{t.name}</span>,
        },
        {
            key: 'nip',
            header: 'NIP',
            value: (t) => t.nip ?? '',
            render: (t) => <code className="text-xs">{t.nip ?? '—'}</code>,
            hideOnMobile: true,
        },
        {
            key: 'position',
            header: 'Jabatan',
            value: (t) => t.position,
            render: (t) => <Badge tone="slate">{t.position}</Badge>,
        },
        {
            key: 'phone',
            header: 'Telepon',
            value: (t) => t.phone ?? '',
            render: (t) => t.phone ?? '—',
            hideOnMobile: true,
        },
    ];

    return (
        <AppLayout unit={unit} units={units} students={students}>
            <Head title="Master Data — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">Master Data &amp; Rombel</h1>
                    <p className="text-sm text-muted">
                        Referensi akademik {unit.name} · <JenjangBadge jenjang={unit.jenjang} />
                    </p>
                </div>
            </div>

            {/* Tabs */}
            <div className="sims-scroll mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-subtle bg-[var(--surface-card)] p-1.5">
                {tabs.map((t) => {
                    const Icon = t.icon;
                    const active = tab === t.key;
                    return (
                        <button
                            key={t.key}
                            onClick={() => setTab(t.key)}
                            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold transition ${
                                active
                                    ? 'bg-[var(--accent)] text-[var(--accent-contrast)]'
                                    : 'text-muted hover:bg-[var(--surface-subtle)] hover:text-strong'
                            }`}
                        >
                            <Icon className="size-3.5" /> {t.label}
                            <span
                                className={`rounded-md px-1.5 py-0.5 text-[10px] ${active ? 'bg-white/20' : 'bg-[var(--surface-muted)]'}`}
                            >
                                {t.count}
                            </span>
                        </button>
                    );
                })}
            </div>

            {/* Students */}
            {tab === 'students' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Tambah Murid" subtitle="Data induk: NISN, NIPD, rombel" className="lg:col-span-1">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                studentForm.post('/master-data/students', {
                                    preserveScroll: true,
                                    onSuccess: () => studentForm.reset(),
                                });
                            }}
                        >
                            <Field label="Nama" error={studentForm.errors.name}>
                                <Input
                                    value={studentForm.data.name}
                                    onChange={(e) => studentForm.setData('name', e.target.value)}
                                    required
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="NISN">
                                    <Input
                                        value={studentForm.data.nisn}
                                        onChange={(e) => studentForm.setData('nisn', e.target.value)}
                                        maxLength={10}
                                    />
                                </Field>
                                <Field label="NIPD">
                                    <Input
                                        value={studentForm.data.nipd}
                                        onChange={(e) => studentForm.setData('nipd', e.target.value)}
                                    />
                                </Field>
                            </div>
                            <Field label="Rombel">
                                <Select
                                    value={studentForm.data.classroom_id}
                                    onChange={(e) => studentForm.setData('classroom_id', e.target.value)}
                                >
                                    <option value="">— Belum ada rombel —</option>
                                    {classrooms.map((c) => (
                                        <option key={c.id} value={c.id}>
                                            {c.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="L/P">
                                    <Select
                                        value={studentForm.data.gender}
                                        onChange={(e) => studentForm.setData('gender', e.target.value)}
                                    >
                                        <option value="L">Laki-laki</option>
                                        <option value="P">Perempuan</option>
                                    </Select>
                                </Field>
                                <Field label="WhatsApp">
                                    <Input
                                        value={studentForm.data.phone}
                                        onChange={(e) => studentForm.setData('phone', e.target.value)}
                                        placeholder="0812..."
                                    />
                                </Field>
                            </div>
                            <Button type="submit">
                                <UserPlus className="size-4" /> Tambah Murid
                            </Button>
                        </form>
                    </Card>

                    <div className="lg:col-span-2">
                        <DataTable
                            columns={studentColumns}
                            rows={students}
                            rowKey={(s) => s.id}
                            exportName="data-murid"
                            searchPlaceholder="Cari nama, NISN, atau rombel..."
                            emptyIcon={<Users className="size-5" />}
                            emptyTitle="Belum ada murid"
                            emptyDescription="Impor dari Excel atau tambahkan murid manual melalui formulir di samping."
                            emptyPrimary={{
                                label: 'Tambah Murid Manual',
                                onClick: () => document.querySelector<HTMLInputElement>('input')?.focus(),
                            }}
                            emptySecondary={{ label: 'Buka SPMB', onClick: () => router.visit('/spmb') }}
                            savedViews={[
                                {
                                    id: 'no-class',
                                    label: 'Belum ada rombel',
                                    apply: (rows) => rows.filter((s) => !s.classroom_id),
                                },
                                {
                                    id: 'female',
                                    label: 'Perempuan',
                                    apply: (rows) => rows.filter((s) => s.gender === 'P'),
                                },
                            ]}
                        />
                    </div>
                </div>
            )}

            {/* Classrooms */}
            {tab === 'classrooms' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Tambah Rombel">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                classroomForm.post('/master-data/classrooms', {
                                    preserveScroll: true,
                                    onSuccess: () => classroomForm.reset(),
                                });
                            }}
                        >
                            <Field label="Tahun Ajaran">
                                <Select
                                    value={classroomForm.data.academic_year_id}
                                    onChange={(e) => classroomForm.setData('academic_year_id', Number(e.target.value))}
                                >
                                    {years.map((y) => (
                                        <option key={y.id} value={y.id}>
                                            {y.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Jurusan (opsional)">
                                <Select
                                    value={classroomForm.data.major_id}
                                    onChange={(e) => classroomForm.setData('major_id', e.target.value)}
                                >
                                    <option value="">—</option>
                                    {majors.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Nama Rombel" error={classroomForm.errors.name}>
                                <Input
                                    value={classroomForm.data.name}
                                    onChange={(e) => classroomForm.setData('name', e.target.value)}
                                    placeholder="X TKJ 1"
                                    required
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Fase">
                                    <Input
                                        value={classroomForm.data.phase}
                                        onChange={(e) => classroomForm.setData('phase', e.target.value)}
                                        placeholder="E"
                                    />
                                </Field>
                                <Field label="Tingkat">
                                    <Input
                                        value={classroomForm.data.grade}
                                        onChange={(e) => classroomForm.setData('grade', e.target.value)}
                                        placeholder="10"
                                    />
                                </Field>
                            </div>
                            <Button type="submit">Tambah Rombel</Button>
                        </form>
                    </Card>
                    <div className="lg:col-span-2">
                        <DataTable
                            columns={classroomColumns}
                            rows={classrooms}
                            rowKey={(c) => c.id}
                            exportName="rombel"
                            searchPlaceholder="Cari rombel atau jurusan..."
                            emptyIcon={<Layers className="size-5" />}
                            emptyTitle="Belum ada rombel"
                            emptyDescription="Buat rombel manual atau impor dari Excel untuk mulai memetakan murid dan mapel."
                            emptyPrimary={{
                                label: 'Buat Rombel Manual',
                                onClick: () => document.querySelector<HTMLInputElement>('input')?.focus(),
                            }}
                            emptySecondary={{
                                label: 'Impor dari Excel',
                                onClick: () => window.alert('Fitur impor Excel akan tersedia pada modul berikutnya.'),
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Subjects */}
            {tab === 'subjects' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Tambah Mata Pelajaran">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                subjectForm.post('/master-data/subjects', {
                                    preserveScroll: true,
                                    onSuccess: () => subjectForm.reset(),
                                });
                            }}
                        >
                            <Field label="Kode" error={subjectForm.errors.code}>
                                <Input
                                    value={subjectForm.data.code}
                                    onChange={(e) => subjectForm.setData('code', e.target.value)}
                                    placeholder="MTK"
                                    required
                                />
                            </Field>
                            <Field label="Nama" error={subjectForm.errors.name}>
                                <Input
                                    value={subjectForm.data.name}
                                    onChange={(e) => subjectForm.setData('name', e.target.value)}
                                    placeholder="Matematika"
                                    required
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Fase">
                                    <Input
                                        value={subjectForm.data.phase}
                                        onChange={(e) => subjectForm.setData('phase', e.target.value)}
                                        placeholder="D"
                                    />
                                </Field>
                                <Field label="Jam / Minggu">
                                    <Input
                                        type="number"
                                        value={subjectForm.data.hours_per_week}
                                        onChange={(e) => subjectForm.setData('hours_per_week', Number(e.target.value))}
                                        min={1}
                                    />
                                </Field>
                            </div>
                            <Button type="submit">Tambah Mapel</Button>
                        </form>
                    </Card>
                    <div className="lg:col-span-2">
                        <DataTable
                            columns={subjectColumns}
                            rows={subjects}
                            rowKey={(s) => s.id}
                            exportName="mata-pelajaran"
                            searchPlaceholder="Cari kode atau nama mapel..."
                            emptyIcon={<BookMarked className="size-5" />}
                            emptyTitle="Belum ada mata pelajaran"
                            emptyDescription="Tambahkan mapel per fase agar Tujuan Pembelajaran dan E-Rapor dapat diisi."
                        />
                    </div>
                </div>
            )}

            {/* Teachers */}
            {tab === 'teachers' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Tambah Guru / Operator">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                teacherForm.post('/master-data/teachers', {
                                    preserveScroll: true,
                                    onSuccess: () => teacherForm.reset(),
                                });
                            }}
                        >
                            <Field label="Nama" error={teacherForm.errors.name}>
                                <Input
                                    value={teacherForm.data.name}
                                    onChange={(e) => teacherForm.setData('name', e.target.value)}
                                    required
                                />
                            </Field>
                            <Field label="NIP">
                                <Input
                                    value={teacherForm.data.nip}
                                    onChange={(e) => teacherForm.setData('nip', e.target.value)}
                                />
                            </Field>
                            <Field label="Jabatan">
                                <Select
                                    value={teacherForm.data.position}
                                    onChange={(e) => teacherForm.setData('position', e.target.value)}
                                >
                                    <option value="guru">Guru</option>
                                    <option value="wali_kelas">Wali Kelas</option>
                                    <option value="guru_bk">Guru BK</option>
                                    <option value="operator">Operator</option>
                                </Select>
                            </Field>
                            <Field label="Telepon">
                                <Input
                                    value={teacherForm.data.phone}
                                    onChange={(e) => teacherForm.setData('phone', e.target.value)}
                                />
                            </Field>
                            <Button type="submit">Tambah Guru</Button>
                        </form>
                    </Card>
                    <div className="lg:col-span-2">
                        <DataTable
                            columns={teacherColumns}
                            rows={teachers}
                            rowKey={(t) => t.id}
                            exportName="guru"
                            searchPlaceholder="Cari nama atau jabatan..."
                            emptyIcon={<GraduationCap className="size-5" />}
                            emptyTitle="Belum ada data guru"
                            emptyDescription="Tambahkan akun guru, wali kelas, guru BK, dan operator unit."
                        />
                    </div>
                </div>
            )}

            {/* Years */}
            {tab === 'years' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Tambah Tahun Ajaran">
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                yearForm.post('/master-data/years', {
                                    preserveScroll: true,
                                    onSuccess: () => yearForm.reset(),
                                });
                            }}
                        >
                            <Field label="Nama" error={yearForm.errors.name}>
                                <Input
                                    value={yearForm.data.name}
                                    onChange={(e) => yearForm.setData('name', e.target.value)}
                                    placeholder="2026/2027"
                                    required
                                />
                            </Field>
                            <Field label="Semester">
                                <Select
                                    value={yearForm.data.semester}
                                    onChange={(e) => yearForm.setData('semester', e.target.value)}
                                >
                                    <option value="ganjil">Ganjil</option>
                                    <option value="genap">Genap</option>
                                </Select>
                            </Field>
                            <Field label="Mulai">
                                <Input
                                    type="date"
                                    value={yearForm.data.starts_on}
                                    onChange={(e) => yearForm.setData('starts_on', e.target.value)}
                                    required
                                />
                            </Field>
                            <Field label="Selesai">
                                <Input
                                    type="date"
                                    value={yearForm.data.ends_on}
                                    onChange={(e) => yearForm.setData('ends_on', e.target.value)}
                                    required
                                />
                            </Field>
                            <Button type="submit">Simpan Tahun Ajaran</Button>
                        </form>
                    </Card>
                    <Card title="Daftar Tahun Ajaran" className="lg:col-span-2">
                        <ul className="space-y-2">
                            {years.map((y) => (
                                <li
                                    key={y.id}
                                    className="flex items-center justify-between rounded-xl border border-subtle bg-[var(--surface-subtle)] px-4 py-3 text-sm"
                                >
                                    <span className="font-medium text-strong">
                                        {y.name} · {y.semester}
                                    </span>
                                    {y.is_active && (
                                        <Badge tone="emerald" dot>
                                            Aktif
                                        </Badge>
                                    )}
                                </li>
                            ))}
                            {years.length === 0 && <li className="text-sm text-muted">Belum ada tahun ajaran.</li>}
                        </ul>
                    </Card>
                </div>
            )}

            {/* Majors */}
            {tab === 'majors' && (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card
                        title="Tambah Jurusan / Peminatan"
                        subtitle={
                            unit.config_flags.jurusan_enabled || unit.config_flags.peminatan_enabled
                                ? 'Aktif untuk jenjang ini'
                                : 'Nonaktif untuk SD/SMP'
                        }
                    >
                        <form
                            className="grid gap-3"
                            onSubmit={(e) => {
                                e.preventDefault();
                                majorForm.post('/master-data/majors', {
                                    preserveScroll: true,
                                    onSuccess: () => majorForm.reset(),
                                });
                            }}
                        >
                            <Field label="Kode" error={majorForm.errors.code}>
                                <Input
                                    value={majorForm.data.code}
                                    onChange={(e) => majorForm.setData('code', e.target.value)}
                                    placeholder="TKJ"
                                    required
                                />
                            </Field>
                            <Field label="Nama" error={majorForm.errors.name}>
                                <Input
                                    value={majorForm.data.name}
                                    onChange={(e) => majorForm.setData('name', e.target.value)}
                                    placeholder="Teknik Komputer & Jaringan"
                                    required
                                />
                            </Field>
                            <Field label="Tipe">
                                <Select
                                    value={majorForm.data.program_type}
                                    onChange={(e) => majorForm.setData('program_type', e.target.value)}
                                >
                                    <option value="kompetensi_keahlian">Kompetensi Keahlian</option>
                                    <option value="peminatan">Peminatan</option>
                                    <option value="umum">Umum</option>
                                </Select>
                            </Field>
                            <Button
                                type="submit"
                                disabled={!unit.config_flags.jurusan_enabled && !unit.config_flags.peminatan_enabled}
                            >
                                Tambah Jurusan
                            </Button>
                        </form>
                    </Card>
                    <Card title="Daftar Jurusan / Peminatan" className="lg:col-span-2">
                        <ul className="flex flex-wrap gap-2">
                            {majors.map((m) => (
                                <li
                                    key={m.id}
                                    className="rounded-xl border border-subtle bg-[var(--surface-subtle)] px-3 py-2 text-sm"
                                >
                                    <Badge tone="navy">{m.code}</Badge>{' '}
                                    <span className="font-medium text-strong">{m.name}</span>
                                </li>
                            ))}
                            {majors.length === 0 && (
                                <li className="text-sm text-muted">Belum ada jurusan/peminatan.</li>
                            )}
                        </ul>
                    </Card>
                </div>
            )}
        </AppLayout>
    );
}
