import { Head } from '@inertiajs/react';
import LandingHeroAuth from '../components/LandingHeroAuth';

/**
 * Landing page (`/`) for guests: Hero Section Glassmorphism + AuthEntryPortal
 * so Masuk / Registrasi Sekolah are visible above the fold.
 */
export default function Landing() {
    return (
        <>
            <Head title="SIMS — Sistem Informasi Manajemen Sekolah SD/SMP/SMA/SMK" />
            <LandingHeroAuth />
        </>
    );
}
