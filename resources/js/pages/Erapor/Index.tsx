import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, Field, Flash, Input, Select, Textarea } from '../../components/ui';
import type {
    AcademicYear,
    AssessmentScore,
    Classroom,
    LearningObjective,
    ReportCard,
    SchoolUnit,
    Student,
    Subject,
} from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    years: AcademicYear[];
    classrooms: Classroom[];
    subjects: Subject[];
    students: Student[];
    objectives: LearningObjective[];
    scores: AssessmentScore[];
    reports: ReportCard[];
}

const statusTone: Record<string, string> = {
    draft: 'slate',
    submitted: 'gold',
    verified: 'navy',
    locked: 'emerald',
    published: 'emerald',
};

export default function EraporIndex({ unit, units, subjects, students, objectives, scores, reports }: Props) {
    const objectiveForm = useForm({ subject_id: subjects[0]?.id ?? 0, phase: '', code: '', description: '' });
    const scoreForm = useForm({
        student_id: students[0]?.id ?? 0,
        subject_id: subjects[0]?.id ?? 0,
        learning_objective_id: objectives[0]?.id ?? 0,
        formative: 80,
        summative: 85,
    });

    const transition = (report: ReportCard, action: string) => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/erapor/reports/${report.id}/transition`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ action }),
        }).then(() => window.location.reload());
    };

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="E-Rapor — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">E-Rapor</h1>
                <p className="text-sm text-slate-500">
                    Intrakurikuler per Tujuan Pembelajaran, kokurikuler naratif, dan state machine rapor.
                </p>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card title="Tujuan Pembelajaran" subtitle="TP / Lingkup Materi per mapel & fase">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            objectiveForm.post('/erapor/objectives', { preserveScroll: true, onSuccess: () => objectiveForm.reset() });
                        }}
                    >
                        <Field label="Mapel">
                            <Select value={objectiveForm.data.subject_id} onChange={(e) => objectiveForm.setData('subject_id', Number(e.target.value))}>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Fase">
                            <Input value={objectiveForm.data.phase} onChange={(e) => objectiveForm.setData('phase', e.target.value)} placeholder="D" />
                        </Field>
                        <Field label="Kode TP" error={objectiveForm.errors.code}>
                            <Input value={objectiveForm.data.code} onChange={(e) => objectiveForm.setData('code', e.target.value)} placeholder="TP-01" required />
                        </Field>
                        <Field label="Deskripsi">
                            <Textarea rows={2} value={objectiveForm.data.description} onChange={(e) => objectiveForm.setData('description', e.target.value)} required />
                        </Field>
                        <Button type="submit" className="sm:col-span-2">Tambah TP</Button>
                    </form>
                </Card>

                <Card title="Input Nilai Intrakurikuler" subtitle="Formatif & Sumatif per TP">
                    <form
                        className="grid gap-3 sm:grid-cols-2"
                        onSubmit={(e) => {
                            e.preventDefault();
                            scoreForm.post('/erapor/scores', { preserveScroll: true });
                        }}
                    >
                        <Field label="Murid">
                            <Select value={scoreForm.data.student_id} onChange={(e) => scoreForm.setData('student_id', Number(e.target.value))}>
                                {students.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Mapel">
                            <Select value={scoreForm.data.subject_id} onChange={(e) => scoreForm.setData('subject_id', Number(e.target.value))}>
                                {subjects.map((s) => (
                                    <option key={s.id} value={s.id}>{s.name}</option>
                                ))}
                            </Select>
                        </Field>
                        <Field label="Tujuan Pembelajaran">
                            <Select value={scoreForm.data.learning_objective_id} onChange={(e) => scoreForm.setData('learning_objective_id', Number(e.target.value))}>
                                {objectives.map((o) => (
                                    <option key={o.id} value={o.id}>{o.code} — {o.description.slice(0, 40)}</option>
                                ))}
                            </Select>
                        </Field>
                        <div className="grid grid-cols-2 gap-3">
                            <Field label="Formatif">
                                <Input type="number" value={scoreForm.data.formative} onChange={(e) => scoreForm.setData('formative', Number(e.target.value))} min={0} max={100} />
                            </Field>
                            <Field label="Sumatif">
                                <Input type="number" value={scoreForm.data.summative} onChange={(e) => scoreForm.setData('summative', Number(e.target.value))} min={0} max={100} />
                            </Field>
                        </div>
                        <Button type="submit" className="sm:col-span-2">Simpan Nilai</Button>
                    </form>
                </Card>
            </div>

            <Card title="State Machine Rapor" subtitle="Draft → Submitted (Guru Mapel) → Verified (Wali Kelas) → Locked/Published" className="mt-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">Murid</th>
                                <th className="py-2">Semester</th>
                                <th className="py-2">Status</th>
                                <th className="py-2">Transisi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {reports.map((report) => (
                                <tr key={report.id} className="border-t border-slate-100">
                                    <td className="py-2 font-medium">#{report.student_id}</td>
                                    <td className="py-2 capitalize">{report.semester}</td>
                                    <td className="py-2">
                                        <Badge tone={statusTone[report.status] ?? 'slate'}>{report.status}</Badge>
                                    </td>
                                    <td className="py-2">
                                        <div className="flex flex-wrap gap-1.5">
                                            {report.status === 'draft' && (
                                                <button onClick={() => transition(report, 'submit')} className="rounded-lg bg-[#f2b705] px-2.5 py-1 text-xs font-semibold text-slate-900">
                                                    Submit
                                                </button>
                                            )}
                                            {report.status === 'submitted' && (
                                                <button onClick={() => transition(report, 'verify')} className="rounded-lg bg-[#0f2744] px-2.5 py-1 text-xs font-semibold text-white">
                                                    Verify
                                                </button>
                                            )}
                                            {(report.status === 'verified' || report.status === 'submitted') && (
                                                <button onClick={() => transition(report, 'lock')} className="rounded-lg bg-[#2e7d32] px-2.5 py-1 text-xs font-semibold text-white">
                                                    Lock / Publish
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {reports.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="py-6 text-center text-slate-400">
                                        Belum ada rapor. Buat rombel & murid lalu nilai intrakurikuler akan mengisi rapor.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            <Card title="Rekap Nilai Tersimpan" className="mt-6">
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead>
                            <tr className="text-left text-xs uppercase text-slate-500">
                                <th className="py-2">Murid</th>
                                <th className="py-2">Mapel</th>
                                <th className="py-2">Formatif</th>
                                <th className="py-2">Sumatif</th>
                                <th className="py-2">Nilai Akhir</th>
                            </tr>
                        </thead>
                        <tbody>
                            {scores.map((score) => (
                                <tr key={score.id} className="border-t border-slate-100">
                                    <td className="py-2">#{score.student_id}</td>
                                    <td className="py-2">#{score.subject_id}</td>
                                    <td className="py-2">{score.formative}</td>
                                    <td className="py-2">{score.summative}</td>
                                    <td className="py-2 font-semibold text-[#2e7d32]">{score.final_score}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </Card>
        </AppLayout>
    );
}
