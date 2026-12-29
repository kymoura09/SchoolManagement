import { Head, router, usePage } from '@inertiajs/react';
import {
    KeyRound,
    Plus,
    RefreshCw,
    ShieldCheck,
    UserPlus,
    UserX,
    Users as UsersIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import AppLayout from '../../layouts/AppLayout';
import { GlassDrawer, GlassModal, Reveal } from '../../components/Glass';
import { Badge, Button, Card, Field, Flash, Input, JenjangBadge, Select } from '../../components/ui';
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

/** Role catalogue label + jenjang visibility, mirroring backend `rbac.RolesForJenjang`. */
const roleMeta: Record<string, { label: string; hint: string; levels: string[] }> = {
    super_admin_yayasan: { label: 'Super Admin Yayasan', hint: 'Lintas unit / NPSN', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    kepala_sekolah: { label: 'Kepala Sekolah', hint: 'Pimpinan unit', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    kurikulum_lead: { label: 'Waka Kurikulum', hint: 'Kurikulum & E-Rapor', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    kesiswaan_lead: { label: 'Waka Kesiswaan', hint: 'Kesiswaan & BK', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    sarpras_lead: { label: 'Waka Sarpras', hint: 'Sarana prasarana', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    humas_pkl_lead: { label: 'Waka Humas / HUBIN / PKL / BKK', hint: 'PKL & BKK (SMK)', levels: ['SMK'] },
    operator_unit: { label: 'Kepala TU / Operator Unit', hint: 'Kelola akun & data', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    bendahara: { label: 'Bendahara', hint: 'Keuangan SPP & WA', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    koordinator_kokurikuler: { label: 'Koordinator Kokurikuler', hint: 'Projek / P5', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    guru_bk: { label: 'Guru BK', hint: 'Bimbingan konseling', levels: ['SMP', 'SMA', 'SMK'] },
    kepala_lab_perpus: { label: 'Kepala Lab / Bengkel / Perpus', hint: 'TEFA / UKK / Perpus', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    guru_kelas: { label: 'Guru Kelas', hint: 'Mapel + wali kelas + kokurikuler', levels: ['SD'] },
    guru_mapel: { label: 'Guru Mata Pelajaran', hint: 'Intrakurikuler', levels: ['SMP', 'SMA', 'SMK'] },
    wali_kelas: { label: 'Wali Kelas', hint: 'Verifikasi rapor', levels: ['SMP', 'SMA', 'SMK'] },
};

const roleOptionsFor = (roles: string[], jenjang: string) => {
    const canonical = new Set(roles.map((r) => roleMeta[r] ? r : r.replace(/^waka_/, '').replace('waka_', '')));
    const list = roles.length > 0 ? roles : Object.keys(roleMeta);
    return list.filter((code) => {
        const meta = roleMeta[code] ?? Object.values(roleMeta).find((m) => m.label === code);
        if (canonical.size > 0 && !canonical.has(code) && !meta) return false;
        return !meta || meta.levels.includes(jenjang);
    });
};

export default function UsersIndex({ unit, units, users, assignments, classrooms, subjects, majors, roles }: Props) {
    const page = usePage<{ auth?: AuthUser }>();
    const auth = page.props.auth;

    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');
    const [createOpen, setCreateOpen] = useState(false);
    const [assignFor, setAssignFor] = useState<StaffAccount | null>(null);
    const [resetFor, setResetFor] = useState<StaffAccount | null>(null);
    const [tempPassword, setTempPassword] = useState('');
    const [busy, setBusy] = useState(false);

    // create form
    const [form, setForm] = useState({ name: '', email: '', phone: '', role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel' });
    // assign form
    const [assignForm, setAssignForm] = useState({ role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel', rombel_id: '', mapel_id: '', major_id: '', sk_number: '' });

    const visibleRoles = useMemo(() => roleOptionsFor(roles, unit.jenjang), [roles, unit.jenjang]);

    const assignmentsByUser = useMemo(() => {
        const map = new Map<number, RoleAssignment[]>();
        for (const a of assignments) {
            if (!map.has(a.user_id)) map.set(a.user_id, []);
            map.get(a.user_id)!.push(a);
        }
        return map;
    }, [assignments]);

    const filtered = useMemo(() => {
        const q = search.toLowerCase().trim();
        return users.filter((u) => {
            if (q && !u.name.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) return false;
            if (roleFilter !== 'all' && u.role !== roleFilter) return false;
            return true;
        });
    }, [users, search, roleFilter]);

    const submitCreate = (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        router.post(
            '/users',
            { name: form.name, email: form.email, phone: form.phone || null, role: form.role },
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onSuccess: () => {
                    setCreateOpen(false);
                    setForm({ name: '', email: '', phone: '', role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel' });
                },
            },
        );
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
                    setAssignForm({ role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel', rombel_id: '', mapel_id: '', major_id: '', sk_number: '' });
                },
            },
        );
    };

    const revoke = (assignmentId: number) => {
        router.post(`/api/users/roles/${assignmentId}/revoke`, {}, { preserveScroll: true });
    };

    const resetPassword = (user: StaffAccount) => {
        setResetFor(user);
        setTempPassword('');
    };

    const confirmReset = () => {
        if (!resetFor) return;
        setBusy(true);
        router.post(
            `/api/users/${resetFor.id}/reset-password`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onSuccess: (page) => {
                    const flash = (page as unknown as { flash?: { temporary_password?: string } }).flash;
                    if (flash?.temporary_password) {
                        setTempPassword(flash.temporary_password);
                    } else {
                        setResetFor(null);
                    }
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
                        {unit.name} · <JenjangBadge jenjang={unit.jenjang} /> · penugasan multi-jabatan &amp; reset password
                        oleh Operator
                    </p>
                </div>
                <Button type="button" size="sm" onClick={() => setCreateOpen(true)}>
                    <UserPlus className="size-4" /> Tambah Akun Staf
                </Button>
            </div>

            <div className="mb-4 rounded-2xl border border-[var(--status-info)]/25 bg-[var(--status-info-soft)] p-3 text-xs text-body">
                <ShieldCheck className="mr-1 inline size-3.5 text-[var(--status-info)]" />
                Tier akun: <strong>Yayasan</strong> (lintas unit) · <strong>Operator</strong> (kelola akun di unit NPSN-nya) ·{' '}
                <strong>Guru</strong> (login dari akun yang dibuat operator). <strong>Murid &amp; orang tua tidak memiliki
                akun login</strong> — data mereka dikelola sebagai master data.
            </div>

            <Card padded={false} className="overflow-hidden">
                <div className="flex flex-wrap items-center gap-2 border-b border-subtle px-4 py-3">
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Cari nama atau email..."
                        className="max-w-xs py-1.5 text-sm"
                    />
                    <Select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)} className="max-w-[220px] py-1.5 text-sm">
                        <option value="all">Semua jabatan</option>
                        {visibleRoles.map((code) => (
                            <option key={code} value={code}>
                                {roleMeta[code]?.label ?? code}
                            </option>
                        ))}
                    </Select>
                    <Badge tone="emerald" dot="live" className="ml-auto">
                        {filtered.length} akun
                    </Badge>
                </div>

                <div className="sims-scroll overflow-x-auto">
                    <table className="w-full min-w-[760px] text-sm">
                        <thead>
                            <tr className="border-b border-subtle text-left text-[11px] uppercase tracking-wider text-muted">
                                <th className="px-4 py-2.5">Nama &amp; Email</th>
                                <th className="px-4 py-2.5">Jabatan Aktif</th>
                                <th className="px-4 py-2.5">Status</th>
                                <th className="px-4 py-2.5 text-right">Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.map((user, i) => {
                                const list = assignmentsByUser.get(user.id) ?? [];
                                return (
                                    <Reveal as="tr" key={user.id} delay={i * 0.03} className="border-b border-subtle last:border-0">
                                        <td className="px-4 py-3">
                                            <span className="block font-semibold text-strong">{user.name}</span>
                                            <span className="block text-xs text-muted">{user.email}</span>
                                            {user.phone && <span className="sims-num block text-[11px] text-faint">{user.phone}</span>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                {list.length === 0 && <span className="text-xs text-faint">Belum ada penugasan</span>}
                                                {list.map((a) => (
                                                    <span
                                                        key={a.id}
                                                        className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]"
                                                    >
                                                        {roleMeta[a.role?.code ?? '']?.label ?? a.role?.code ?? user.role}
                                                        <button
                                                            type="button"
                                                            onClick={() => revoke(a.id)}
                                                            className="text-[var(--accent)] hover:text-[var(--status-danger)]"
                                                            title="Cabut jabatan"
                                                        >
                                                            <UserX className="size-3" />
                                                        </button>
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td className="px-4 py-3">
                                            {user.must_change_password ? (
                                                <Badge tone="gold" dot>
                                                    Wajib ganti sandi
                                                </Badge>
                                            ) : user.is_active ? (
                                                <Badge tone="emerald" dot="live">
                                                    Aktif
                                                </Badge>
                                            ) : (
                                                <Badge tone="red">Nonaktif</Badge>
                                            )}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex justify-end gap-1.5">
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => {
                                                        setAssignFor(user);
                                                        setAssignForm({
                                                            role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
                                                            rombel_id: '',
                                                            mapel_id: '',
                                                            major_id: '',
                                                            sk_number: '',
                                                        });
                                                    }}
                                                >
                                                    <Plus className="size-3.5" /> Jabatan
                                                </Button>
                                                <Button type="button" size="sm" variant="gold" onClick={() => resetPassword(user)}>
                                                    <KeyRound className="size-3.5" /> Reset Sandi
                                                </Button>
                                            </div>
                                        </td>
                                    </Reveal>
                                );
                            })}
                            {filtered.length === 0 && (
                                <tr>
                                    <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted">
                                        Tidak ada akun yang cocok.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>

            {/* Create staff modal */}
            <GlassModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Tambah Akun Guru / Staf"
                subtitle="Akun dibuat operator dalam unit NPSN ini; password sementara wajib diganti saat login pertama."
                size="md"
                footer={
                    <>
                        <Button type="button" size="sm" variant="secondary" onClick={() => setCreateOpen(false)}>
                            Batal
                        </Button>
                        <Button type="button" size="sm" disabled={busy} onClick={submitCreate as unknown as () => void}>
                            Buat Akun
                        </Button>
                    </>
                }
            >
                <form onSubmit={submitCreate} className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nama Lengkap">
                        <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                    </Field>
                    <Field label="Email">
                        <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
                    </Field>
                    <Field label="Telepon (opsional)">
                        <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </Field>
                    <Field label={`Jabatan (${unit.jenjang})`}>
                        <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                            {visibleRoles.map((code) => (
                                <option key={code} value={code}>
                                    {roleMeta[code]?.label ?? code}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </form>
            </GlassModal>

            {/* Assign role drawer */}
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
                        <Select value={assignForm.role} onChange={(e) => setAssignForm({ ...assignForm, role: e.target.value })}>
                            {visibleRoles.map((code) => (
                                <option key={code} value={code}>
                                    {roleMeta[code]?.label ?? code}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Scope Rombel (rombel_id)">
                        <Select value={assignForm.rombel_id} onChange={(e) => setAssignForm({ ...assignForm, rombel_id: e.target.value })}>
                            <option value="">Seluruh unit</option>
                            {classrooms.map((c) => (
                                <option key={c.id} value={c.id}>
                                    {c.name}
                                </option>
                            ))}
                        </Select>
                    </Field>
                    <Field label="Scope Mapel (mapel_id)">
                        <Select value={assignForm.mapel_id} onChange={(e) => setAssignForm({ ...assignForm, mapel_id: e.target.value })}>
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
                            <Select value={assignForm.major_id} onChange={(e) => setAssignForm({ ...assignForm, major_id: e.target.value })}>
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
                        <Input value={assignForm.sk_number} onChange={(e) => setAssignForm({ ...assignForm, sk_number: e.target.value })} placeholder="SK/2026/001" />
                    </Field>
                </form>
            </GlassDrawer>

            {/* Reset password modal */}
            <GlassModal
                open={resetFor !== null}
                onClose={() => {
                    setResetFor(null);
                    setTempPassword('');
                }}
                title="Reset Password Operator"
                subtitle={`Reset untuk ${resetFor?.email ?? ''} — tanpa email/SMS OTP.`}
                size="sm"
                footer={
                    <>
                        <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() => {
                                setResetFor(null);
                                setTempPassword('');
                            }}
                        >
                            Tutup
                        </Button>
                        {!tempPassword && (
                            <Button type="button" size="sm" variant="gold" disabled={busy} onClick={confirmReset}>
                                <RefreshCw className="size-3.5" /> Reset Sekarang
                            </Button>
                        )}
                    </>
                }
            >
                {!tempPassword ? (
                    <p className="text-sm text-body">
                        Sistem akan membuat <strong>password sementara</strong>, mencabut seluruh sesi/token lama
                        (<code className="text-xs">token_version</code>), dan menandai akun <strong>wajib ganti sandi</strong>{' '}
                        pada login berikutnya. Hanya operator unit yang sama (atau yayasan) yang dapat melakukan reset.
                    </p>
                ) : (
                    <div className="space-y-3">
                        <p className="text-sm text-body">Password sementara (berikan ke pengguna):</p>
                        <code className="sims-num block break-all rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3 text-base font-bold text-strong">
                            {tempPassword}
                        </code>
                        <p className="text-xs text-muted">Pengguna wajib mengganti sandi ini saat login pertama.</p>
                    </div>
                )}
            </GlassModal>
        </AppLayout>
    );
}