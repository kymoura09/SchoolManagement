import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select } from '../../components/ui';
import type { AcademicYear, SchoolUnit, SpmbQuota, SpmbRegistration } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    years: AcademicYear[];
    quotas: SpmbQuota[];
    registrations: SpmbRegistration[];
}

const jalurOptions = ['domisili', 'afirmasi', 'prestasi', 'mutasi'];

export default function SpmbIndex({ unit, units, years, quotas, registrations }: Props) {
    const quotaForm = useForm({ academic_year_id: years[0]?.id ?? 0, jalur: 'domisili', jenjang: unit.jenjang, quota: 32 });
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
        if (!confirm(`Ubah status berkas ${reg.full_name} menjadi ${document_status}?`)) return;
        // Inertia form via router is simpler here; use a tiny form post.
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/spmb/registrations/${reg.id}/verify`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ document_status }),
        }).then(() => window.location.reload());
    };

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="SPMB — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">SPMB — Penerimaan Murid Baru</h1>
                <p className="text-sm text-slate-500">
                    Jalur Domisili, Afirmasi, Prestasi, dan Mutasi. {unit.config_flags.spmb_no_calistung && 'Tes calistung kelas 1 diblokir otomatis.'}
                </p>
            </div>

            <div className="mb-6 grid gap-6 lg:grid-cols-2">
                <Card title="Kuota per Jalur">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            quotaForm.post('/spmb/quotas', { preserveScroll: true });
                        }}
                    >
                        <Field label="Tahun Ajaran">
                            <Select value={quotaForm.data.academic_year_id} onChange={(e) => quotaForm.setData('academic_year_id', Number(e.target.value))}>
                                {years.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Jalur">
                            <Select value={quotaForm.data.jalur} onChange={(e) => quotaForm.setData('jalur', e.target.value)}>
                                {jalurOptions.map((j) => (
                                    <option key={j} value={j}>{j}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Jenjang">
                            <Input value={quotaForm.data.jenjang} onChange={(e) => quotaForm.setData('jenjang', e.target.value)} />
                        </Field>
                        <Field label="Kuota">
                            <Input type="number" value={quotaForm.data.quota} onChange={(e) => quotaForm.setData('quota', Number(e.target.value))} min={0} />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Simpan Kuota</Button>
                    </form>
                    <ul className="mt-4 flex flex-wrap gap-2 text-sm">
                        {quotas.map((q) => (
                            <li key={q.id} className="rounded-lg bg-slate-100 px-3 py-1.5">
                                <span className="font-semibold capitalize">{q.jalur}</span> · {q.quota} kursi
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Pendaftaran Baru">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            regForm.post('/spmb/registrations', { preserveScroll: true, onSuccess: () => regForm.reset() });
                        }}
                    >
                        <Field label="Tahun Ajaran">
                            <Select value={regForm.data.academic_year_id} onChange={(e) => regForm.setData('academic_year_id', Number(e.target.value))}>
                                {years.map((y) => (
                                    <option key={y.id} value={y.id}>{y.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Nama Lengkap" error={regForm.errors.full_name}>
                            <Input value={regForm.data.full_name} onChange={(e) => regForm.setData('full_name', e.target.value)} required />
                        </Field>
                        <Field label="NISN">
                            <Input value={regForm.data.nisn} onChange={(e) => regForm.setData('nisn', e.target.value)} maxLength={10} />
                        </Field>
                        <Field label="Jalur">
                            <Select value={regForm.data.jalur} onChange={(e) => regForm.setData('jalur', e.target.value)}>
                                {jalurOptions.map((j) => (
                                    <option key={j} value={j}>{j}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Kelas Tujuan">
                            <Input value={regForm.data.target_grade} onChange={(e) => regForm.setData('target_grade', e.target.value)} />
                        </Field>
                        <Field label="No. WhatsApp">
                            <Input value={regForm.data.phone} onChange={(e) => regForm.setData('phone', e.target.value)} placeholder="0812..." />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Daftarkan</Button>
                    </form>
                </Card>
            </div>

            <Card title="Pendaftar" subtitle={`${registrations.length} pendaftar`}>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">No. Registrasi</th>
                                <th className="py-2">Nama</th>
                                <th className="py-2">Jalur</th>
                                <th className="py-2">Berkas</th>
                                <th className="py-2">Status</th>
                                <th className="py-2">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {registrations.map((reg) => (
                                <tr key={reg.id} className="border-t border-slate-100">
                                    <td className="py-2 font-mono text-xs">{reg.registration_number}</td>
                                    <td className="py-2 font-medium">{reg.full_name}</td>
                                    <td className="py-2 capitalize">{reg.jalur}</td>
                                    <td className="py-2">
                                        <Badge tone={reg.document_status === 'verified' ? 'emerald' : reg.document_status === 'rejected' ? 'red' : 'gold'}>
                                            {reg.document_status}
                                        </Badge>
                                    </td>
                                    <td className="py-2 capitalize">{reg.status}</td>
                                    <td className="py-2">
                                        <div className="flex flex-wrap gap-1.5">
                                            {reg.document_status !== 'verified' && (
                                                <button onClick={() => verify(reg, 'verified')} className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white">
                                                    Verifikasi
                                                </button>
                                            )}
                                            {reg.document_status === 'verified' && reg.status !== 'promoted' && (
                                                <button
                                                    onClick={() => {
                                                        const classroom = prompt('ID Rombel tujuan:');
                                                        if (classroom) {
                                                            const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
                                                            void fetch(`/spmb/registrations/${reg.id}/promote`, {
                                                                method: 'POST',
                                                                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                                                                body: JSON.stringify({ classroom_id: Number(classroom) }),
                                                            }).then(() => window.location.reload());
                                                        }
                                                    }}
                                                    className="rounded-lg bg-[#2e7d32] px-2.5 py-1 text-xs font-semibold text-white"
                                                >
                                                    Promote ke Murid
                                                </button>
                                            )}
                                        </div>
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
