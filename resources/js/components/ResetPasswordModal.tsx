import { router } from '@inertiajs/react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import { GlassModal } from './Glass';
import { Button } from './ui';
import type { StaffAccount } from '../types/sims';

export interface ResetPasswordModalProps {
    open: boolean;
    user: StaffAccount | null;
    onClose: () => void;
}

/**
 * Modal "Reset Password" — operator-only reset (no email/SMS OTP). Shows the
 * temporary password, flags must_change_password, and revokes old sessions.
 */
export default function ResetPasswordModal({ open, user, onClose }: ResetPasswordModalProps) {
    const [busy, setBusy] = useState(false);
    const [temp, setTemp] = useState('');

    const close = () => {
        setTemp('');
        onClose();
    };

    const confirmReset = () => {
        if (!user) return;
        setBusy(true);
        router.post(
            `/users/${user.id}/reset-password`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBusy(false),
                onSuccess: (page) => {
                    const flash = (page as unknown as { flash?: { temporary_password?: string } }).flash;
                    if (flash?.temporary_password) setTemp(flash.temporary_password);
                },
            },
        );
    };

    return (
        <GlassModal
            open={open}
            onClose={close}
            title="Reset Password Operator"
            subtitle={`Reset untuk ${user?.email ?? ''} — tanpa email/SMS OTP.`}
            size="sm"
            footer={
                <>
                    <Button type="button" size="sm" variant="secondary" onClick={close}>
                        Tutup
                    </Button>
                    {!temp && (
                        <Button type="button" size="sm" variant="gold" disabled={busy} onClick={confirmReset}>
                            <RefreshCw className="size-3.5" /> Reset Sekarang
                        </Button>
                    )}
                </>
            }
        >
            {!temp ? (
                <div className="flex items-start gap-2 text-sm text-body">
                    <KeyRound className="mt-0.5 size-4 shrink-0 text-[var(--gold)]" />
                    <p>
                        Sistem membuat <strong>password sementara</strong>, mencabut seluruh sesi/token lama (
                        <code className="text-xs">token_version</code>), dan menandai akun{' '}
                        <strong>wajib ganti sandi</strong> pada login berikutnya. Hanya operator unit yang sama (atau
                        yayasan) yang dapat melakukan reset.
                    </p>
                </div>
            ) : (
                <div className="space-y-3">
                    <p className="text-sm text-body">Password sementara (berikan ke pengguna):</p>
                    <code className="sims-num block break-all rounded-xl border border-subtle bg-[var(--surface-subtle)] p-3 text-base font-bold text-strong">
                        {temp}
                    </code>
                    <p className="text-xs text-muted">Pengguna wajib mengganti sandi ini saat login pertama.</p>
                </div>
            )}
        </GlassModal>
    );
}
