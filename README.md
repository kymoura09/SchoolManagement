<p align="center">
  <img src="assets/logo-sims.png" width="180" alt="Logo SIMS">
</p>

<h1 align="center">SIMS — Sistem Informasi Manajemen Sekolah</h1>
<p align="center">
  Multi-unit / multi-tenant untuk jenjang <strong>SD, SMP, SMA &amp; SMK</strong><br>
  <em>Onboarding berbasis NPSN · SPMB · E-Rapor · RBAC Adaptif · Keuangan/SPP · WhatsApp Gateway</em>
</p>

<p align="center">
  <a href="https://kymoura09.github.io/SchoolManagement/"><img src="https://img.shields.io/badge/Demo-GitHub%20Pages-2e7d32?style=for-the-badge" alt="Demo Pages"></a>
  <img src="https://img.shields.io/badge/Backend-Laravel%20for%20Go%20v0.7.0-0f2744?style=for-the-badge" alt="Go">
  <img src="https://img.shields.io/badge/Database-PostgreSQL-1e293b?style=for-the-badge" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/UI-Modern%20Glassmorphism-f59e0b?style=for-the-badge" alt="UI">
</p>

---

# SIMS — EduCore Multi-Unit

Aplikasi web **Sistem Informasi Manajemen Sekolah (SIMS)** terpadu dan *multi-tenant / multi-unit* untuk jenjang **SD, SMP, SMA, dan SMK**. Dirancang dengan *onboarding* awal berbasis NPSN, alur SPMB, E-Rapor pola Kemendikdasmen, modul kondisional SMK, RBAC adaptif per jenjang, serta manajemen SPP/keuangan yang terhubung ke WhatsApp Gateway.

## Fitur Utama

- **Onboarding Awal Berbasis NPSN** — *setup wizard* wajib (**Nama Sekolah**, **Jenjang**, **NPSN 8 digit**) yang otomatis menetapkan profil fase/modul, mengunci identitas inti di UI, dan mengarahkan ke *checklist* lanjutan.
- **Multi-Unit & RBAC Adaptif (15 peran + alias per jenjang)** — *switcher* unit untuk yayasan; peran kanonik `kurikulum_lead`, `kesiswaan_lead`, `sarpras_lead`, `humas_pkl_lead`, `operator_unit`, `guru_kelas`, dll., dengan label & visibilitas menu yang dirender sesuai `unit.jenjang` (SD/SMP/SMA/SMK). Detail: [`docs/rbac-matrix.md`](docs/rbac-matrix.md).
- **SPMB (Sistem Penerimaan Murid Baru)** — jalur *Domisili*, *Afirmasi*, *Prestasi*, *Mutasi*, kuota per jenjang, aturan tanpa tes calistung untuk kelas 1 SD, dan konversi otomatis ke murid aktif.
- **Kesiswaan & Presensi** — data induk murid, presensi harian (termasuk QR Code), jurnal KBM, dan rekap ketidakhadiran yang mengalir ke rapor.
- **E-Rapor (Pola Kemendikdasmen)** — penilaian **Intrakurikuler** berbasis TP/Lingkup Materi dengan generator deskripsi capaian, **Kokurikuler** naratif tanpa angka berbasis Dimensi Profil Lulusan, ekstrakurikuler, catatan wali kelas, cetak PDF, serta *state machine* `two_step` (`Draft → Submitted → Verified → Locked/Published`) dan `direct_class_teacher` untuk SD / rombel guru tunggal (`Draft → Verified → Locked`).
- **Modul Kondisional SMK** — *Konsentrasi/Kompetensi Keahlian*, PKL/Prakerin (DUDI, penempatan, jurnal harian), BKK (*Tracer Study* alumni), serta Kepala Bengkel/Lab (TEFA/UKK).
- **Keuangan / E-Billing & WhatsApp Gateway** — tagihan SPP massal, rekonsiliasi pembayaran (verifikasi transfer manual + VA/QRIS), kwitansi digital, serta adapter WA *provider-agnostic* (*Official Cloud API* / *Unofficial*) dengan queue/worker, *idempotency key*, retry, webhook, normalisasi `628...`.
- **Audit Log** — pencatatan transisi rapor, verifikasi bayar, grant role, dan *unlock request*.

## Adaptasi Peran & Modul per Jenjang

| Jenjang | Fase | Modul aktif | Catatan peran |
|---|---|---|---|
| **SD** | A–C | SPMB (tanpa calistung kelas 1), Kesiswaan, E-Rapor, Keuangan | `pkl_bkk` & jurusan **tersembunyi**; `guru_kelas` menggabungkan hak *guru mapel + wali kelas + kokurikuler*; Kepala Sekolah fallback peran waka; E-Rapor `direct_class_teacher` |
| **SMP** | D | SPMB, Kesiswaan, E-Rapor, BK, Keuangan | `pkl_bkk` & jurusan tersembunyi (kecuali kurikulum lokal); aktif `guru_mapel`, `wali_kelas`, `koordinator_kokurikuler`, `guru_bk`, waka opsional |
| **SMA** | E–F | + Peminatan / mapel pilihan, BK | `pkl_bkk` SMK tersembunyi (label opsional “Magang & Riset”) |
| **SMK** | E–F | + Konsentrasi Keahlian, PKL/Prakerin, BKK | `waka_humas` menaungi PKL/BKK; `kepala_lab_perpus` → Kepala Bengkel/Lab (TEFA/UKK) |

- **Autentikasi backend sendiri** — `POST /api/auth/token` (email + kata sandi) menerbitkan Bearer token `sims-`; sesi dilindungi `token_version`. **Tidak ada** handshake `/connect` atau tunnel Cloudflare. Origin CORS diatur lewat env `APP_ORIGIN` / `ALLOWED_ORIGINS`. Detail: [`docs/auth-refactor.md`](docs/auth-refactor.md).

## Model Registrasi & Akun 3-Tier (Gaya Dapodik)

- **Registrasi Sekolah (`/onboarding`)** — Nama Sekolah, **NPSN 8 digit unik**, **Jenjang (SD/SMP/SMA/SMK)**, **Email Operator Utama**, dan **Password Admin/Operator Awal** (hash bcrypt). `POST /api/registrations/school` menjalankan **satu transaksi atomik**: menerbitkan **Kode Registrasi Permanen** `SIMS-<JENJANG>-<NPSN>-<SUFFIX>`, membuat akun operator utama (`ktu_operator`), mengaktifkan gating modul per jenjang, dan menulis `audit_logs`. NPSN duplikat → **409 `login_or_claim`**.
- **Tanpa akun siswa / orang tua** — tidak ada self-signup atau kredensial murid/wali; data mereka hanya master data (E-Rapor, SPMB, presensi, SPP/WA).
- **3 tier akun**: `yayasan` (pengawas multi-unit), `operator` (kelola akun/jabatan/reset password staf di unit NPSN-nya), `guru` (login dari akun yang dibuat operator).
- **Reset password oleh operator** (`POST /api/users/{user}/reset-password`) — tanpa email/SMS OTP: verifikasi unit sama, tolak lintas NPSN, naikkan `token_version` + cabut token lama, set `must_change_password`, tulis `password_reset_logs` + `audit_logs`. Di `/login` tidak ada lupa password mandiri (hubungi Operator Sekolah).
- **UI**: halaman `/users` (tabel akun staf, modal Tambah Akun Staf, drawer penugasan multi-jabatan + scope, modal Reset Password), form onboarding + modal Kode Registrasi Permanen, dan halaman `/change-password` wajib.
- Detail skema SQL/Prisma, kontrak API, dan checklist pengujian: [`docs/accounts-and-registration.md`](docs/accounts-and-registration.md).

## Sistem Desain — Modern Glassmorphism

Filosofi **Tactile, Layered Frosted Glass**: kedalaman visual elegan namun tenang dan *high legibility* untuk aplikasi operasional sekolah.

### Identitas Visual & Token

- **Ambient Canvas** — Dark Mode (utama): gradasi *Deep Navy* `#0b1120` → *Dark Slate* `#1e293b` dengan 3 *ambient glow orb* beranimasi lambat (Emerald `#2e7d32` 18%, Sky `#0ea5e9` 12%, Gold `#f59e0b` 10%). Light Mode: `#f1f5f9` dengan mesh gradient pastel emerald/amber halus.
- **Glass Surface (Card/Panel)** — `bg-slate-900/55` (dark) atau `bg-white/65` (light), `backdrop-blur-xl`, border `1px solid rgba(255,255,255,0.12)` / `rgba(255,255,255,0.7)`, inner top highlight `inset 0 1px 0 rgba(255,255,255,0.12)`.
- **Glass Heavy (Modal/Drawer/Command Palette)** — `backdrop-blur-2xl` + scrim `bg-slate-950/60`.
- **Glass Table Surface** — `bg-slate-900/75` / `bg-white/85` agar angka tetap kontras.
- **Aksen** — Emerald Green `#2e7d32` / `#34d399` glow (sukses), Bright Gold `#f59e0b` / `#fbbf24` (highlight, badge penting, SMK).
- **Tipografi** — Plus Jakarta Sans untuk UI; monospace `tabular-nums` (`.sims-num`) untuk NPSN, NISN, nilai E-Rapor, nominal SPP, dan angka KPI.
- **Aksesibilitas** — kontras minimum WCAG AA dan menghormati `prefers-reduced-motion`.

Token tersentralisasi di [`resources/css/app.css`](resources/css/app.css): `--surface-card`, `--surface-table`, `--glass-border`, `--glass-highlight`, `--glass-blur`, `--scrim`, `--accent`, `--gold`, `--shadow-card`, `--ease-out`, `--duration-*`, `.sims-card`, `.sims-glass-heavy`, `.sims-glass-table`, `.sims-glass-pill`, `.sims-orb`, `.sims-live-dot`, `.sims-num`.

### Motion System (Framer Motion)

Semua motion primitif ada di [`resources/js/components/Glass.tsx`](resources/js/components/Glass.tsx):

| Primitif | Fungsi |
|---|---|
| `EASE_OUT` / `DUR` | easing `cubic-bezier(0.22, 1, 0.36, 1)`, durasi 150–350ms |
| `AmbientCanvas` | mesh gradient + glow orbs drift GPU |
| `PageTransition` / `Reveal` | fade + slight upward slide (`y: 10 → 0`) antar halaman, stagger kartu |
| `SpecularCard` | pointer-tracking glass highlight pada kartu KPI |
| `NumberCounter` | animated KPI counter (`tabular-nums`) |
| `GlassModal` / `GlassDrawer` | dialog/pop-up & panel kaca tebal dengan scrim + focus hitam |
| `GlassTabs` / `DensitySwitcher` | tab & switcher kepadatan dengan shared `layoutId` glass pill |
| `LivePulseDot` | pulse dot hijau status WhatsApp (Delivered/Active) |
| `AutosaveIndicator` | indikator auto-save E-Rapor (berdenyut → centang hijau) |
| `Pressable` | efek *tactile press* `scale: 0.98` |

`layoutId` dipakai untuk indikator pill aktif Sidebar (`nav-active-pill`), tab E-Rapor (`erapor-tabs-pill`), dan density switcher (`erapor-density-pill`, `datatable-density-pill`). `prefers-reduced-motion` dimatikan otomatis lewat `useReducedMotion`.

## Tech Stack

- **Frontend**: Inertia v3 + React 19 + TypeScript, Tailwind CSS v4, Lucide Icons, Framer Motion, Vite Plus
- **Backend**: Laravel for Go v0.7.0 (Go), REST API + Inertia page
- **Database**: PostgreSQL + JSONB (RBAC scope)
- **Realtime/Async**: queue worker untuk WhatsApp Gateway

## Struktur Proyek

```
bootstrap/app.go              wiring middleware, Inertia share props (auth, abilities, menu)
routes/web.go, routes/api.go  halaman & endpoint REST
handlers/<resource>/          handler lean per resource (dashboard, erapor, finance, smk, ...)
actions/                      domain actions (onboarding, promote, transition rapor, finance/wa)
models/                       model + enum + RoleLabels/RoleLabelsFor adaptif per jenjang
policies/                     ability per peran (legacy)
rbac/                         catalog.go · guard.go · jenjang.go · menu.go · middleware.go · errors.go
tenancy/                      ResolveUnit, RequireUnit, GuestOnboarding
support/                      flags jenjang, normalisasi phone, masking, dashsummary
database/migrations/          skema forward-only (termasuk 0001_01_01_000019_create_rbac_tables)
database/seeders/             seed demo + seedRBAC (15 peran kanonik, permission catalog, assignment)
resources/css/app.css         DESIGN TOKENS Glassmorphism (light/dark) + utility .sims-*
resources/js/components/      Glass.tsx (motion primitives), ui.tsx, DataTable.tsx,
                              DashboardWidgets.tsx, CommandPalette.tsx
resources/js/layouts/         AppLayout.tsx (AmbientCanvas + glass sidebar + PageTransition)
resources/js/pages/           Dashboard, MasterData, Spmb, Kesiswaan, Erapor, Finance,
                              Whatsapp, Smk, Auth, Onboarding, Error
resources/js/types/sims.ts    tipe shared props (AuthUser, AbilityMap, MenuItem, ...)
docs/SIMS.md                  arsitektur, ERD, daftar endpoint
docs/rbac-matrix.md           matriks permission + mapping peran adaptif per jenjang
docs/rbac-schema.sql          skema SQL RBAC/ABAC + padanan Prisma
database/rbac_seed.json       seed uji 15 jabatan + perangkapan tugas
tests/feature/                feature test (onboarding, SPMB, state machine, RBAC, jenjang)
```

## Instalasi & Menjalankan (Windows / PowerShell)

**Prasyarat:** Go ≥ 1.27, Node.js ≥ 22.18, PostgreSQL 17.

```powershell
# 1) Dependensi frontend
npm install

# 2) Konfigurasi .env (DB PostgreSQL) — sesuaikan bila perlu
#    DB_CONNECTION=pgsql, DB_HOST=127.0.0.1, DB_DATABASE=sims, DB_USERNAME=..., DB_PASSWORD=...

# 3) Migrasi + seed (akun demo + RBAC)
go run . migrate --seed
#    akun demo: admin@sims.sch.id / password (Super Admin Yayasan)
#    akun peran demo: demo.kepsek@sims.sch.id, demo.guru@sims.sch.id, ... / password

# 4) Build aset & jalankan server
npm run build
go run . serve                 # http://127.0.0.1:8000

# 5) Worker WhatsApp (terminal terpisah)
go run . queue:work
```

Pengembangan penuh: `npm run dev` (server + queue + Vite). Pemeriksaan:

```powershell
npm run types:check   # TypeScript
npm run check         # lint/format (vite-plus)
npm run build         # produksi
go test ./...         # feature test
go vet ./...
```

### Deploy

- Binary dibangun dengan `go build -o storage/framework/app.exe .` lalu `.\storage\framework\app.exe serve --host=127.0.0.1 --port=8100`.
- Portal statis (GitHub Pages) memakai `index.html` di root; backend API diatur lewat `window.SIMS_API_BASE`.
- Masuk dari portal statis: form email + kata sandi → `POST /api/auth/token` (token Bearer diterbitkan backend SIMS sendiri, disimpan di `localStorage`). Tidak ada handshake `/connect` atau tunnel eksternal.

## Database & API Ringkas

- **Identitas & Akademik**: `school_units`, `users`, `academic_years`, `majors`, `classrooms`, `students`, `teachers`, `subjects`
- **Penerimaan & Rapor**: `spmb_quotas`, `spmb_registrations`, `learning_objectives`, `assessment_scores`, `cocurricular_records`, `report_cards`, `report_card_subjects`
- **Keuangan & Notifikasi**: `invoices`, `payments`, `wa_gateway_configs`, `wa_message_templates`, `wa_message_logs`
- **RBAC/ABAC**: `roles`, `permissions`, `role_permissions`, `user_role_assignments` (scope JSONB, SK, masa berlaku), `audit_logs`, `otp_verifications`

Endpoint utama (detail: [`docs/SIMS.md`](docs/SIMS.md)): `/api/me`, `/api/units`, `/api/dashboard`, `/api/master-data`, `/api/spmb`, `/api/kesiswaan`, `/api/erapor`, `/api/finance`, `/api/whatsapp`, `/api/smk`, `/api/webhooks/whatsapp/{unit}`.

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