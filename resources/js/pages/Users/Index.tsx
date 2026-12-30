import { Head, router } from '@inertiajs/react';
import { ShieldCheck, Users as UsersIcon } from 'lucide-react';
import { useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import { GlassDrawer } from '../../components/Glass';
import StaffManagementTable, { roleMeta, roleOptionsFor } from '../../components/StaffManagementTable';
import RegisterStaffModal from '../../components/RegisterStaffModal';
import ResetPasswordModal from '../../components/ResetPasswordModal';
import { Button, Field, Flash, Input, JenjangBadge, Select } from '../../components/ui';
import type { AuthUser, Classroom, Major, RoleAssignment, SchoolUnit, StaffAccount, Subject } from '../../types/sims';

interface Props {
    unit: SchoolUnit;
    units?: SchoolUnit[];
    users: StaffAccount[];
    assignments: RoleAssignment[];
    classrooms: Classroom[];
    subjects: Subject[];
    majors: Major[];
    years: { id: number; name: string }[];
    roles: string[];
    auth?: AuthUser;
}

export default function UsersIndex({ unit, units, users, assignments, classrooms, subjects, majors, roles }: Props) {
    const [createOpen, setCreateOpen] = useState(false);
    const [resetFor, setResetFor] = useState<StaffAccount | null>(null);
    const [assignFor, setAssignFor] = useState<StaffAccount | null>(null);
    const [assignForm, setAssignForm] = useState({
        role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
        rombel_id: '',
        mapel_id: '',
        major_id: '',
        sk_number: '',
    });
    const [busy, setBusy] = useState(false);

    const visibleRoles = roleOptionsFor(roles, unit.jenjang);

    const revoke = (assignmentId: number) => {
        router.post(`/users/roles/${assignmentId}/revoke`, {}, { preserveScroll: true });
    };

    const submitAssign = (e: React.FormEvent) => {
        e.preventDefault();
        if (!assignFor) return;
        setBusy(true);
        router.post(
            '/users/roles/assign',
            {
                user_id: assignFor.id,
                role: assignForm.role,
                rombel_id: Number(assignForm.rombel_id) || 0,
                mapel_id: Number(assignForm.mapel_id) || 0,
                major_id: Number(assignForm.major_id) || 0,
                sk_number: assignForm.sk_number,
            },
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onSuccess: () => {
                    setAssignFor(null);
                    setAssignForm({
                        role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
                        rombel_id: '',
                        mapel_id: '',
                        major_id: '',
                        sk_number: '',
                    });
                },
            },
        );
    };

    return (
        <AppLayout unit={unit} units={units}>
            <Head title="Akun Guru & Staf — SIMS" />
            <Flash />

            <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="flex items-center gap-2 text-2xl font-extrabold tracking-tight text-strong">
                        <UsersIcon className="size-6 text-[var(--accent)]" /> Akun Guru &amp; Staf
                    </h1>
                    <p className="text-sm text-muted">
                        {unit.name} · <JenjangBadge jenjang={unit.jenjang} /> · penugasan multi-jabatan &amp; reset
                        password oleh Operator
                    </p>
                </div>
            </div>

            <div className="mb-4 rounded-2xl border border-[var(--status-info)]/25 bg-[var(--status-info-soft)] p-3 text-xs text-body">
                <ShieldCheck className="mr-1 inline size-3.5 text-[var(--status-info)]" />
                Tier akun: <strong>Yayasan</strong> (lintas unit) · <strong>Operator</strong> (kelola akun di unit
                NPSN-nya) · <strong>Guru</strong> (login dari akun yang dibuat operator).{' '}
                <strong>Murid &amp; orang tua tidak memiliki akun login</strong> — data mereka dikelola sebagai master
                data.
            </div>

            <StaffManagementTable
                unit={unit}
                users={users}
                assignments={assignments}
                classrooms={classrooms}
                subjects={subjects}
                majors={majors}
                onRegister={() => setCreateOpen(true)}
                onResetPassword={(u) => setResetFor(u)}
                onAssignRole={(u) => {
                    setAssignFor(u);
                    setAssignForm({
                        role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
                        rombel_id: '',
                        mapel_id: '',
                        major_id: '',
                        sk_number: '',
                    });
                }}
                onRevokeRole={revoke}
            />

            <RegisterStaffModal open={createOpen} onClose={() => setCreateOpen(false)} unit={unit} roles={roles} />

            <ResetPasswordModal open={resetFor !== null} user={resetFor} onClose={() => setResetFor(null)} />

            <GlassDrawer
                open={assignFor !== null}
                onClose={() => setAssignFor(null)}
                title={`Penugasan Jabatan — ${assignFor?.name ?? ''}`}
                width="w-full max-w-md"
                footer={
                    <>
                        <Button type="button" size="sm" variant="secondary" onClick={() => setAssignFor(null)}>
                            Tutup
                        </Button>
                        <Button type="button" size="sm" disabled={busy} onClick={submitAssign as unknown as () => void}>
                            Simpan Jabatan
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitAssign} className="space-y-3">
                    <Field label="Jabatan / Role" hint="Satu guru boleh merangkap beberapa jabatan.">
                        <Select
                            value={assignForm.role}
                            onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}
                        >
                            {visibleRoles.map((code) => (
                                <option key={code} value={code}>
                                    {roleMeta[code]?.label ?? code}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Scope Rombel (rombel_id)">
                        <Select
                            value={assignForm.rombel_id}
                            onChange={(e) => setAssignForm({ ...assignForm, rombel_id: e.target.value })}
                        >
                            <option value="">Seluruh unit</option>
                            {classrooms.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Scope Mapel (mapel_id)">
                        <Select
                            value={assignForm.mapel_id}
                            onChange={(e) => setAssignForm({ ...assignForm, mapel_id: e.target.value })}
                        >
                            <option value="">Semua mapel</option>
                            {subjects.map((s) => (
                                <option key={s.id} value={s.id}>
                                    {s.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    {unit.jenjang === 'SMK' && majors.length > 0 && (
                        <Field label="Scope Konsentrasi Keahlian (major_id)">
                            <Select
                                value={assignForm.major_id}
                                onChange={(e) => setAssignForm({ ...assignForm, major_id: e.target.value })}
                            >
                                <option value="">Semua jurusan</option>
                                {majors.map((m) => (
                                    <option key={m.id} value={m.id}>
                                        {m.name}
                                    </option>
                                ))}
                            </Select>
                        </Field>
                    )}
                    <Field label="Nomor SK (opsional)">
                        <Input
                            value={assignForm.sk_number}
                            onChange={(e) => setAssignForm({ ...assignForm, sk_number: e.target.value })}
                            placeholder="SK/2026/001"
                        />
                    </Field>
                </form>
            </GlassDrawer>
        </AppLayout>
    );
}
