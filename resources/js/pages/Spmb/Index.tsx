import { Head, router, useForm } from '@inertiajs/react';
import { BadgeCheck, FileCheck2, Users, UserPlus } from 'lucide-react';
import AppLayout from '../../layouts/AppLayout';
import DataTable, { type Column } from '../../components/DataTable';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import type { AcademicYear, SchoolUnit, SpmbQuota, SpmbRegistration, Student } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    students?: Student[];
    years: AcademicYear[];
    quotas: SpmbQuota[];
    registrations: SpmbRegistration[];
}

const jalurOptions = ['domisili', 'afirmasi', 'prestasi', 'mutasi'];

export default function SpmbIndex({ unit, units, students, years, quotas, registrations }: Props) {
    const quotaForm = useForm({
        academic_year_id: years[0]?.id ?? 0,
        jalur: 'domisili',
        jenjang: unit.jenjang,
        quota: 32,
    });
    const regForm = useForm({
        academic_year_id: years[0]?.id ?? 0,
        full_name: '',
        nisn: '',
        jalur: 'domisili',
        target_grade: '1',
        phone: '',
        address: '',
    });

    const verify = (reg: SpmbRegistration, document_status: string) => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/spmb/registrations/${reg.id}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ document_status }),
        }).then(() => window.location.reload());
    };

    const promote = (reg: SpmbRegistration) => {
        const classroom = prompt('ID Rombel tujuan:');
        if (!classroom) return;
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/spmb/registrations/${reg.id}/promote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ classroom_id: Number(classroom) }),
        }).then(() => window.location.reload());
    };

    const columns: Column<SpmbRegistration>[] = [
        {
            key: 'number',
            header: 'No. Registrasi',
            sortable: true,
            value: (r) => r.registration_number,
            render: (r) => <code className="text-xs text-body">{r.registration_number}</code>,
        },
        {
            key: 'name',
            header: 'Nama',
            sortable: true,
            value: (r) => r.full_name,
            render: (r) => (
                <span>
                    <span className="block font-medium text-strong">{r.full_name}</span>
                    <span className="block text-[11px] text-faint">{r.nisn ?? 'Tanpa NISN'}</span>
                </span>
            ),
        },
        {
            key: 'jalur',
            header: 'Jalur',
            sortable: true,
            value: (r) => r.jalur,
            render: (r) => <Badge tone="slate">{r.jalur}</Badge>,
            hideOnMobile: true,
        },
        {
            key: 'document',
            header: 'Berkas',
            sortable: true,
            value: (r) => r.document_status,
            render: (r) => (
                <Badge
                    tone={
                        r.document_status === 'verified' ? 'emerald' : r.document_status === 'rejected' ? 'red' : 'gold'
                    }
                    dot
                >
                    {r.document_status}
                </Badge>
            ),
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            value: (r) => r.status,
            render: (r) => <span className="text-xs capitalize text-body">{r.status}</span>,
        },
        {
            key: 'action',
            header: 'Aksi',
            render: (r) => (
                <div className="flex flex-wrap gap-1.5">
                    {r.document_status !== 'verified' && (
                        <Button type="button" size="sm" variant="secondary" onClick={() => verify(r, 'verified')}>
                            <FileCheck2 className="size-3.5" /> Verifikasi
                        </Button>
                    )}
                    {r.document_status === 'verified' && r.status !== 'promoted' && (
                        <Button type="button" size="sm" onClick={() => promote(r)}>
                            <BadgeCheck className="size-3.5" /> Promote
                        </Button>
                    )}
                </div>
            ),
        },
    ];

    return (
        <AppLayout unit={unit} units={units} students={students}>
            <Head title="SPMB — SIMS" />
            <Flash />

            <div className="mb-5">
                <h1 className="text-2xl font-extrabold tracking-tight text-strong">SPMB — Penerimaan Murid Baru</h1>
                <p className="text-sm text-muted">
                    Jalur Domisili, Afirmasi, Prestasi, dan Mutasi.
                    {unit.config_flags.spmb_no_calistung &&
                        ' Tes calistung kelas 1 diblokir otomatis untuk jenjang SD.'}
                </p>
            </div>

            <div className="mb-5 grid gap-5 lg:grid-cols-2">
                <Card title="Kuota per Jalur" subtitle="Atur daya tampung tiap jalur">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            quotaForm.post('/spmb/quotas', { preserveScroll: true });
                        }}
                    >
                        <Field label="Tahun Ajaran">
                            <Select
                                value={quotaForm.data.academic_year_id}
                                onChange={(e) => quotaForm.setData('academic_year_id', Number(e.target.value))}
                            >
                                {years.map((y) => (
                                    <option key={y.id} value={y.id}>
                                        {y.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Jalur">
                            <Select
                                value={quotaForm.data.jalur}
                                onChange={(e) => quotaForm.setData('jalur', e.target.value)}
                            >
                                {jalurOptions.map((j) => (
                                    <option key={j} value={j}>
                                        {j}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Jenjang">
                            <Input
                                value={quotaForm.data.jenjang}
                                onChange={(e) => quotaForm.setData('jenjang', e.target.value)}
                            />
                        </Field>
                        <Field label="Kuota">
                            <Input
                                type="number"
                                value={quotaForm.data.quota}
                                onChange={(e) => quotaForm.setData('quota', Number(e.target.value))}
                                min={0}
                            />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">
                            Simpan Kuota
                        </Button>
                    </form>
                    <div className="mt-4 flex flex-wrap gap-2">
                        {quotas.map((q) => (
                            <div
                                key={q.id}
                                className="rounded-xl border border-subtle bg-[var(--surface-subtle)] px-3 py-2 text-sm"
                            >
                                <span className="font-semibold capitalize text-strong">{q.jalur}</span>
                                <span className="text-muted"> · {q.quota} kursi</span>
                            </div>
                        ))}
                    </div>
                </Card>

                <Card title="Pendaftaran Baru" subtitle="Input pendaftar jalur SPMB">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            regForm.post('/spmb/registrations', {
                                preserveScroll: true,
                                onSuccess: () => regForm.reset(),
                            });
                        }}
                    >
                        <Field label="Tahun Ajaran">
                            <Select
                                value={regForm.data.academic_year_id}
                                onChange={(e) => regForm.setData('academic_year_id', Number(e.target.value))}
                            >
                                {years.map((y) => (
                                    <option key={y.id} value={y.id}>
                                        {y.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Nama Lengkap" error={regForm.errors.full_name}>
                            <Input
                                value={regForm.data.full_name}
                                onChange={(e) => regForm.setData('full_name', e.target.value)}
                                required
                            />
                        </Field>
                        <Field label="NISN">
                            <Input
                                value={regForm.data.nisn}
                                onChange={(e) => regForm.setData('nisn', e.target.value)}
                                maxLength={10}
                            />
                        </Field>
                        <Field label="Jalur">
                            <Select
                                value={regForm.data.jalur}
                                onChange={(e) => regForm.setData('jalur', e.target.value)}
                            >
                                {jalurOptions.map((j) => (
                                    <option key={j} value={j}>
                                        {j}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Kelas Tujuan">
                            <Input
                                value={regForm.data.target_grade}
                                onChange={(e) => regForm.setData('target_grade', e.target.value)}
                            />
                        </Field>
                        <Field label="No. WhatsApp">
                            <Input
                                value={regForm.data.phone}
                                onChange={(e) => regForm.setData('phone', e.target.value)}
                                placeholder="0812..."
                            />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">
                            <UserPlus className="size-4" /> Daftarkan
                        </Button>
                    </form>
                </Card>
            </div>

            <DataTable
                columns={columns}
                rows={registrations}
                rowKey={(r) => r.id}
                exportName="pendaftar-spmb"
                searchPlaceholder="Cari nama, NISN, atau nomor registrasi..."
                emptyIcon={<Users className="size-5" />}
                emptyTitle="Belum ada pendaftar"
                emptyDescription="Pendaftar SPMB akan tampil di sini. Tambahkan pendaftar baru atau buka jalur pendaftaran."
                emptyPrimary={{
                    label: 'Tambah Pendaftar',
                    onClick: () => document.querySelector<HTMLInputElement>('input')?.focus(),
                }}
                emptySecondary={{ label: 'Atur Kuota', onClick: () => router.visit('/spmb') }}
                savedViews={[
                    {
                        id: 'pending',
                        label: 'Menunggu Verifikasi',
                        apply: (rows) => rows.filter((r) => r.document_status === 'pending'),
                    },
                    {
                        id: 'verified',
                        label: 'Terverifikasi',
                        apply: (rows) => rows.filter((r) => r.document_status === 'verified'),
                    },
                ]}
            />
        </AppLayout>
    );
}
