import { Head } from '@inertiajs/react';
import { CheckCircle2, Circle } from 'lucide-react';
import AppLayout from '../layouts/AppLayout';
import { Card, Flash, Stat } from '../components/ui';
import type { AcademicYear, SchoolUnit } from '../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    years: AcademicYear[];
    summary: {
        classrooms: number;
        students: number;
        teachers: number;
        registrations: number;
        invoices: number;
        unpaid_invoices: number;
        report_cards: number;
    };
    setup: { key: string; label: string; done: boolean }[];
    setupDone: number;
}

export default function Dashboard({ unit, units, summary, setup, setupDone }: Props) {
    return (
        <AppLayout unit={unit} units={units}>
            <Head title="Dashboard — SIMS" />
            <Flash />

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-slate-800">Dashboard</h1>
                <p className="text-sm text-slate-500">
                    Ringkasan operasional {unit.name} · Jenjang {unit.jenjang}
                </p>
            </div>

            <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <Stat label="Rombel" value={summary.classrooms} tone="slate" />
                <Stat label="Murid Aktif" value={summary.students} tone="emerald" />
                <Stat label="Guru" value={summary.teachers} tone="navy" />
                <Stat label="Pendaftar SPMB" value={summary.registrations} tone="gold" />
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card title="Checklist Setup Lanjutan" subtitle={`${setupDone}/${setup.length} selesai`} className="lg:col-span-2">
                    <ul className="space-y-2">
                        {setup.map((item) => (
                            <li
                                key={item.key}
                                className="flex items-center gap-3 rounded-xl border border-slate-200 px-4 py-3 text-sm"
                            >
                                {item.done ? (
                                    <CheckCircle2 className="size-5 text-[#2e7d32]" />
                                ) : (
                                    <Circle className="size-5 text-slate-300" />
                                )}
                                <span className={item.done ? 'text-slate-500 line-through' : 'font-medium text-slate-700'}>
                                    {item.label}
                                </span>
                            </li>
                        ))}
                    </ul>
                </Card>

                <Card title="Keuangan & Rapor">
                    <dl className="space-y-3 text-sm">
                        <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
                            <dt className="text-slate-500">Total Tagihan</dt>
                            <dd className="font-bold text-slate-800">{summary.invoices}</dd>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-amber-50 px-4 py-3">
                            <dt className="text-amber-700">Tagihan Belum Lunas</dt>
                            <dd className="font-bold text-amber-800">{summary.unpaid_invoices}</dd>
                        </div>
                        <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3">
                            <dt className="text-emerald-700">Rapor Dibuat</dt>
                            <dd className="font-bold text-emerald-800">{summary.report_cards}</dd>
                        </div>
                    </dl>
                </Card>
            </div>
        </AppLayout>
    );
}
