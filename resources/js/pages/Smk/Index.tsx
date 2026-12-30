import { Head, useForm } from '@inertiajs/react';
import { Briefcase, Building2, FileCheck2, GraduationCap, UserRoundCheck } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, EmptyState, Field, Flash, Input, Select } from '../../components/ui';
import type { Major, PklPlacement, SchoolUnit, Student } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    students?: Student[];
    placements: PklPlacement[];
    majors: Major[];
}

export default function SmkIndex({ unit, units, students, placements, majors }: Props) {
    const studentsList = students ?? [];
    const form = useForm({
        student_id: studentsList[0]?.id ?? 0,
        major_id: '',
        company_name: '',
        company_address: '',
        supervisor_name: '',
        starts_on: '',
        ends_on: '',
    });

    const smkEnabled = unit.config_flags.pkl_enabled;
    const bkkEnabled = unit.config_flags.bkk_enabled;

    const columns: Column<PklPlacement>[] = [
        {
            key: 'company',
            header: 'DUDI',
            sortable: true,
            value: (p) => p.company_name,
            render: (p) => <span className="font-medium text-strong">{p.company_name}</span>,
        },
        { key: 'student', header: 'Murid', value: (p) => p.student_id, render: (p) => `#${p.student_id}` },
        {
            key: 'supervisor',
            header: 'Pembimbing',
            value: (p) => p.supervisor_name ?? '',
            render: (p) => p.supervisor_name ?? '—',
            hideOnMobile: true,
        },
        {
            key: 'period',
            header: 'Periode',
            value: (p) => p.starts_on ?? '',
            render: (p) =>
                `${p.starts_on ? String(p.starts_on).slice(0, 10) : '—'} – ${p.ends_on ? String(p.ends_on).slice(0, 10) : '—'}`,
            hideOnMobile: true,
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            value: (p) => p.status,
            render: (p) => (
                <Badge tone={p.status === 'planned' ? 'gold' : 'emerald'} dot>
                    {p.status}
                </Badge>
            ),
        },
    ];

    return (
        <AppLayout unit={unit} units={units} students={studentsList}>
            <Head title="PKL & BKK — SIMS" />
            <Flash />

            <div className="mb-5 flex items-center gap-3">
                <span className="flex size-11 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
                    <Briefcase className="size-5" />
                </span>
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">Modul Khusus SMK</h1>
                    <p className="text-sm text-muted">
                        PKL / Prakerin (DUDI, penempatan, jurnal) dan BKK / Tracer Study.
                    </p>
                </div>
            </div>

            {!smkEnabled ? (
                <EmptyState
                    icon={<GraduationCap className="size-5" />}
                    title="Modul ini hanya aktif untuk jenjang SMK"
                    description={`Unit ${unit.name} (${unit.jenjang}) tidak memiliki PKL/BKK. Modul akan menyala otomatis bila jenjang SMK dipilih saat onboarding.`}
                />
            ) : (
                <div className="grid gap-5 lg:grid-cols-3">
                    <Card title="Penempatan PKL / Prakerin" subtitle="Tambah penempatan DUDI">
                        <form
                            className="grid gap-3"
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
                                <Select
                                    value={form.data.student_id}
                                    onChange={(e) => form.setData('student_id', Number(e.target.value))}
                                >
                                    {studentsList.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Kompetensi Keahlian">
                                <Select
                                    value={form.data.major_id}
                                    onChange={(e) => form.setData('major_id', e.target.value)}
                                >
                                    <option value="">—</option>
                                    {majors.map((m) => (
                                        <option key={m.id} value={m.id}>
                                            {m.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <Field label="Nama DUDI">
                                <Input
                                    value={form.data.company_name}
                                    onChange={(e) => form.setData('company_name', e.target.value)}
                                    required
                                />
                            </Field>
                            <Field label="Alamat DUDI">
                                <Input
                                    value={form.data.company_address}
                                    onChange={(e) => form.setData('company_address', e.target.value)}
                                />
                            </Field>
                            <Field label="Pembimbing Lapangan">
                                <Input
                                    value={form.data.supervisor_name}
                                    onChange={(e) => form.setData('supervisor_name', e.target.value)}
                                />
                            </Field>
                            <div className="grid grid-cols-2 gap-3">
                                <Field label="Mulai">
                                    <Input
                                        type="date"
                                        value={form.data.starts_on}
                                        onChange={(e) => form.setData('starts_on', e.target.value)}
                                    />
                                </Field>
                                <Field label="Selesai">
                                    <Input
                                        type="date"
                                        value={form.data.ends_on}
                                        onChange={(e) => form.setData('ends_on', e.target.value)}
                                    />
                                </Field>
                            </div>
                            <Button type="submit">
                                <Building2 className="size-4" /> Tambah Penempatan
                            </Button>
                        </form>
                    </Card>

                    <div className="lg:col-span-2 space-y-5">
                        <DataTable
                            columns={columns}
                            rows={placements}
                            rowKey={(p) => p.id}
                            exportName="pkl-prakerin"
                            searchPlaceholder="Cari DUDI atau pembimbing..."
                            emptyIcon={<Briefcase className="size-5" />}
                            emptyTitle="Belum ada penempatan PKL"
                            emptyDescription="Tambahkan penempatan DUDI untuk murid SMK melalui formulir di samping."
                        />

                        {bkkEnabled && (
                            <Card title="BKK / Tracer Study Alumni" subtitle="Data penelusuran alumni">
                                <div className="grid gap-3 sm:grid-cols-3">
                                    {[
                                        ['Bekerja', '—', FileCheck2, 'emerald'],
                                        ['Melanjutkan', '—', GraduationCap, 'navy'],
                                        ['Wirausaha', '—', UserRoundCheck, 'gold'],
                                    ].map(([label, value, Icon, tone]) => {
                                        const IconCmp = Icon as typeof FileCheck2;
                                        return (
                                            <div
                                                key={label as string}
                                                className="rounded-xl border border-subtle bg-[var(--surface-subtle)] p-4"
                                            >
                                                <span
                                                    className={`inline-flex size-8 items-center justify-center rounded-xl ${tone === 'emerald' ? 'bg-[var(--status-success-soft)] text-[var(--status-success)]' : tone === 'navy' ? 'bg-[var(--status-info-soft)] text-[var(--status-info)]' : 'bg-[var(--status-warning-soft)] text-[var(--status-warning)]'}`}
                                                >
                                                    <IconCmp className="size-4" />
                                                </span>
                                                <p className="mt-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                                                    {label as string}
                                                </p>
                                                <p className="text-xl font-extrabold tabular-nums text-strong">
                                                    {value as string}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </Card>
                        )}
                    </div>
                </div>
            )}
        </AppLayout>
    );
}
