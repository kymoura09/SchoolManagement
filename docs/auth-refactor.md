# SIMS — Refactor Autentikasi, Registrasi Sekolah & Kebijakan Akun

Dokumen ini mencatat refactor autentikasi/onboarding SIMS: pencabutan total
handshake token berbasis tunnel Cloudflare, registrasi sekolah atomik gaya
Dapodik, kebijakan 3 tier akun (tanpa akun siswa/orang tua), dan gating per
jenjang.

## 1. Pencabutan Token / Connect Cloudflare

Dihapus total dari kode & konfigurasi:

| Artefak lama | Status |
|---|---|
| `handlers/connect/` (`GET/POST /connect`, `return_to` + `isAllowedReturn`) | **dihapus** |
| `resources/js/pages/Auth/Connect.tsx` | **dihapus** |
| `index.html` / `site/index.html` — `trycloudflare.com`, `CONNECT_URL`, `#token=` fragment, tempel token manual | **dihapus** |
| Hardcode `AllowedOrigins: []{"https://kymoura09.github.io"}` di `bootstrap/app.go` | **diganti env** |
| `tests/feature/token_test.go` (uji `/connect`) | **dihapus** |

Pengganti:
- **Token diterbitkan backend SIMS sendiri**: `POST /api/auth/token`
  (`handlers/api/auth_token.go`) menerima `{email, password}`, memvalidasi
  kredensial, lalu `auth.CreateToken` (prefix `sims-`). Tidak ada origin pihak
  ketiga, tidak ada redirect eksternal, tidak ada open redirect.
- **Origin dari environment**: `support/origins.go` membaca `ALLOWED_ORIGINS`
  (comma-separated), `APP_ORIGIN`, `APP_URL`. `bootstrap/app.go` hanya memasang
  `HandleCORS` bila daftar origin tidak kosong.
- **Cookie/sesi**: `tenancy.CheckTokenVersion` middleware memverifikasi
  `users.token_version` sesi terhadap DB; bila beda (reset password/rotasi),
  sesi diarahkan ke `/login`. `tenancy.StampTokenVersion` menyimpan versi saat
  login. Cookie sesi bernama `sims_session` (`SESSION_COOKIE=sims_session`,
  `SESSION_HTTP_ONLY=true`); sesi tidak valid (tokenVersion mismatch / nonaktif)
  diblokir di `/dashboard` dan `/pengaturan`.

### 1.1 Paksa Ganti Password (`mustChangePass`)

- `tenancy.MustChangePasswordRedirect` pada grup `app` mengarahkan user yang
  login dengan `must_change_password=true` ke `/ganti-password` untuk `GET`,
  dan `403` untuk mutasi.
- `POST /api/auth/change-password` (Bearer/sesi) dan `POST /ganti-password`
  (Inertia): validasi password lama, update hash, set `must_change_password =
  false`, increment `token_version`, lalu `StampTokenVersion` menerbitkan ulang
  sesi (cookie `sims_session` tetap valid untuk perangkat ini).

`.env.example`:

```env
APP_ORIGIN=http://localhost:8000
ALLOWED_ORIGINS=http://localhost:8000
SESSION_SAME_SITE=lax
SESSION_SECURE=false
```

Untuk reverse proxy/tunnel saat pengembangan, cukup isi `APP_ORIGIN` dan
`ALLOWED_ORIGINS` dengan origin proxy tersebut — **tidak ada URL tunnel di kode**.

## 2. Registrasi Sekolah Atomik (Gaya Dapodik)

`POST /api/registrations/school` (publik) — body:

```json
{
  "name": "SMA Negeri 3",
  "jenjang": "SMA",
  "npsn": "03000001",
  "operator_name": "Kepala TU",
  "operator_email": "operator@sekolah.sch.id",
  "admin_password": "rahasia123"
}
```

`actions.RegisterSchool` membungkus semuanya dalam **satu `db.Transaction`**:

1. Tolak NPSN duplikat → `NPSNConflictError` (HTTP **409** `action=login_or_claim`).
2. Terbitkan **Kode Registrasi permanen** `SIMS-<JENJANG>-<NPSN>-<SUFFIX>`
   (`support.RegistrationCode`), simpan di `school_units.registration_code`.
3. Buat unit + `config_flags` sesuai jenjang (`support.FlagsFor`).
4. Buat akun **operator utama** (`ktu_operator`) dengan `unit_id` unit tersebut,
   password ter-hash (bcrypt), `must_change_password=false`, `is_active=true`.
5. Assign role `operator_unit` (scope kosong = seluruh unit) + SK otomatis.
6. Buat tahun ajaran aktif + template WhatsApp.
7. Tulis `audit_logs` (`module=onboarding`, `entity=school_unit`).

Respons `201`: `{ unit, registration_code, operator }`.

Form web `/onboarding` (publik) memakai jalur yang sama: bila belum login,
`actions.RegisterSchool` membuat operator lalu `auth.Login` menandatangani
sesi; flash `registration_code` memunculkan modal kode permanen di UI.

## 3. Kebijakan Akun — Hanya Yayasan, Operator & Guru

- **Tidak ada** self-signup/portal/kredensial siswa atau wali. `actions.IsStaffRole`
  menolak role `murid` dan `orang_tua` (HTTP 403). Tidak ada tabel auth siswa.
- **3 tier**:
  1. `yayasan` (`super_admin_yayasan`) — lintas NPSN, pemantauan unit, reset darurat.
  2. `operator` (`ktu_operator`/`operator_unit`) — kelola akun staf dalam unitnya,
     assign/revoke jabatan + scope, reset password tanpa OTP.
  3. `guru` — login dari akun buatan operator; hak mengikuti jabatan aktif.
- Reset password operator: `POST /api/users/{user}/reset-password` →
  `actions.ResetPassword` (cek unit sama, tolak lintas NPSN `ErrCrossUnit`,
  bump `token_version`, `auth.RevokeAllTokens`, `must_change_password=true`,
  tulis `password_reset_logs` + `audit_logs`).
- `/login` tanpa lupa password mandiri → instruksi hubungi Operator Sekolah.

## 4. Gating Modul & Jabatan per Jenjang

`rbac.ModuleEnabled` / `rbac.RolesForJenjang` / `rbac.TransitionModeFor`:

| Jenjang | Fase | Jabatan khas | Modul |
|---|---|---|---|
| SD | A–C | `guru_kelas` (mapel+wali+kokurikuler) | `pkl_bkk` & jurusan tersembunyi; E-Rapor `direct_class_teacher`; SPMB kelas 1 tanpa calistung |
| SMP | D | `guru_mapel`, `wali_kelas`, `koordinator_kokurikuler`, `guru_bk` | `pkl_bkk` & jurusan tersembunyi |
| SMA | E–F | + peminatan/mapel pilihan, `guru_bk` | `pkl_bkk` tersembunyi |
| SMK | E–F | `humas_pkl_lead`, `kepala_lab_perpus` (bengkel/TEFA/UKK) | aktif penuh |

## 5. Checklist Pengujian (otomatis, `go test ./...`)

- `TestRegistrationCreatesOperatorAndCodeAtomically` — 201, kode terbit, operator
  terikat unit, flag SMA benar, audit tertulis.
- `TestDuplicateNPSNConflictAndNoNewCode` — `NPSNConflictError`, unit tidak
  terduplikasi.
- `TestLoginTokenIssuesBackendToken` — 200 + token `sims-`; kredensial salah 401.
- `TestConnectRouteIsGone` — `/connect` → 404.
- `TestOnboarding*` — registrasi publik SD/SMK, NPSN invalid 422.
- `TestRegistrationCodeIsPermanent`, `TestOperatorResetPasswordWithinUnitAndCrossUnitBlocked`,
  `TestStudentAndParentCannotBeCreatedAsLogin` (dari paket akun).

## 6. Komponen UI Manajemen Pengguna

- `resources/js/components/StaffManagementTable.tsx` � tabel data guru/staf
  (`tabular-nums`, filter peran/jenjang, badge multi-jabatan + cabut, tombol
  **Daftarkan Akun** dan **Reset Password**).
- `resources/js/components/RegisterStaffModal.tsx` � modal glass pendaftaran
  akun staf (menampilkan password sementara + wajib ganti sandi).
- `resources/js/components/ResetPasswordModal.tsx` � modal glass reset password
  operator (tanpa OTP, mencabut sesi lama).
- `resources/js/pages/Users/Index.tsx` � halaman `/users` & `/pengaturan`
  (drawer penugasan multi-jabatan + scope).
- `resources/js/pages/Auth/ChangePassword.tsx` � halaman `/ganti-password`.
- `resources/js/lib/auth.ts` � helper klien (tanpa token eksternal; sesi
  HttpOnly dari backend).
