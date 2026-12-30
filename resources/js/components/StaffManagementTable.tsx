import { Plus, UserX, Search, Users as UsersIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Reveal } from './Glass';
import { Badge, Button, Input, JenjangBadge, Select } from './ui';
import type { Classroom, Major, RoleAssignment, SchoolUnit, StaffAccount, Subject } from '../types/sims';

export interface StaffManagementTableProps {
    unit: SchoolUnit;
    users: StaffAccount[];
    assignments: RoleAssignment[];
    classrooms?: Classroom[];
    subjects?: Subject[];
    majors?: Major[];
    onRegister?: () => void;
    onResetPassword: (user: StaffAccount) => void;
    onAssignRole?: (user: StaffAccount) => void;
    onRevokeRole?: (assignmentId: number) => void;
    searchable?: boolean;
}

/** Role catalogue label + jenjang visibility (mirrors backend `rbac.RolesForJenjang`). */
export const roleMeta: Record<string, { label: string; hint: string; levels: string[] }> = {
    super_admin_yayasan: {
        label: 'Super Admin Yayasan',
        hint: 'Lintas unit / NPSN',
        levels: ['SD', 'SMP', 'SMA', 'SMK'],
    },
    kepala_sekolah: { label: 'Kepala Sekolah', hint: 'Pimpinan unit', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    kurikulum_lead: { label: 'Waka Kurikulum', hint: 'Kurikulum & E-Rapor', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    kesiswaan_lead: { label: 'Waka Kesiswaan', hint: 'Kesiswaan & BK', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    sarpras_lead: { label: 'Waka Sarpras', hint: 'Sarana prasarana', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    humas_pkl_lead: { label: 'Waka Humas / HUBIN / PKL / BKK', hint: 'PKL & BKK (SMK)', levels: ['SMK'] },
    operator_unit: {
        label: 'Kepala TU / Operator Unit',
        hint: 'Kelola akun & data',
        levels: ['SD', 'SMP', 'SMA', 'SMK'],
    },
    bendahara: { label: 'Bendahara', hint: 'Keuangan SPP & WA', levels: ['SD', 'SMP', 'SMA', 'SMK'] },
    koordinator_kokurikuler: {
        label: 'Koordinator Kokurikuler',
        hint: 'Projek / P5',
        levels: ['SD', 'SMP', 'SMA', 'SMK'],
    },
    guru_bk: { label: 'Guru BK', hint: 'Bimbingan konseling', levels: ['SMP', 'SMA', 'SMK'] },
    kepala_lab_perpus: {
        label: 'Kepala Lab / Bengkel / Perpus',
        hint: 'TEFA / UKK / Perpus',
        levels: ['SD', 'SMP', 'SMA', 'SMK'],
    },
    guru_kelas: { label: 'Guru Kelas', hint: 'Mapel + wali kelas + kokurikuler', levels: ['SD'] },
    guru_mapel: { label: 'Guru Mata Pelajaran', hint: 'Intrakurikuler', levels: ['SMP', 'SMA', 'SMK'] },
    wali_kelas: { label: 'Wali Kelas', hint: 'Verifikasi rapor', levels: ['SMP', 'SMA', 'SMK'] },
};

export const roleOptionsFor = (roles: string[], jenjang: string) => {
    const list = roles.length > 0 ? roles : Object.keys(roleMeta);
    return list.filter((code) => !roleMeta[code] || roleMeta[code].levels.includes(jenjang));
};

/**
 * Staff management table: searchable + filter by role/jenjang, multi-role badges
 * with revoke, and actions to register a staff account or reset a password.
 */
export default function StaffManagementTable({
    unit,
    users,
    assignments,
    onRegister,
    onResetPassword,
    onAssignRole,
    onRevokeRole,
    searchable = true,
}: StaffManagementTableProps) {
    const [search, setSearch] = useState('');
    const [roleFilter, setRoleFilter] = useState('all');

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

    const visibleRoles = roleOptionsFor([], unit.jenjang);

    return (
        <div className="sims-glass-table overflow-hidden">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center gap-2 border-b border-subtle px-4 py-3">
                {searchable && (
                    <div className="relative min-w-[180px] flex-1 max-w-xs">
                        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
                        <Input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama atau email..."
                            className="py-1.5 pl-9 text-sm"
                        />
                    </div>
                )}
                <Select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                    className="max-w-[220px] py-1.5 text-sm"
                >
                    <option value="all">Semua jabatan ({unit.jenjang})</option>
                    {visibleRoles.map((code) => (
                        <option key={code} value={code}>
                            {roleMeta[code]?.label ?? code}
                        </option>
                    ))}
                </Select>
                <Badge tone="emerald" dot="live" className="ml-auto">
                    {filtered.length} akun
                </Badge>
                {onRegister && (
                    <Button type="button" size="sm" onClick={onRegister}>
                        <Plus className="size-4" /> Daftarkan Akun
                    </Button>
                )}
            </div>

            {/* Table */}
            <div className="sims-scroll overflow-x-auto">
                <table className="w-full min-w-[760px] text-sm">
                    <thead>
                        <tr className="border-b border-subtle text-left text-[11px] uppercase tracking-wider text-muted">
                            <th className="px-4 py-2.5">Nama &amp; Email</th>
                            <th className="px-4 py-2.5">Jabatan Aktif (Multi-Role)</th>
                            <th className="px-4 py-2.5">Jenjang</th>
                            <th className="px-4 py-2.5">Status</th>
                            <th className="px-4 py-2.5 text-right">Aksi</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filtered.map((user, i) => {
                            const list = assignmentsByUser.get(user.id) ?? [];
                            return (
                                <Reveal
                                    as="tr"
                                    key={user.id}
                                    delay={i * 0.03}
                                    className="border-b border-subtle last:border-0"
                                >
                                    <td className="px-4 py-3">
                                        <span className="block font-semibold text-strong">{user.name}</span>
                                        <span className="block text-xs text-muted">{user.email}</span>
                                        {user.phone && (
                                            <span className="sims-num block text-[11px] text-faint">{user.phone}</span>
                                        )}
                                    </td>
                                    <td className="px-4 py-3">
                                        <div className="flex flex-wrap gap-1.5">
                                            {list.length === 0 && (
                                                <span className="text-xs text-faint">Belum ada penugasan</span>
                                            )}
                                            {list.map((a) => (
                                                <span
                                                    key={a.id}
                                                    className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]"
                                                    title={roleMeta[a.role?.code ?? '']?.hint}
                                                >
                                                    {roleMeta[a.role?.code ?? '']?.label ?? a.role?.code ?? user.role}
                                                    {onRevokeRole && (
                                                        <button
                                                            type="button"
                                                            onClick={() => onRevokeRole(a.id)}
                                                            className="text-[var(--accent)] hover:text-[var(--status-danger)]"
                                                            title="Cabut jabatan"
                                                            aria-label={`Cabut jabatan ${a.role?.code ?? ''}`}
                                                        >
                                                            <UserX className="size-3" />
                                                        </button>
                                                    )}
                                                </span>
                                            ))}
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">
                                        <JenjangBadge jenjang={unit.jenjang} />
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
                                            {onAssignRole && (
                                                <Button
                                                    type="button"
                                                    size="sm"
                                                    variant="secondary"
                                                    onClick={() => onAssignRole(user)}
                                                >
                                                    <Plus className="size-3.5" /> Jabatan
                                                </Button>
                                            )}
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="gold"
                                                onClick={() => onResetPassword(user)}
                                            >
                                                Reset Password
                                            </Button>
                                        </div>
                                    </td>
                                </Reveal>
                            );
                        })}
                        {filtered.length === 0 && (
                            <tr>
                                <td colSpan={5} className="px-4 py-12 text-center">
                                    <UsersIcon className="mx-auto size-8 text-faint" />
                                    <p className="mt-2 text-sm text-muted">Tidak ada akun yang cocok.</p>
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
