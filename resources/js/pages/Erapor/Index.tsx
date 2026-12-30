import { Head, useForm } from '@inertiajs/react';
import { Check, ClipboardCheck, FileText, Lock, Plus, Save, Send, Sparkles, Wand2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import { Badge, Button, Card, EmptyState, Field, Flash, Input, Select, Textarea } from '../../components/ui';
import { AutosaveIndicator, DensitySwitcher, GlassTabs } from '../../components/Glass';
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
    students?: Student[];
    years: AcademicYear[];
    classrooms: Classroom[];
    subjects: Subject[];
    objectives: LearningObjective[];
    scores: AssessmentScore[];
    reports: ReportCard[];
}
const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v ?? 0)) || 0;

const statusTone: Record<string, string> = {
    draft: 'slate',
    submitted: 'gold',
    verified: 'navy',
    locked: 'emerald',
    published: 'emerald',
};

type TransitionStep = { next: string; label: string; icon: typeof Send; tone: string };

const twoStepTransitions: Record<string, TransitionStep[]> = {
    draft: [{ next: 'submit', label: 'Submit ke Wali Kelas', icon: Send, tone: 'gold' }],
    submitted: [{ next: 'verify', label: 'Verifikasi', icon: ClipboardCheck, tone: 'navy' }],
    verified: [{ next: 'lock', label: 'Lock / Publikasikan', icon: Lock, tone: 'primary' }],
};

// SD / rombel guru tunggal: Guru Kelas -> Kepala Sekolah (Draft -> Verified -> Locked)
const directClassTeacherTransitions: Record<string, TransitionStep[]> = {
    draft: [{ next: 'verify', label: 'Verifikasi (Guru Kelas)', icon: ClipboardCheck, tone: 'navy' }],
    verified: [{ next: 'lock', label: 'Lock / Publikasikan', icon: Lock, tone: 'primary' }],
};

const transitionModeFor = (unit: SchoolUnit) => (unit.jenjang === 'SD' ? 'direct_class_teacher' : 'two_step');
const transitionsFor = (unit: SchoolUnit) =>
    transitionModeFor(unit) === 'direct_class_teacher' ? directClassTeacherTransitions : twoStepTransitions;

const dimensions = [
    'Keimanan & Ketakwaan',
    'Kewargaan',
    'Penalaran Kritis',
    'Kreativitas',
    'Kolaborasi',
    'Kemandirian',
    'Kesehatan',
    'Komunikasi',
];

export default function EraporIndex(props: Props) {
    const { unit, units, subjects, objectives, scores, reports } = props;
    const students = props.students ?? [];

    const [tab, setTab] = useState<'intra' | 'koku' | 'rapor'>('intra');
    const firstSubjectWithObjectives =
        subjects.find((s) => objectives.some((o) => o.subject_id === s.id))?.id ?? subjects[0]?.id ?? 0;
    const [subjectId, setSubjectId] = useState<number>(firstSubjectWithObjectives);
    const [autosave, setAutosave] = useState<'idle' | 'saving' | 'saved'>('idle');
    const [draftOpen, setDraftOpen] = useState(false);
    const [draftText, setDraftText] = useState('');
    const [draftTarget, setDraftTarget] = useState<{ studentId: number; subjectId: number } | null>(null);
    const [koku, setKoku] = useState({
        student_id: students[0]?.id ?? 0,
        theme: '',
        project_name: '',
        dimensions: [] as string[],
        strengths: '',
        improvement_areas: '',
        narrative: '',
    });
    const [autoNarrative, setAutoNarrative] = useState('');
    const [savingScore, setSavingScore] = useState<string | null>(null);
    const [density, setDensity] = useState<'compact' | 'comfortable'>('compact');
    const transitions = transitionsFor(unit);
    const transitionMode = transitionModeFor(unit);
    const saveTimer = useRef<number | null>(null);

    const subjectObjectives = useMemo(
        () => objectives.filter((o) => o.subject_id === subjectId),
        [objectives, subjectId],
    );
    const scoreIndex = useMemo(() => {
        const map = new Map<string, AssessmentScore>();
        for (const s of scores) map.set(`${s.student_id}:${s.learning_objective_id}`, s);
        return map;
    }, [scores]);

    // AI draft: compute highest & lowest TP from current scores.
    const buildDraft = (studentId: number, subjId: number) => {
        const objs = objectives.filter((o) => o.subject_id === subjId);
        const rows = objs
            .map((o) => ({ obj: o, score: scoreIndex.get(`${studentId}:${o.id}`) }))
            .filter((r) => r.score);
        if (rows.length === 0) {
            return 'Peserta didik menunjukkan capaian yang baik dalam seluruh tujuan pembelajaran.';
        }
        const sorted = [...rows].sort((a, b) => num(a.score!.final_score) - num(b.score!.final_score));
        const low = sorted[0];
        const high = sorted[sorted.length - 1];
        if (low.obj.id === high.obj.id) {
            return `Peserta didik sangat baik dalam ${high.obj.description}.`;
        }
        return `Peserta didik sangat baik dalam ${high.obj.description} (${Math.round(num(high.score!.final_score))}). Perlu penguatan pada ${low.obj.description} (${Math.round(num(low.score!.final_score))}).`;
    };

    const openDraft = (studentId: number) => {
        setDraftTarget({ studentId, subjectId });
        setDraftText(buildDraft(studentId, subjectId));
        setDraftOpen(true);
    };

    const saveScore = (studentId: number, objectiveId: number, formative: number, summative: number) => {
        const key = `${studentId}:${objectiveId}`;
        setSavingScore(key);
        setAutosave('saving');
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        if (saveTimer.current) window.clearTimeout(saveTimer.current);
        saveTimer.current = window.setTimeout(() => {
            void fetch('/erapor/scores', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
                body: JSON.stringify({
                    student_id: studentId,
                    subject_id: subjectId,
                    learning_objective_id: objectiveId,
                    formative,
                    summative,
                }),
            }).then(() => {
                setAutosave('saved');
                setSavingScore(null);
                setTimeout(() => setAutosave('idle'), 1800);
            });
        }, 500);
    };

    const transition = (report: ReportCard, action: string) => {
        const csrf = document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content ?? '';
        void fetch(`/erapor/reports/${report.id}/transition`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': csrf, Accept: 'application/json' },
            body: JSON.stringify({ action }),
        }).then(() => window.location.reload());
    };

    const generateNarrative = () => {
        if (!koku.project_name) {
            setAutoNarrative('');
            return;
        }
        let text = `Dalam projek ${koku.project_name}, peserta didik menunjukkan kekuatan dalam ${koku.strengths || 'kolaborasi dan penalaran kritis'}.`;
        if (koku.improvement_areas) text += ` Area penguatan yang perlu dikembangkan adalah ${koku.improvement_areas}.`;
        setAutoNarrative(text);
        setKoku((k) => ({ ...k, narrative: text }));
    };

    return (
        <AppLayout unit={unit} units={units} students={students}>
            <Head title="E-Rapor — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-strong">E-Rapor</h1>
                    <p className="text-sm text-muted">
                        Intrakurikuler per Tujuan Pembelajaran · Kokurikuler naratif · State machine rapor
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {autosave !== 'idle' && <AutosaveIndicator state={autosave === 'saving' ? 'saving' : 'saved'} />}
                    <GlassTabs
                        idPrefix="erapor-tabs"
                        value={tab}
                        onChange={(v) => setTab(v as typeof tab)}
                        tabs={[
                            { value: 'intra', label: 'Intrakurikuler' },
                            { value: 'koku', label: 'Kokurikuler' },
                            { value: 'rapor', label: 'Rekap & Cetak' },
                        ]}
                    />
                    {tab === 'intra' && (
                        <DensitySwitcher
                            groupId="erapor-density"
                            value={density}
                            onChange={(v) => setDensity(v as 'compact' | 'comfortable')}
                            options={[
                                { value: 'compact', label: 'Padat' },
                                { value: 'comfortable', label: 'Nyaman' },
                            ]}
                        />
                    )}
                </div>
            </div>

            {/* -------- Intrakurikuler workspace -------- */}
            {tab === 'intra' && (
                <div className="space-y-5">
                    <Card
                        title="Workspace Input Nilai Intrakurikuler"
                        subtitle="Sel seperti spreadsheet — perubahan tersimpan otomatis"
                        actions={
                            <div className="flex items-center gap-2">
                                <Select
                                    value={subjectId}
                                    onChange={(e) => setSubjectId(Number(e.target.value))}
                                    className="w-44 py-1.5 text-xs"
                                >
                                    {subjects.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </div>
                        }
                    >
                        {students.length === 0 || subjectObjectives.length === 0 ? (
                            <EmptyState
                                icon={<FileText className="size-5" />}
                                title="Belum ada data untuk dinilai"
                                description="Tambahkan murid dan Tujuan Pembelajaran pada mapel ini terlebih dahulu."
                            />
                        ) : (
                            <div className="sims-glass-table sims-scroll overflow-x-auto">
                                <table className="w-full min-w-[720px] border-collapse text-sm">
                                    <thead className="sticky top-0 bg-[var(--surface-card)]">
                                        <tr className="border-b border-subtle text-[11px] uppercase tracking-wider text-muted">
                                            <th className="sticky left-0 z-10 bg-[var(--surface-card)] px-3 py-2.5 text-left">
                                                Murid
                                            </th>
                                            {subjectObjectives.map((o) => (
                                                <th
                                                    key={o.id}
                                                    className="px-2 py-2.5 text-center"
                                                    title={o.description}
                                                >
                                                    <span className="block font-semibold text-strong">{o.code}</span>
                                                    <span className="block text-[10px] font-normal normal-case text-faint">
                                                        F &amp; S
                                                    </span>
                                                </th>
                                            ))}
                                            <th className="px-3 py-2.5 text-center">Nilai Akhir</th>
                                            <th className="px-3 py-2.5 text-left">Deskripsi (AI)</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {students.map((student) => {
                                            const studentScores = subjectObjectives.map((o) =>
                                                scoreIndex.get(`${student.id}:${o.id}`),
                                            );
                                            const scored = studentScores.filter(Boolean) as AssessmentScore[];
                                            const avg = scored.length
                                                ? Math.round(
                                                      scored.reduce((a, b) => a + num(b.final_score), 0) /
                                                          scored.length,
                                                  )
                                                : null;
                                            return (
                                                <tr
                                                    key={student.id}
                                                    className={`border-b border-subtle last:border-0 ${density === 'compact' ? 'sims-row-compact' : 'sims-row-comfortable'}`}
                                                >
                                                    <td className="sticky left-0 z-10 bg-[var(--surface-card)] px-3 py-2 font-medium text-strong">
                                                        <span className="block">{student.name}</span>
                                                        <span className="block text-[10px] font-normal text-faint">
                                                            {student.nisn ?? '-'}
                                                        </span>
                                                    </td>
                                                    {subjectObjectives.map((o) => {
                                                        const existing = scoreIndex.get(`${student.id}:${o.id}`);
                                                        const key = `${student.id}:${o.id}`;
                                                        return (
                                                            <td key={o.id} className="px-1 py-1.5 text-center">
                                                                <ScoreCell
                                                                    formative={existing?.formative ?? 0}
                                                                    summative={existing?.summative ?? 0}
                                                                    busy={savingScore === key}
                                                                    onChange={(f, s) =>
                                                                        saveScore(student.id, o.id, f, s)
                                                                    }
                                                                />
                                                            </td>
                                                        );
                                                    })}
                                                    <td className="px-3 py-2 text-center font-bold tabular-nums text-strong">
                                                        {avg ?? '—'}
                                                    </td>
                                                    <td className="px-3 py-2">
                                                        <button
                                                            onClick={() => openDraft(student.id)}
                                                            className="inline-flex items-center gap-1 rounded-lg border border-subtle bg-[var(--surface-subtle)] px-2 py-1 text-[11px] font-semibold text-muted hover:text-strong"
                                                        >
                                                            <Sparkles className="size-3 text-[var(--accent)]" /> Draf AI
                                                        </button>
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}

                        {/* AI draft review panel */}
                        {draftOpen && draftTarget && (
                            <div className="sims-animate-in mt-4 rounded-2xl border border-[var(--accent)]/25 bg-[var(--accent-soft)] p-4">
                                <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--accent)]">
                                    <Wand2 className="size-3.5" /> Draf Otomatis Deskripsi Intrakurikuler
                                </p>
                                <Textarea
                                    rows={3}
                                    value={draftText}
                                    onChange={(e) => setDraftText(e.target.value)}
                                    className="mt-2"
                                />
                                <div className="mt-2 flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        size="sm"
                                        onClick={() => {
                                            setDraftOpen(false);
                                            setAutosave('saved');
                                            setTimeout(() => setAutosave('idle'), 1500);
                                        }}
                                    >
                                        <Check className="size-3.5" /> Terima
                                    </Button>
                                    <Button
                                        type="button"
                                        size="sm"
                                        variant="secondary"
                                        onClick={() => setDraftOpen(false)}
                                    >
                                        Sunting
                                    </Button>
                                    <span className="text-[11px] text-muted">
                                        Dihasilkan dari TP tertinggi &amp; terendah — bisa diedit manual.
                                    </span>
                                </div>
                            </div>
                        )}
                    </Card>

                    <Card title="Tujuan Pembelajaran" subtitle="Tambahkan TP / Lingkup Materi per mapel & fase">
                        <ObjectiveForm subjects={subjects} defaultSubject={subjectId} />
                        <ul className="mt-4 space-y-1.5">
                            {subjectObjectives.map((o) => (
                                <li
                                    key={o.id}
                                    className="flex items-start gap-2 rounded-xl bg-[var(--surface-subtle)] px-3 py-2 text-sm"
                                >
                                    <Badge tone="navy">{o.code}</Badge>
                                    <span className="text-body">{o.description}</span>
                                </li>
                            ))}
                            {subjectObjectives.length === 0 && (
                                <li className="text-xs text-muted">Belum ada TP untuk mapel ini.</li>
                            )}
                        </ul>
                    </Card>
                </div>
            )}

            {/* -------- Kokurikuler -------- */}
            {tab === 'koku' && (
                <div className="grid gap-5 lg:grid-cols-2">
                    <Card title="Catatan Kokurikuler" subtitle="Naratif tanpa angka — berbasis Dimensi Profil Lulusan">
                        <div className="grid gap-3">
                            <Field label="Murid">
                                <Select
                                    value={koku.student_id}
                                    onChange={(e) => setKoku({ ...koku, student_id: Number(e.target.value) })}
                                >
                                    {students.map((s) => (
                                        <option key={s.id} value={s.id}>
                                            {s.name}
                                        </option>
                                    ))}
                                </Select>
                            </Field>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Tema / Projek">
                                    <Input
                                        value={koku.theme}
                                        onChange={(e) => setKoku({ ...koku, theme: e.target.value })}
                                        placeholder="Gaya Hidup Berkelanjutan"
                                    />
                                </Field>
                                <Field label="Nama Projek (P5 / Pembiasaan)">
                                    <Input
                                        value={koku.project_name}
                                        onChange={(e) => setKoku({ ...koku, project_name: e.target.value })}
                                        placeholder="Bank Sampah Sekolah"
                                    />
                                </Field>
                            </div>
                            <Field label="Dimensi Profil Lulusan">
                                <div className="flex flex-wrap gap-1.5">
                                    {dimensions.map((d) => {
                                        const active = koku.dimensions.includes(d);
                                        return (
                                            <button
                                                key={d}
                                                type="button"
                                                onClick={() =>
                                                    setKoku({
                                                        ...koku,
                                                        dimensions: active
                                                            ? koku.dimensions.filter((x) => x !== d)
                                                            : [...koku.dimensions, d],
                                                    })
                                                }
                                                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                                                    active
                                                        ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-contrast)]'
                                                        : 'border-subtle text-muted hover:text-strong'
                                                }`}
                                            >
                                                {d}
                                            </button>
                                        );
                                    })}
                                </div>
                            </Field>
                            <div className="grid gap-3 sm:grid-cols-2">
                                <Field label="Kekuatan">
                                    <Textarea
                                        rows={2}
                                        value={koku.strengths}
                                        onChange={(e) => setKoku({ ...koku, strengths: e.target.value })}
                                        placeholder="Kolaborasi, kepemimpinan..."
                                    />
                                </Field>
                                <Field label="Area Penguatan">
                                    <Textarea
                                        rows={2}
                                        value={koku.improvement_areas}
                                        onChange={(e) => setKoku({ ...koku, improvement_areas: e.target.value })}
                                        placeholder="Kemandirian, manajemen waktu..."
                                    />
                                </Field>
                            </div>
                            <div className="flex items-center gap-2">
                                <Button type="button" size="sm" variant="gold" onClick={generateNarrative}>
                                    <Sparkles className="size-3.5" /> Generasi Naratif AI
                                </Button>
                            </div>
                            <Field label="Naratif Rapor (tanpa angka)">
                                <Textarea
                                    rows={4}
                                    value={koku.narrative}
                                    onChange={(e) => setKoku({ ...koku, narrative: e.target.value })}
                                    placeholder="Deskripsi naratif capaian kokurikuler..."
                                />
                            </Field>
                            <Button type="button" className="w-fit">
                                <Save className="size-4" /> Simpan Catatan
                            </Button>
                        </div>
                    </Card>

                    <Card title="Pratinjau Naratif" subtitle="Tampilan seperti yang tercetak di rapor">
                        <div className="rounded-2xl border border-subtle bg-[var(--surface-subtle)] p-4 text-sm leading-relaxed text-body">
                            {koku.narrative || autoNarrative || (
                                <span className="text-muted">
                                    Isi kekuatan &amp; area penguatan, lalu klik “Generasi Naratif AI” untuk membuat
                                    draf naratif tanpa angka.
                                </span>
                            )}
                        </div>
                        {koku.dimensions.length > 0 && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                                {koku.dimensions.map((d) => (
                                    <Badge key={d} tone="emerald">
                                        {d}
                                    </Badge>
                                ))}
                            </div>
                        )}
                    </Card>
                </div>
            )}

            {/* -------- Status rapor (state machine) -------- */}
            {tab === 'rapor' && (
                <Card
                    title={
                        transitionMode === 'direct_class_teacher'
                            ? 'State Machine Rapor (Guru Kelas)'
                            : 'State Machine Rapor'
                    }
                    subtitle={
                        transitionMode === 'direct_class_teacher'
                            ? 'Draft → Verified (Guru Kelas) → Locked/Published — mode rombel guru tunggal SD'
                            : 'Draft → Submitted (Guru Mapel) → Verified (Wali Kelas) → Locked/Published'
                    }
                >
                    {reports.length === 0 ? (
                        <EmptyState
                            icon={<FileText className="size-5" />}
                            title="Belum ada rapor"
                            description="Rapor dibuat otomatis setelah murid dan nilai intrakurikuler tersedia."
                        />
                    ) : (
                        <div className="sims-scroll overflow-x-auto">
                            <table className="w-full min-w-[620px] text-sm">
                                <thead>
                                    <tr className="border-b border-subtle text-left text-[11px] uppercase tracking-wider text-muted">
                                        <th className="px-3 py-2.5">Murid</th>
                                        <th className="px-3 py-2.5">Semester</th>
                                        <th className="px-3 py-2.5">Status</th>
                                        <th className="px-3 py-2.5">Transisi</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {reports.map((report) => (
                                        <tr key={report.id} className="border-b border-subtle last:border-0">
                                            <td className="px-3 py-2.5 font-medium text-strong">
                                                #{report.student_id}
                                            </td>
                                            <td className="px-3 py-2.5 capitalize">{report.semester}</td>
                                            <td className="px-3 py-2.5">
                                                <Badge tone={statusTone[report.status] ?? 'slate'} dot>
                                                    {report.status}
                                                </Badge>
                                            </td>
                                            <td className="px-3 py-2.5">
                                                <div className="flex flex-wrap gap-1.5">
                                                    {(transitions[report.status] ?? []).map((t) => {
                                                        const Icon = t.icon;
                                                        return (
                                                            <Button
                                                                key={t.next}
                                                                type="button"
                                                                size="sm"
                                                                variant={
                                                                    t.tone === 'primary'
                                                                        ? 'primary'
                                                                        : t.tone === 'gold'
                                                                          ? 'gold'
                                                                          : 'secondary'
                                                                }
                                                                onClick={() => transition(report, t.next)}
                                                            >
                                                                <Icon className="size-3.5" /> {t.label}
                                                            </Button>
                                                        );
                                                    })}
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Card>
            )}
        </AppLayout>
    );
}

function ScoreCell({
    formative,
    summative,
    busy,
    onChange,
}: {
    formative: number;
    summative: number;
    busy: boolean;
    onChange: (formative: number, summative: number) => void;
}) {
    const [f, setF] = useState(() => num(formative));
    const [s, setS] = useState(() => num(summative));

    useEffect(() => setF(num(formative)), [formative]);
    useEffect(() => setS(num(summative)), [summative]);

    return (
        <div
            className={`inline-flex items-center gap-0.5 rounded-lg border ${busy ? 'border-[var(--accent)]' : 'border-subtle'} bg-[var(--surface-subtle)] p-0.5`}
        >
            <input
                type="number"
                min={0}
                max={100}
                value={f}
                onChange={(e) => setF(Number(e.target.value))}
                onBlur={() => onChange(f, s)}
                aria-label="Formatif"
                className="w-11 rounded-md bg-transparent px-1 py-0.5 text-center text-xs tabular-nums outline-none focus:bg-[var(--surface-card)]"
            />
            <span className="text-[10px] text-faint">/</span>
            <input
                type="number"
                min={0}
                max={100}
                value={s}
                onChange={(e) => setS(Number(e.target.value))}
                onBlur={() => onChange(f, s)}
                aria-label="Sumatif"
                className="w-11 rounded-md bg-transparent px-1 py-0.5 text-center text-xs tabular-nums outline-none focus:bg-[var(--surface-card)]"
            />
        </div>
    );
}

function ObjectiveForm({ subjects, defaultSubject }: { subjects: Subject[]; defaultSubject: number }) {
    const form = useForm({ subject_id: defaultSubject, phase: '', code: '', description: '' });
    void subjects;

    useEffect(() => {
        form.setData('subject_id', defaultSubject);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [defaultSubject]);

    return (
        <form
            className="grid gap-3 sm:grid-cols-2"
            onSubmit={(e) => {
                e.preventDefault();
                form.post('/erapor/objectives', { preserveScroll: true, onSuccess: () => form.reset() });
            }}
        >
            <Field label="Kode TP" error={form.errors.code}>
                <Input
                    value={form.data.code}
                    onChange={(e) => form.setData('code', e.target.value)}
                    placeholder="TP-01"
                    required
                />
            </Field>
            <Field label="Fase">
                <Input
                    value={form.data.phase}
                    onChange={(e) => form.setData('phase', e.target.value)}
                    placeholder="E"
                />
            </Field>
            <Field label="Deskripsi Tujuan Pembelajaran">
                <Input
                    value={form.data.description}
                    onChange={(e) => form.setData('description', e.target.value)}
                    required
                />
            </Field>
            <div className="flex items-end">
                <Button type="submit" className="w-full">
                    <Plus className="size-4" /> Tambah TP
                </Button>
            </div>
        </form>
    );
}
