
# SIMS — Registrasi Sekolah, Akun 3-Tier & Reset Password Operator

Spesifikasi implementasi model operasional **gaya Dapodik** untuk SIMS multi-unit
(SD/SMP/SMA/SMK). Tidak ada akun siswa atau orang tua; hanya **3 tier akun
sistem**: `yayasan`, `operator`, `guru`.

## 1. Skema Database

### Tabel inti (PostgreSQL)

```sql
-- Unit sekolah (tenant per NPSN) + Kode Registrasi permanen
CREATE TABLE school_units (
    id                    BIGSERIAL PRIMARY KEY,
    name                  VARCHAR(160) NOT NULL,
    npsn                  CHAR(8)      NOT NULL UNIQUE,
    jenjang               VARCHAR(3)   NOT NULL CHECK (jenjang IN ('SD','SMP','SMA','SMK')),
    config_flags          JSONB        NOT NULL DEFAULT '{}',
    registration_code     VARCHAR(40)  UNIQUE,          -- SIMS-<JENJANG>-<NPSN>-<SUFFIX>
    transition_mode       VARCHAR(24)  NOT NULL DEFAULT 'two_step',
    onboarding_completed_at TIMESTAMPTZ,
    created_at            TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at            TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Akun sistem (staf/guru/operator/yayasan). TIDAK ADA akun murid/orang tua.
CREATE TABLE users (
    id                   BIGSERIAL PRIMARY KEY,
    unit_id              BIGINT REFERENCES school_units(id) ON DELETE SET NULL,
    name                 VARCHAR(160) NOT NULL,
    email                VARCHAR(160) NOT NULL UNIQUE,
    phone                VARCHAR(32),
    password             VARCHAR(255) NOT NULL,        -- bcrypt/argon2id
    role                 VARCHAR(64)  NOT NULL DEFAULT 'operator_unit',
    token_version        INTEGER      NOT NULL DEFAULT 1,  -- bump => cabut sesi/token lama
    must_change_password BOOLEAN      NOT NULL DEFAULT FALSE,
    is_active            BOOLEAN      NOT NULL DEFAULT TRUE,
    account_scope        VARCHAR(24)  NOT NULL DEFAULT 'system',
    password_changed_at  TIMESTAMPTZ,
    last_login_at        TIMESTAMPTZ,
    remember_token       VARCHAR(100),
    email_verified_at    TIMESTAMPTZ,
    created_at           TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Penugasan multi-jabatan + scope (ABAC) + masa berlaku SK/TA
CREATE TABLE user_role_assignments (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role_id          BIGINT NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
    unit_id          BIGINT NOT NULL REFERENCES school_units(id) ON DELETE CASCADE,
    scope_json       JSONB  NOT NULL DEFAULT '{}',     -- {academic_year_id,rombel_id,major_id,mapel_id,student_id}
    sk_number        VARCHAR(120),
    academic_year_id BIGINT REFERENCES academic_years(id) ON DELETE SET NULL,
    valid_from       DATE,
    valid_until      DATE,
    is_active        BOOLEAN NOT NULL DEFAULT TRUE,
    assigned_by      BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, role_id, unit_id, academic_year_id)
);
CREATE INDEX ura_user_unit_active_idx ON user_role_assignments (user_id, unit_id, is_active);
CREATE INDEX ura_scope_gin_idx ON user_role_assignments USING GIN (scope_json);

-- Jejak reset password oleh operator (tanpa email/SMS OTP)
CREATE TABLE password_reset_logs (
    id                   BIGSERIAL PRIMARY KEY,
    unit_id              BIGINT REFERENCES school_units(id) ON DELETE SET NULL,
    target_user_id       BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    actor_user_id        BIGINT REFERENCES users(id) ON DELETE SET NULL,
    actor_role           VARCHAR(64),
    mode                 VARCHAR(32) NOT NULL DEFAULT 'operator_temporary',
    must_change_password BOOLEAN NOT NULL DEFAULT TRUE,
    token_version        INTEGER NOT NULL DEFAULT 1,
    reason               VARCHAR(255),
    ip_address           INET,
    created_at           TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Audit log seluruh aksi sensitif
CREATE TABLE audit_logs (
    id              BIGSERIAL PRIMARY KEY,
    unit_id         BIGINT REFERENCES school_units(id) ON DELETE SET NULL,
    user_id         BIGINT REFERENCES users(id) ON DELETE SET NULL,
    role_code       VARCHAR(64),
    actor_role_code VARCHAR(64),
    action          VARCHAR(24) NOT NULL,
    module          VARCHAR(64) NOT NULL,
    entity_type     VARCHAR(80) NOT NULL,
    entity_id       BIGINT,
    summary         TEXT,
    before_json     JSONB NOT NULL DEFAULT '{}',
    after_json      JSONB NOT NULL DEFAULT '{}',
    ip_address      INET,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX audit_logs_unit_module_created_idx ON audit_logs (unit_id, module, created_at DESC);
```

> **Catatan:** tidak ada tabel `students_login`, `guardians`, `parent_accounts`,
> `student_credentials`, maupun endpoint self-signup siswa/wali. `students` hanya
> entitas data (untuk E-Rapor, SPMB, presensi, tagihan SPP/WA).

### Padanan Prisma

```prisma
model SchoolUnit {
  id               BigInt   @id @default(autoincrement())
  name             String
  npsn             String   @unique @db.Char(8)
  jenjang          String
  configFlags      Json     @default("{}") @map("config_flags")
  registrationCode String?  @unique @map("registration_code")
  transitionMode   String   @default("two_step") @map("transition_mode")
  onboardingCompletedAt DateTime? @map("onboarding_completed_at")
  users            User[]
  assignments      UserRoleAssignment[]
  @@map("school_units")
}

model User {
  id                 BigInt   @id @default(autoincrement())
  unitId             BigInt?  @map("unit_id")
  name               String
  email              String   @unique
  phone              String?
  password           String
  role               String   @default("operator_unit")
  tokenVersion       Int      @default(1) @map("token_version")
  mustChangePassword Boolean  @default(false) @map("must_change_password")
  isActive           Boolean  @default(true) @map("is_active")
  accountScope       String   @default("system") @map("account_scope")
  passwordChangedAt  DateTime? @map("password_changed_at")
  lastLoginAt        DateTime? @map("last_login_at")
  assignments        UserRoleAssignment[]
  @@map("users")
}

model UserRoleAssignment {
  id             BigInt   @id @default(autoincrement())
  userId         BigInt   @map("user_id")
  roleId         BigInt   @map("role_id")
  unitId         BigInt   @map("unit_id")
  scopeJson      Json     @default("{}") @map("scope_json")
  skNumber       String?  @map("sk_number")
  academicYearId BigInt?  @map("academic_year_id")
  validFrom      DateTime? @map("valid_from")
  validUntil     DateTime? @map("valid_until")
  isActive       Boolean  @default(true) @map("is_active")
  assignedBy     BigInt?  @map("assigned_by")
  @@unique([userId, roleId, unitId, academicYearId])
  @@map("user_role_assignments")
}

model PasswordResetLog {
  id                 BigInt   @id @default(autoincrement())
  unitId             BigInt?  @map("unit_id")
  targetUserId       BigInt   @map("target_user_id")
  actorUserId        BigInt?  @map("actor_user_id")
  actorRole          String?  @map("actor_role")
  mode               String   @default("operator_temporary")
  mustChangePassword Boolean  @default(true) @map("must_change_password")
  tokenVersion       Int      @default(1) @map("token_version")
  reason             String?
  ipAddress          String?  @map("ip_address")
  @@index([unitId, targetUserId])
  @@map("password_reset_logs")
}

model AuditLog {
  id            BigInt   @id @default(autoincrement())
  unitId        BigInt?  @map("unit_id")
  userId        BigInt?  @map("user_id")
  roleCode      String?  @map("role_code")
  actorRoleCode String?  @map("actor_role_code")
  action        String
  module        String
  entityType    String   @map("entity_type")
  entityId      BigInt?  @map("entity_id")
  summary       String?
  beforeJson    Json     @default("{}") @map("before_json")
  afterJson     Json     @default("{}") @map("after_json")
  @@index([unitId, module, createdAt])
  @@map("audit_logs")
}
```

Migrasi Go terkait: `database/migrations/0001_01_01_000020_add_account_pack.go`
(kolom `registration_code`, `transition_mode`, kolom akun `users`,
`password_reset_logs`, `audit_logs.actor_role_code`).

## 2. Kode Registrasi Permanen

Format: **`SIMS-<JENJANG>-<NPSN>-<SUFFIX>`**, contoh `SIMS-SMK-00000001-A1B2C3`.

- Dibuat di `actions.OnboardSchool` lewat `support.RegistrationCode(jenjang, npsn, now)`.
- Disimpan di `school_units.registration_code` (unique) dan **tidak berubah antar
  tahun ajaran** (reuse: `support.RegistrationCodeForUnit`).
- Dikirim ke UI lewat flash `registration_code` → modal glass "Kode Registrasi
  Permanen" dengan tombol salin.
- Tercatat di `audit_logs` (`module=onboarding`, `entity=school_unit`).

## 3. Kontrak API

Autentikasi: sesi web (Inertia) atau Bearer token (`Authorization: Bearer sims-…`)
untuk endpoint `/api/*`. Semua endpoint unit memakai unit aktif (`X-Unit-Id` /
sesi) dan guard RBAC.

### 3.1 Registrasi Sekolah (gaya Dapodik)

`POST /api/onboarding/school` — body:

```json
{ "name": "SMK Negeri 1", "jenjang": "SMK", "npsn": "00000001", "admin_password": "rahasia123" }
```

| Status | Respons |
|---|---|
| `201` | `{ "id": 7, "name": "...", "npsn": "00000001", "jenjang": "SMK", "registration_code": "SIMS-SMK-00000001-A1B2C3", ... }` |
| `409` | `{ "message": "NPSN sudah terdaftar. Silakan masuk atau klaim unit yang ada.", "npsn": "00000001", "action": "login_or_claim", "redirect_to": "/login" }` |
| `422` | validasi (NPSN bukan 8 digit, password < 8, dll) |

Aturan:
- NPSN 8 digit unik; duplikat → **409** dan arahkan ke login/klaim (tidak membuat kode baru).
- `admin_password` wajib ≥ 8 karakter, di-hash (`hash.Make`, bcrypt) dan disimpan.
- Gating modul jenjang otomatis (`support.FlagsFor`): SD/SMP tanpa jurusan/PKL/BKK,
  SMK aktif semua.
- Web form: `POST /onboarding` (Inertia), flash `registration_code`, redirect `/dashboard`.

### 3.2 Manajemen Akun Staf (operator / yayasan)

| Method & Path | Deskripsi | Guard |
|---|---|---|
| `GET /api/users` | Daftar akun staf unit aktif | `master_data.read` |
| `POST /api/users` | Buat akun guru/staf (password sementara + `must_change_password=true`) | `master_data.create` |
| `POST /api/users/roles/assign` | Assign multi-jabatan + scope + SK | `master_data.update` |
| `POST /api/users/roles/{assignment}/revoke` | Cabut jabatan (soft, `is_active=false`) | `master_data.update` |
| `POST /api/users/{user}/reset-password` | Reset password operator | `master_data.update` |

`POST /api/users` body: `{ name, email, phone?, role }`. Respons `201`:
`{ user, temporary_password, must_change_password: true }`.
**Role `murid`/`orang_tua` ditolak** (`403 ErrNotStaffRole`).

`POST /api/users/roles/assign` body:
`{ user_id, role, rombel_id?, mapel_id?, major_id?, sk_number? }`.
Multi-role = panggil berulang; scope disimpan di `scope_json`; masa berlaku SK
default 1 tahun ajaran.

Web (Inertia) ekuivalen: `GET /users`, `POST /users`,
`POST /users/roles/assign`, `POST /users/roles/{assignment}/revoke`,
`POST /users/{user}/reset-password` → flash `temporary_password` + `toast`.

### 3.3 Reset Password Operator (tanpa email/SMS OTP)

`POST /api/users/{user}/reset-password`

Aturan keamanan (`actions.ResetPassword`):
1. `actor.unitId === target.unitId` (kecuali `super_admin_yayasan`) — lintas NPSN
   → `403 ErrCrossUnit`.
2. Hanya `operator_unit`, `kepala_sekolah`, atau `super_admin_yayasan`
   (`canManageUnitAccounts`).
3. Buat password sementara (`Sims-<hex>!`), simpan hash.
4. Naikkan `token_version` + panggil `auth.RevokeAllTokens` → sesi/token lama dicabut.
5. Set `must_change_password = true`.
6. Tulis `password_reset_logs` + `audit_logs`.

Respons: `{ temporary_password, must_change_password: true, session_revoked: true }`.

Di `/login`: **tidak ada alur lupa password mandiri**. UI menampilkan instruksi
menghubungi Operator Sekolah. Login dengan `must_change_password=true` diarahkan
ke `/change-password` (`POST /change-password` untuk rotasi sandi sendiri).

### 3.4 Gating Modul & Menu per Jenjang

`rbac.RolesForJenjang(unit)` dan `rbac.ModuleEnabled`:

| Jenjang | Jabatan khas | Modul tersembunyi |
|---|---|---|
| SD | `guru_kelas` (mapel + wali kelas + kokurikuler) | `pkl_bkk`, jurusan |
| SMP | `guru_mapel`, `wali_kelas`, `koordinator_kokurikuler`, `guru_bk` | `pkl_bkk`, jurusan |
| SMA | + peminatan/mapel pilihan, `guru_bk` | `pkl_bkk` |
| SMK | `humas_pkl_lead`, `kepala_lab_perpus` (bengkel/TEFA/UKK) | — (aktif penuh) |

Menu sidebar (`rbac.MenuFor`) memuat `/users` hanya untuk role yang punya
`master_data.update` (operator, kepala sekolah, yayasan). E-Rapor SD memakai
mode `direct_class_teacher` (`Draft → Verified → Locked`).

## 4. Middleware & Helper RBAC

- `rbac.Guard(r, unit, module, action, scope)` — cek permission + scope + jenjang.
- `actions.IsStaffRole(role)` — tolak `murid`/`orang_tua` sebagai akun login.
- `actions.canManageUnitAccounts(actor, unit)` — tier operator/yayasan.
- `actions.sameUnit(actor, unit, target)` — isolasi NPSN (yayasan dikecualikan).
- `models.ResolveRole` — alias peran (`waka_kurikulum` → `kurikulum_lead`, dst).

## 5. UI Inti (React + Tailwind + Framer Motion)

| Komponen | Lokasi | Isi |
|---|---|---|
| Form Registrasi Sekolah | `resources/js/pages/Onboarding/Setup.tsx` | Nama, Jenjang, NPSN, **Password Admin + konfirmasi**, live preview profil jenjang, modal glass **Kode Registrasi Permanen** dengan tombol salin |
| Panel Manajemen Guru & Penugasan | `resources/js/pages/Users/Index.tsx` | Tabel akun staf (glass table), pencarian + filter jabatan sesuai jenjang, modal **Tambah Akun Staf**, **drawer** penugasan multi-jabatan + scope (`rombel_id`, `mapel_id`, `major_id` khusus SMK, `sk_number`), tombol cabut jabatan |
| Modal Reset Password Operator | `resources/js/pages/Users/Index.tsx` | Konfirmasi reset → tampilkan password sementara + peringatan wajib ganti sandi |
| Login tanpa lupa password | `resources/js/pages/Auth/Login.tsx` | Instruksi hubungi Operator Sekolah, tegas tidak ada akun murid/orang tua |
| Ganti Sandi Wajib | `resources/js/pages/Auth/ChangePassword.tsx` | Rotasi sandi saat `must_change_password` |

## 6. Checklist Pengujian

### Registrasi & kode permanen
- [x] Onboarding SD/SMP/SMA/SMK membuat unit + `registration_code` `SIMS-<J>-<NPSN>-<SUFFIX>`.
- [x] Kode sama dipakai ulang antar tahun ajaran (`RegistrationCodeForUnit`).
- [x] NPSN duplikat → `409` + `action=login_or_claim` + `redirect_to=/login` (tanpa kode baru).
- [x] Password admin wajib ≥ 8 dan tersimpan ter-hash.
- [x] Audit log registrasi tercatat.

### Akun 3-tier & tanpa akun siswa/orang tua
- [x] Operator membuat akun guru → password sementara + `must_change_password=true`.
- [x] Role `murid`/`orang_tua` ditolak (`ErrNotStaffRole`).
- [x] Operator unit lain tidak dapat reset lintas NPSN (`ErrCrossUnit`, 403).
- [x] Yayasan (`super_admin_yayasan`) boleh lintas unit.
- [x] Reset password menaikkan `token_version`, mencabut token, menulis `password_reset_logs` + `audit_logs`.
- [x] Login dengan `must_change_password` diarahkan ke `/change-password`.

### RBAC & jenjang
- [x] `guru_kelas` SD memegang mapel + wali kelas + kokurikuler.
- [x] `pkl_bkk` & jurusan tersembunyi untuk SD/SMP/SMA; aktif di SMK.
- [x] E-Rapor SD `direct_class_teacher`; SMP/SMA/SMK `two_step`.
- [x] Menu `/users` hanya muncul untuk role dengan `master_data.update`.

### UI (browser QA)
- [x] `/users` menampilkan tabel akun staf, modal Tambah Akun Staf (glass), 0 console error.
- [x] `/login` menampilkan catatan "hubungi Operator Sekolah".
- [x] `/onboarding` memiliki field password admin + modal kode registrasi permanen.
