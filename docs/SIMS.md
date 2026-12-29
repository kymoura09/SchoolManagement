# SIMS — Sistem Informasi Manajemen Sekolah (Laravel for Go)

Aplikasi multi-unit (SD/SMP/SMA/SMK) berbasis Laravel for Go + Inertia v3 + React + TypeScript + Tailwind, PostgreSQL.
Setiap unit diisolasi berdasarkan **NPSN** (tenant).

## 1. Skema Database Relasional

Semua tabel tenant memiliki `unit_id` → `school_units.id` (isolasi per NPSN).

```mermaid
erDiagram
    school_units ||--o{ users : "unit_id"
    school_units ||--o{ academic_years : "unit_id"
    school_units ||--o{ majors : "unit_id"
    school_units ||--o{ classrooms : "unit_id"
    school_units ||--o{ subjects : "unit_id"
    school_units ||--o{ teachers : "unit_id"
    school_units ||--o{ students : "unit_id"
    school_units ||--o{ spmb_quotas : "unit_id"
    school_units ||--o{ spmb_registrations : "unit_id"
    school_units ||--o{ report_cards : "unit_id"
    school_units ||--o{ invoices : "unit_id"
    school_units ||--o{ wa_gateway_configs : "unit_id"
    school_units ||--o{ wa_message_templates : "unit_id"
    school_units ||--o{ wa_message_logs : "unit_id"
    school_units ||--o{ pkl_placements : "unit_id"

    academic_years ||--o{ classrooms : "academic_year_id"
    academic_years ||--o{ spmb_quotas : "academic_year_id"
    academic_years ||--o{ spmb_registrations : "academic_year_id"
    majors ||--o{ classrooms : "major_id"
    classrooms ||--o{ students : "classroom_id"
    classrooms ||--o{ attendances : "classroom_id"
    subjects ||--o{ learning_objectives : "subject_id"
    subjects ||--o{ assessment_scores : "subject_id"
    students ||--o{ assessment_scores : "student_id"
    students ||--o{ cocurricular_records : "student_id"
    students ||--o{ report_cards : "student_id"
    students ||--o{ invoices : "student_id"
    learning_objectives ||--o{ assessment_scores : "learning_objective_id"
    report_cards ||--o{ report_card_subjects : "report_card_id"
    subjects ||--o{ report_card_subjects : "subject_id"
    invoices ||--o{ payments : "invoice_id"
```

### Tabel inti

| Tabel | Kolom penting |
| --- | --- |
| `school_units` | `name`, `npsn` **unique**, `jenjang` (SD/SMP/SMA/SMK), `config_flags` (JSONB), `onboarding_completed_at`, timestamps |
| `users` | `unit_id` FK nullable, `role` (super_admin/admin_unit/guru_mapel/wali_kelas/koordinator_kokurikuler/guru_bk/bendahara/murid/orang_tua), `phone` |
| `academic_years` | `unit_id`, `name`, `starts_on`, `ends_on`, `semester`, `is_active` — unique `(unit_id, name)` |
| `majors` | `unit_id`, `code`, `name`, `program_type` (kompetensi_keahlian/peminatan/umum) — nullable secara bisnis untuk SD/SMP |
| `classrooms` | `unit_id`, `academic_year_id`, `major_id` nullable, `name`, `phase`, `grade` |
| `subjects` | `unit_id`, `code`, `name`, `phase`, `hours_per_week` |
| `teachers` | `unit_id`, `user_id` nullable, `name`, `nip`, `position`, `phone` |
| `students` | `unit_id`, `classroom_id` nullable, `name`, `nisn` (UNIQUE per unit), `nipd`, `gender`, `birth_date`, `status` |
| `spmb_quotas` | `unit_id`, `academic_year_id`, `jalur`, `jenjang`, `quota` — unique `(unit_id, academic_year_id, jalur)` |
| `spmb_registrations` | `unit_id`, `academic_year_id`, `registration_number`, `full_name`, `nisn`, `jalur`, `target_grade`, `document_status`, `status`, `announced_at`, `promoted_at` |
| `learning_objectives` | `unit_id`, `subject_id`, `phase`, `code`, `description` |
| `assessment_scores` | `unit_id`, `student_id`, `learning_objective_id`, `subject_id`, `formative`, `summative`, `final_score`, `description` — unique `(student_id, learning_objective_id)` |
| `cocurricular_records` | `unit_id`, `student_id`, `theme`, `project_name`, `dimensions`, `strengths`, `improvement_areas`, `narrative` |
| `extracurricular_records` | `unit_id`, `student_id`, `name`, `predicate`, `description` |
| `report_cards` | `unit_id`, `student_id`, `classroom_id`, `academic_year_id`, `semester`, `homeroom_note`, `status`, `sick_days`, `permission_days`, `absent_days`, timestamps transisi |
| `report_card_subjects` | `report_card_id`, `subject_id`, `final_score`, `description`, `status` |
| `invoices` | `unit_id`, `student_id`, `invoice_number` (unique per unit), `title`, `amount`, `paid_amount`, `due_date`, `status` |
| `payments` | `unit_id`, `invoice_id`, `amount`, `method` (transfer/qris/va/cash), `reference`, `proof_url`, `status`, `verified_at` |
| `wa_gateway_configs` | `unit_id` unique, `provider`, `phone_number_id`, `access_token`, `webhook_verify_token`, `webhook_secret`, `is_active` |
| `wa_message_templates` | `unit_id`, `event_type`, `name`, `language`, `body` — unique `(unit_id, event_type)` |
| `wa_message_logs` | `idempotency_key` **unique**, `unit_id`, `event_type`, `recipient`, `message`, `provider`, `status`, `provider_message_id`, `attempts`, `last_error`, `sent_at`, `delivered_at`, `read_at` |
| `pkl_placements` | `unit_id`, `student_id`, `major_id`, `company_name`, `company_address`, `supervisor_name`, `starts_on`, `ends_on`, `status` |

### Middleware / guard

- `auth.Session[models.User]` — sesi login.
- `tenancy.ResolveUnit` — memuat unit aktif dari sesi / `user.unit_id` (super admin bisa ganti via switcher), lalu mengikat `unit_id` ke `context.Context` (`support.WithActiveUnitID`).
- `tenancy.GuestOnboarding` — bila unit sudah aktif, `/onboarding` dialihkan ke `/dashboard`.
- `tenancy.RequireUnit` — bila belum ada unit aktif, seluruh halaman app dialihkan ke `/onboarding`.

## 2. Struktur Folder (Clean Architecture)

```
bootstrap/app.go           wiring routes, middleware, driver, migration, seeder, jobs, services
routes/web.go              halaman Inertia + form
routes/api.go              REST API + webhook WhatsApp
actions/                   domain actions (onboarding, spmb promote, erapor transition, finance/wa)
handlers/<resource>/       handler per resource (lean, resource-oriented)
models/                    model + enum + ConfigFlags
policies/                  ability per peran
services/                  WhatsAppGatewayAdapter + implementasi Official/Unofficial
jobs/                      SendWhatsAppMessage (idempotency, backoff, retry)
support/                   flags jenjang, normalisasi/masking nomor, HMAC signature, narasi rapor
tenancy/                   middleware tenant & onboarding guard
database/migrations/       skema forward-only
resources/js/pages/        halaman Inertia React (Auth, Onboarding, Dashboard, MasterData, Spmb, Kesiswaan, Erapor, Finance, WhatsApp, Smk)
resources/js/layouts/      AppLayout (sidebar Dark Slate #1e293b, aksen Emerald #2e7d32, gold #f2b705)
resources/js/components/   UI primitives (Card, Stat, Field, Button, Badge, Flash)
tests/feature/             feature test
docs/SIMS.md               dokumentasi ini
```

## 3. Endpoint API Utama

### REST (routes/api.go, prefix `/api`)

| Method | Path | Handler | Catatan |
| --- | --- | --- | --- |
| POST | `/api/onboarding/school` | `api.OnboardSchool` | body `{name, jenjang, npsn}`; validasi NPSN 8 digit unik (string) |
| POST | `/api/spmb/registrations/{registration}/promote` | `api.PromoteRegistration` | body `{classroom_id}`; butuh `document_status=verified` |
| POST | `/api/erapor/reports/{report}/transition` | `api.TransitionReportCard` | body `{action: submit\|verify\|lock\|publish}` |
| POST | `/api/finance/invoices/{invoice}/notify` | `api.NotifyInvoice` | antre WhatsApp `spp:{unit}:{invoice}:invoice_due_soon` |
| GET | `/api/whatsapp/logs?unit_id=` | `api.WhatsAppLogs` | nomor ter-masking |
| POST | `/api/webhooks/whatsapp/{unit}` | `api.WhatsAppWebhook` | verifikasi HMAC `X-Hub-Signature-256` / `X-Signature`, status `queued\|sent\|delivered\|read\|failed` |
| GET | `/api/version` | `routes.version` | versi framework |
| GET | `/api/me` | `api.Me` | user aktif (Bearer token) |
| GET | `/api/units` | `api.Units` | daftar unit untuk switcher |
| POST | `/api/units/{unit}/switch` | `api.SwitchUnit` | set unit aktif |
| GET | `/api/dashboard`, `/api/master-data`, `/api/spmb`, `/api/kesiswaan`, `/api/erapor`, `/api/finance`, `/api/whatsapp`, `/api/smk` | handler `handlers/api` | data JSON untuk SPA GitHub Pages |
| POST | `/api/master-data/{years,majors,classrooms,subjects,teachers,students}` | `handlers/api` | mutasi master data |
| POST | `/api/spmb/{quotas,registrations}`, `/api/spmb/registrations/{id}/{verify,promote}` | `handlers/api` | kuota, pendaftaran, verifikasi, promote |
| POST | `/api/kesiswaan/{attendances,journals}` | `handlers/api` | presensi & jurnal KBM |
| POST | `/api/erapor/{objectives,scores}`, `/api/erapor/reports/{id}/transition` | `handlers/api` | nilai & state machine rapor |
| POST | `/api/finance/{invoices/generate,payments}`, `/api/finance/payments/{id}/verify` | `handlers/api` | tagihan massal, pembayaran, verifikasi |
| POST | `/api/whatsapp/{config,logs/resend}` | `handlers/api` | gateway & resend log |
| POST | `/api/smk/placements` | `handlers/api` | penempatan PKL (hanya SMK) |

Autentikasi API memakai **Bearer token** (`Authorization: Bearer sims-...`) yang diterbitkan backend SIMS lewat `POST /api/auth/token` (email + kata sandi). Token memakai personal access tokens (`m.Tokens = true`); reset password menaikkan `token_version` dan mencabut token lama (`auth.RevokeAllTokens`). Header opsional `X-Unit-Id` menentukan unit aktif; super admin otomatis memakai unit pertama. CORS/origin diatur lewat env `APP_ORIGIN` / `ALLOWED_ORIGINS` (tanpa hardcode host tunnel).

### GitHub Pages (SPA statis)

- `index.html` di root repo = portal SPA statis yang menyajikan seluruh modul (Dashboard, Master Data, SPMB, Kesiswaan, E-Rapor, Keuangan, WhatsApp, SMK) dengan styling Dark Slate / Emerald / Gold.
- Login: form email + kata sandi di portal → `POST /api/auth/token` di backend → token Bearer disimpan di `localStorage` (tidak ada `/connect`, tanpa open redirect).
- Backend API (tunnel publik) dikonfigurasi lewat `window.SIMS_API_BASE` di `index.html`.
- Hasil verifikasi: portal memuat SPA, alur login → token → Dashboard menampilkan data unit tanpa console error.

### Web (Inertia + form)

`/login`, `/logout`, `/onboarding`, `/units/{unit}/switch`, `/dashboard`,
`/master-data` (+ POST `years|majors|classrooms|subjects|teachers|students`),
`/spmb` (+ POST `quotas|registrations`, `registrations/{id}/verify|promote`),
`/kesiswaan` (+ POST `attendances|journals`),
`/erapor` (+ POST `objectives|scores`, `reports/{id}/transition`),
`/finance` (+ POST `invoices/generate|payments`, `payments/{id}/verify`),
`/whatsapp` (+ POST `config`, `logs/resend`),
`/smk` (+ POST `placements`, hanya aktif bila `pkl_enabled`).

## 4. Aturan Onboarding Otomatis

| Jenjang | Fase | Jurusan | PKL/BKK | Peminatan | SPMB tanpa calistung |
| --- | --- | --- | --- | --- | --- |
| SD | A–C | ✗ | ✗ | ✗ | ✓ |
| SMP | D | ✗ | ✗ | ✗ | ✗ |
| SMA | E–F | ✗ | ✗ | ✓ | ✗ |
| SMK | E–F | ✓ | ✓ | ✓ | ✗ |

Onboarding membuat `school_units`, menetapkan founder sebagai `admin_unit`, membuat tahun ajaran aktif, dan menanam 5 template WhatsApp default. `npsn` dan `jenjang` terkunci di UI (perubahan hanya lewat verifikasi admin yayasan).

## 5. WhatsApp Gateway

- Kontrak provider-agnostic: `services.WhatsAppGatewayAdapter` (`Send`).
- `OfficialCloudAPIAdapter` (default) dan `UnofficialGatewayAdapter` (testing).
- Pengiriman melalui job `jobs.SendWhatsAppMessage` dengan `IdempotencyKey` unik (`spp:{unit_id}:{invoice_id}:{event_type}`), `Tries=5`, backoff eksponensial `1m, 5m, 15m, 30m`.
- `wa_message_logs` menyimpan status; webhook memperbarui `sent_at / delivered_at / read_at`.
- Nomor dinormalisasi ke `628...` (`support.NormalizePhone`) dan di-masking di UI (`support.MaskPhone`).

## 6. Menjalankan

```powershell
# prasyarat: Go >= 1.27, Node >= 22.18, PostgreSQL 17
npm install
npm run build
go run . migrate --seed          # akun demo: admin@sims.sch.id / password
go run . serve                   # http://127.0.0.1:8000
go run . queue:work              # worker WhatsApp (terminal terpisah)
```

Development lengkap: `npm run dev` (server + queue worker + Vite).
