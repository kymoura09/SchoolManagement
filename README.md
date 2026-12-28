<p align="center">
  <img src="assets/logo-sims.png" width="180" alt="Logo SIMS">
</p>

<h1 align="center">SIMS — Sistem Informasi Manajemen Sekolah</h1>
<p align="center">
  Multi-unit / multi-tenant untuk jenjang <strong>SD, SMP, SMA &amp; SMK</strong><br>
  <em>Onboarding berbasis NPSN · SPMB · E-Rapor · Keuangan/SPP · WhatsApp Gateway</em>
</p>

<p align="center">
  <a href="https://kymoura09.github.io/SchoolManagement/"><img src="https://img.shields.io/badge/Demo-GitHub%20Pages-2e7d32?style=for-the-badge" alt="Demo Pages"></a>
  <img src="https://img.shields.io/badge/Backend-Laravel%20for%20Go%20v0.7.0-0f2744?style=for-the-badge" alt="Go">
  <img src="https://img.shields.io/badge/Database-PostgreSQL-1e293b?style=for-the-badge" alt="PostgreSQL">
</p>

---

# EduCore Multi-Unit (SIMS SD, SMP, SMA & SMK)

Aplikasi web **Sistem Informasi Manajemen Sekolah (SIMS)** terpadu dan *multi-tenant / multi-unit* untuk jenjang **SD, SMP, SMA, dan SMK**. Dirancang dengan *onboarding* awal berbasis NPSN, alur SPMB, E-Rapor yang menyerupai pola Kemendikdasmen, modul kondisional SMK, serta manajemen SPP/keuangan yang terhubung ke WhatsApp Gateway.

## Fitur Utama

- **Onboarding Awal Berbasis NPSN**: *Setup wizard* wajib (**Nama Sekolah**, **Jenjang**, **NPSN 8 digit**) yang otomatis menetapkan profil fase/modul, mengunci identitas inti di UI, dan mengarahkan ke *checklist* lanjutan.
- **Multi-Unit & RBAC**: Dukungan *switcher* unit untuk yayasan serta kontrol akses berbasis peran (*Super Admin Yayasan*, *Admin Unit/Operator*, *Guru Mapel*, *Wali Kelas*, *Koordinator Kokurikuler*, *Guru BK*, *Bendahara/TU*, *Murid*, dan *Orang Tua/Wali*).
- **SPMB (Sistem Penerimaan Murid Baru)**: Pengelolaan jalur *Domisili*, *Afirmasi*, *Prestasi*, dan *Mutasi*, kuota per jenjang, aturan tanpa tes calistung untuk kelas 1 SD, serta konversi otomatis ke murid aktif.
- **Kesiswaan & Presensi**: Data induk murid, presensi harian (termasuk QR Code), jurnal KBM, dan rekap ketidakhadiran yang mengalir ke rapor.
- **E-Rapor (Pola Kemendikdasmen)**:
  - Penilaian **Intrakurikuler** berbasis TP/Lingkup Materi dengan generator deskripsi capaian (dapat disunting).
  - **Kokurikuler** naratif tanpa angka berbasis Dimensi Profil Lulusan, ekstrakurikuler, catatan wali kelas, cetak PDF, dan *state machine* (`Draft` → `Submitted` → `Verified` → `Locked/Published`).
  - Dukungan *import/export* template `.xlsx` gaya Dapodik/e-Rapor.
- **Modul Kondisional SMK**: Manajemen PKL/Prakerin (DUDI, penempatan, jurnal harian) dan BKK (*Tracer Study* alumni).
- **Keuangan / E-Billing & WhatsApp Gateway**: Tagihan SPP massal, rekonsiliasi pembayaran (antrean verifikasi transfer manual + VA/QRIS), kwitansi digital, serta *adapter* WA *provider-agnostic* (*Official Cloud API* / *Unofficial*) lewat *queue/worker*, *idempotency key*, *retry*, *webhook*, dan normalisasi `628...`.

## Tech Stack & UI

- **Frontend**: Next.js (App Router), Tailwind CSS, Lucide Icons, Zod / React Hook Form
- **Backend & Database**: REST API (Laravel 11 / Node.js) + MySQL atau PostgreSQL
- **Antarmuka**: *High-contrast* dengan *sidebar/header* Dark Slate (`#1e293b`), aksen Deep Navy & Emerald Green (`#2e7d32`), *highlight* Bright Gold, dan *rounded-box cards*

## Gambaran Skema Inti

- **Identitas & Akademik**: `school_units`, `users`, `academic_years`, `majors`, `classrooms`, `students`, `teachers`, `subjects`
- **Penerimaan & Rapor**: `spmb_quotas`, `spmb_registrations`, `learning_objectives`, `assessment_scores`, `cocurricular_records`, `report_cards`
- **Keuangan & Notifikasi**: `invoices`, `payments`, `wa_gateway_configs`, `wa_message_templates`, `wa_message_logs`

## Status Pengembangan

Tahap perancangan arsitektur, kontrak API, dan modul inti. Kontribusi, *issue*, dan *pull request* terbuka untuk penyempurnaan skema maupun integrasi *gateway*.

## Demo & Deploy

- **Portal (GitHub Pages)**: <https://kymoura09.github.io/SchoolManagement/>
- **Backend API**: Laravel for Go (server produksi + queue worker) — alamat publik diatur lewat `window.SIMS_API_BASE` di `index.html`.
- **Masuk dari GitHub Pages**: klik *Masuk & Dapatkan Token* → halaman `/connect` → token Bearer disimpan di browser (`localStorage`).
- **Akun demo**: `admin@sims.sch.id` / `password`.
- **Menjalankan lokal**:

  ```powershell
  npm install && npm run build
  go run . migrate --seed
  go run . serve              # http://127.0.0.1:8000
  go run . queue:work         # worker WhatsApp
  ```

Detail arsitektur, ERD, dan daftar endpoint: [`docs/SIMS.md`](docs/SIMS.md).


## About Laravel

Laravel for Go is a full-stack web framework built for ambitious applications. We believe building software should be a productive, rewarding experience from day one. Laravel gives you everything you need out of the box by handling the foundational pieces of modern web development, such as:

- [Simple, fast routing engine](https://laravel.com/go/docs/routing).
- Expressive [request validation](https://laravel.com/go/docs/validation).
- Multiple back-ends for [session](https://laravel.com/go/docs/session) and [cache](https://laravel.com/go/docs/cache) storage.
- Expressive, intuitive [database ORM](https://laravel.com/go/docs/models).
- Database agnostic [schema migrations](https://laravel.com/go/docs/migrations).
- [Robust background job processing](https://laravel.com/go/docs/queues).
- [Concurrent task management](https://laravel.com/go/docs/tasks).
- [Durable, fault-tolerant workflows](https://laravel.com/go/docs/workflows).
- [Real-time event broadcasting](https://laravel.com/go/docs/broadcasting).
- Modern full-stack frontend integration with [Inertia](https://laravel.com/go/docs/inertia).

Laravel is accessible, powerful, and provides tools required for large, robust applications.

## Learning Laravel

Laravel for Go has extensive and thorough [documentation](https://laravel.com/go/docs), making it a breeze to get started with the framework. If you're new to Laravel for Go, start with the [installation guide](https://laravel.com/go/docs/installation).

## Contributing

We welcome bug reports and feature ideas as [issues](https://github.com/laravel/go/issues). This repository doesn't accept pull requests from outside contributors. Instead, once the Laravel team approves an issue, an agent makes the change and opens the pull request. To learn what makes a good issue and what happens after you open one, check out the [contribution guide](CONTRIBUTING.md).

## Code of Conduct

In order to ensure that the Laravel community is welcoming to all, please review and abide by the [Code of Conduct](https://laravel.com/docs/contributions#code-of-conduct).

## Security Vulnerabilities

Please review [our security policy](https://github.com/laravel/go/security/policy) on how to report security vulnerabilities.

## License

Laravel for Go is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
