import { router } from '@inertiajs/react';
import { UserPlus } from 'lucide-react';
import { useState } from 'react';
import { GlassModal } from './Glass';
import { Button, Field, Input, Select } from './ui';
import { roleMeta, roleOptionsFor } from './StaffManagementTable';
import type { SchoolUnit } from '../types/sims';

export interface RegisterStaffModalProps {
    open: boolean;
    onClose: () => void;
    unit: SchoolUnit;
    roles: string[];
    onDone?: (tempPassword?: string) => void;
}

/**
 * Modal "Daftarkan Akun" — operator registers a teacher/staff account inside the
 * unit. The backend returns a temporary password + must_change_password=true.
 */
export default function RegisterStaffModal({ open, onClose, unit, roles, onDone }: RegisterStaffModalProps) {
    const [busy, setBusy] = useState(false);
    const [form, setForm] = useState({
        name: '',
        email: '',
        phone: '',
        role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
    });
    const [temp, setTemp] = useState('');

    const options = roleOptionsFor(roles, unit.jenjang);

    const submit = (e: React.FormEvent) => {
        e.preventDefault();
        setBusy(true);
        router.post(
            '/users',
            { name: form.name, email: form.email, phone: form.phone || null, role: form.role },
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onSuccess: (page) => {
                    const flash = (page as unknown as { flash?: { temporary_password?: string } }).flash;
                    setTemp(flash?.temporary_password ?? '');
                    setForm({
                        name: '',
                        email: '',
                        phone: '',
                        role: unit.jenjang === 'SD' ? 'guru_kelas' : 'guru_mapel',
                    });
                    if (!flash?.temporary_password) {
                        onClose();
                        onDone?.();
                    }
                },
            },
        );
    };

    const close = () => {
        setTemp('');
        onClose();
        onDone?.(temp);
    };

    return (
        <GlassModal
            open={open}
            onClose={close}
            title="Daftarkan Akun Guru / Staf"
            subtitle={`Akun dibuat operator untuk unit ${unit.name} (${unit.jenjang}); password sementara wajib diganti saat login.`}
            size="md"
            footer={
                temp ? (
                    <Button type="button" size="sm" onClick={close}>
                        Selesai
                    </Button>
                ) : (
                    <>
                        <Button type="button" size="sm" variant="secondary" onClick={close}>
                            Batal
                        </Button>
                        <Button type="button" size="sm" disabled={busy} onClick={submit as unknown as () => void}>
                            <UserPlus className="size-3.5" /> Buat Akun
                        </Button>
                    </>
                )
            }
        >
            {temp ? (
                <div className="space-y-3">
                    <p className="text-sm text-body">Akun dibuat. Password sementara (berikan ke pengguna):</p>
                    <code className="sims-num block break-all rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3 text-base font-bold text-strong">
                        {temp}
                    </code>
                    <p className="text-xs text-muted">Pengguna wajib mengganti kata sandi pada login pertama.</p>
                </div>
            ) : (
                <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
                    <Field label="Nama Lengkap">
                        <Input
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            required
                        />
                    </Field>
                    <Field label="Email">
                        <Input
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            required
                        />
                    </Field>
                    <Field label="Telepon (opsional)">
                        <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                    </Field>
                    <Field
                        label={`Jabatan (${unit.jenjang})`}
                        hint="Satu guru bisa dirangkap beberapa jabatan setelah dibuat."
                    >
                        <Select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                            {options.map((code) => (
                                <option key={code} value={code}>
                                    {roleMeta[code]?.label ?? code}
                                </option>
                            ))}
                        </Select>
                    </Field>
                </form>
            )}
        </GlassModal>
    );
}
