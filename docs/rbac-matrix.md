# Matriks Permission RBAC + ABAC — SIMS (SD / SMP / SMA / SMK)

Sumber kebenaran di kode: `rbac/catalog.go` (`Catalog`), dibaca oleh guard
(`rbac/guard.go`), seeder (`database/seeders/rbac.go`), dan props sidebar
(`rbac/menu.go`).

**Aksi:** `C` = Create · `R` = Read · `U` = Update · `D` = Delete · `A` = Approve · `L` = Lock/Unlock · `E` = Export

Semua izin selalu dibatasi **scope** (`unit_id` = NPSN, opsional `academic_year_id`,
`rombel_id`, `major_id`, `mapel_id`, `student_id`) dan **gate jenjang**:

- `pkl_bkk` → hanya aktif bila `unit.jenjang = SMK`.
- `spmb` dengan tes calistung → diblokir untuk kelas 1 SD.
- Satu user boleh memegang beberapa assignment sekaligus (union of permissions).

## 2b. Mapping Peran Adaptif per Jenjang & Alias Label (Wajib)

**Prinsip:** `role_code` di database tetap konsisten lintas jenjang, tetapi **label
serta visibilitas modul** dirender sesuai `unit.jenjang`.

### 2b.1 Kode Peran Kanonik & Alias DB

| Kode DB (`role_code`) | Alias yang diterima | Peran fungsional |
|---|---|---|
| `super_admin_yayasan` | `super_admin` | Super Admin Yayasan (multi-unit) |
| `kepala_sekolah` | — | Kepala Sekolah / Koordinator Fase (SD) |
| `kurikulum_lead` | `waka_kurikulum` | Waka Kurikulum |
| `kesiswaan_lead` | `waka_kesiswaan` | Waka Kesiswaan |
| `sarpras_lead` | `waka_sarpras` | Waka Sarpras |
| `humas_pkl_lead` | `waka_humas` | Waka Humas & HUBIN / PKL / BKK |
| `operator_unit` | `ktu_operator`, `admin_unit` | Kepala TU / Operator Unit |
| `bendahara` | — | Bendahara / Keuangan SPP |
| `wali_kelas` | — | Wali Kelas |
| `guru_mapel` | — | Guru Mata Pelajaran |
| `guru_kelas` | — | Guru Kelas SD (gabungan guru_mapel + wali_kelas + input kokurikuler) |
| `koordinator_kokurikuler` | `koordinator` | Koordinator Kokurikuler / Projek |
| `guru_bk` | — | Guru BK |
| `kepala_lab_perpus` | — | Kepala Lab / Bengkel / Perpustakaan |
| `murid` | — | Murid |
| `orang_tua` | — | Orang Tua / Wali Murid |

Setiap alias di-resolve ke kode kanonik saat assignment dimuat, sehingga keduanya
diperlakukan identik oleh guard (`rbac/guard.go`).

### 2b.2 Adaptasi Label & Modul per Jenjang

| Kode peran | SD | SMP | SMA | SMK |
|---|---|---|---|---|
| `kepala_sekolah` | Kepala Sekolah / Koordinator Fase | Kepala Sekolah | Kepala Sekolah | Kepala Sekolah |
| `kurikulum_lead` | *opsional* → fallback Kepsek / Koordinator Fase | Waka Kurikulum | Waka Kurikulum |
| `kesiswaan_lead` | *opsional* → fallback Kepsek | Waka Kesiswaan | Waka Kesiswaan | Waka Kesiswaan |
| `sarpras_lead` | *opsional* → fallback Kepsek | Waka Sarpras | Waka Sarpras |
| `humas_pkl_lead` | *nonaktif (modul pkl_bkk tersembunyi)* | *nonaktif* | Nonaktif — atau label “Koordinator Magang & Riset (opsional)” | Waka Humas & HUBIN / PKL / BKK |
| `operator_unit` | Operator Unit | Operator Unit | Operator Unit | Operator Unit |
| `kepala_lab_perpus` | Kepala Lab / Perpus | Kepala Lab / Perpus | Kepala Lab / Perpus | Kepala Bengkel / Lab / TEFA / UKK & Perpustakaan |
| `guru_kelas` | **Aktif** (gabungan guru_mapel + wali_kelas + kokurikuler) | — | — | — |
| `guru_mapel` | Dihimpun oleh `guru_kelas` | **Aktif** | **Aktif** |
| `wali_kelas` | Dihimpun oleh `guru_kelas` | **Aktif** | **Aktif** |
| `koordinator_kokurikuler` | Aktif (atau dirangkap `guru_kelas`) | **Aktif** | Aktif | Aktif |
| `guru_bk` | Aktif (ringan) | **Aktif** | **Aktif** | Aktif |

### 2b.3 Modul & Fitur yang Tersembunyi per Jenjang

| Modul / Fitur | SD | SMP | SMA | SMK |
|---|---|---|---|---|
| `pkl_bkk` (menu & API) | ❌ tersembunyi | ❌ tersembunyi | ❌ tersembunyi | ✅ aktif |
| `majors` (Konsentrasi Keahlian) | ❌ tersembunyi | ❌ (kecuali kurikulum lokal) | ❌ / peminatan | ✅ aktif |
| Peminatan / mapel pilihan | ❌ | ❌ | ✅ aktif | ✅ aktif |
| `kepala_lab_perpus` (bengkel/TEFA/UKK) | label Perpus | label Perpus | label Perpus | ✅ Bengkel/TEFA/UKK |
| `guruh_kelas` gabungan | ✅ | — | — | — |
| Waka (kurikulum/kesiswaan/sarpras/humas) | opsional → fallback Kepsek / Koord. Fase | opsional | opsional | aktif penuh |

Fallback peran SD: bila kode `*_lead` tidak di-assign, hak `kurikulum_lead`,
`kesiswaan_lead`, `sarpras_lead`, dan `humas_pkl_lead` dipenuhi oleh
`kepala_sekolah` (dan `koordinator_kokurikuler` untuk kurikulum fase).

### 2b.4 Mode Transisi E-Rapor

| Mode | Alur status | Aktor | Dipakai pada |
|---|---|---|---|
| `two_step` | `draft` → `submitted` → `verified` → `locked` | guru_mapel → wali_kelas → kepala_sekolah | SMP, SMA, SMK (rombel multi-guru) |
| `direct_class_teacher` | `draft` → `verified` → `locked` | guru_kelas → kepala_sekolah | **SD / rombel guru tunggal** |

- `two_step` (default): `guru_mapel`/`koordinator_kokurikuler` mengajukan mapel/rombel
  miliknya (`scope.mapel_id`/`rombel_id`), `wali_kelas` memverifikasi rombel binaannya,
  `kepala_sekolah` mengunci.
- `direct_class_teacher`: `guru_kelas` (scope `rombel_id`) melompati `submitted` dan
  memverifikasi langsung dari `draft`; hanya `kepala_sekolah` yang mengunci.
  Mode ditentukan oleh `unit.transition_mode` (atau `two_step` untuk jenjang non-SD).

---

## 3. Output yang Diminta

### 3.1 Matriks Peran × Modul (ringkas, satu sel per modul)

> Kolom `role_code` di bawah memakai nama kanonik (`kurikulum_lead`, `kesiswaan_lead`,
> `sarpras_lead`, `humas_pkl_lead`, `operator_unit`); alias lama (lihat 2b.1) diperlakukan identik.

| # | Peran | onboarding | master_data | spmb | kesiswaan | e_rapor_intra | e_rapor_koku | pkl_bkk | sarpras | bk | keuangan_wa | audit_log |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `super_admin_yayasan` | C R U | C R U D E | C R U D A E | C R U D A E | C R U D A L E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | R E |
| 2 | `kepala_sekolah` | R U | C R U E | R A E | R A E | R A L E | R A E | R A E | R A E | R A E | R A E | R E |
| 3 | `kurikulum_lead` | — | R U E | R | R | R U D A E | R U D A E | R | R | — | — | — |
| 4 | `kesiswaan_lead` | — | R U | — | C R U D A E | — | R | — | — | R A E | — | — |
| 5 | `sarpras_lead` | — | R U | — | — | — | — | — | C R U D A E | — | — | — |
| 6 | `humas_pkl_lead` | — | R | C R U A E | — | — | — | C R U D A E | — | — | — | — |
| 7 | `operator_unit` | R | C R U D E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | C R U D E | C R U D E | C R U D E | C R U D E | — |
| 8 | `bendahara` | — | R | — | — | — | — | — | — | — | C R U D A E | — |
| 9 | `wali_kelas` | — | R | — | C R U E | R A E | C R U A E | R | — | R | — | — |
| 10 | `guru_mapel` | — | R | — | C R U | C R U | — | R | — | — | — | — |
| 11 | `koordinator_kokurikuler` | — | R | — | — | C R | C R U D E | — | — | — | — | — |
| 12 | `guru_bk` | — | R | — | C R U E | R | R | — | — | C R U D A E | — | — |
| 13 | `kepala_lab_perpus` | — | R | — | — | — | — | — | C R U E | — | — | — |
| 14 | `murid` | — | — | R | R | R | R | R | — | — | R | — |
| 15 | `orang_tua` | — | — | R | R | R | R | R | — | — | R U | — |

> `—` berarti tidak ada izin pada modul tersebut.
> `A` = Approve/verifikasi, `L` = Lock/Unlock (kepala sekolah & super admin).

### 3.2 Matriks Detail per Modul (aksi × peran)

### onboarding (unit / NPSN)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan |
| Read | super_admin_yayasan, kepala_sekolah, operator_unit |
| Update | super_admin_yayasan, kepala_sekolah |
| Delete / Approve / Lock / Export | — |

### master_data (tahun ajaran, rombel, mapel, guru, murid)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, kepala_sekolah, operator_unit |
| Read | semua peran staf (1–13); murid & orang_tua tidak |
| Update | super_admin_yayasan, kepala_sekolah, operator_unit, kurikulum_lead, kesiswaan_lead, sarpras_lead |
| Delete | super_admin_yayasan, operator_unit |
| Approve / Lock | — |
| Export | super_admin_yayasan, kepala_sekolah, operator_unit, kurikulum_lead |

### spmb (pendaftaran murid baru + gate calistung SD kelas 1)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, humas_pkl_lead |
| Read | super_admin_yayasan, kepala_sekolah, operator_unit, kurikulum_lead, humas_pkl_lead, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, humas_pkl_lead |
| Delete | super_admin_yayasan, operator_unit |
| Approve (verifikasi berkas) | super_admin_yayasan, kepala_sekolah, operator_unit, humas_pkl_lead |
| Export | super_admin_yayasan, kepala_sekolah, operator_unit, humas_pkl_lead |

Gate: `spmb` + `grade = 1` + `jenjang = SD` → **403 ModuleBlocked** (calistung test diblokir).

### kesiswaan (presensi, jurnal KBM, ekstrakurikuler)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, kesiswaan_lead, wali_kelas, guru_mapel, guru_bk |
| Read | super_admin_yayasan, kepala_sekolah, kurikulum_lead, kesiswaan_lead, operator_unit, wali_kelas, guru_mapel, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, kesiswaan_lead, wali_kelas, guru_mapel, guru_bk |
| Delete | super_admin_yayasan, operator_unit, kesiswaan_lead |
| Approve | super_admin_yayasan, kepala_sekolah, kesiswaan_lead |
| Export | super_admin_yayasan, kepala_sekolah, kesiswaan_lead, wali_kelas |

### e_rapor_intra (nilai intrakurikuler + state machine)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, guru_mapel, koordinator_kokurikuler |
| Read | super_admin_yayasan, kepala_sekolah, kurikulum_lead, operator_unit, wali_kelas, guru_mapel, koordinator_kokurikuler, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, kurikulum_lead, guru_mapel |
| Delete | super_admin_yayasan, operator_unit, kurikulum_lead |
| Approve | super_admin_yayasan, kepala_sekolah, kurikulum_lead, wali_kelas |
| Lock | super_admin_yayasan, kepala_sekolah |
| Export | super_admin_yayasan, kepala_sekolah, kurikulum_lead, wali_kelas |

State machine E-Rapor (`actions.TransitionReportCard` + `rbac.CanTransitionReportCard`):

| Dari | Ke | Aktor | Scope |
|---|---|---|---|
| `draft` | `submitted` | `guru_mapel` (mapel miliknya) | `mapel_id` assignment harus cocok |
| `submitted` | `verified` | `wali_kelas` (rombel binaannya) | `rombel_id` assignment harus cocok |
| `verified` | `locked`/`published` | `kepala_sekolah` | seluruh unit |
| `locked` | `unlock_request` | `kepala_sekolah` / `super_admin_yayasan` | dicatat ke `audit_logs` |

### e_rapor_koku (projek P5 / kokurikuler)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, koordinator_kokurikuler, wali_kelas |
| Read | super_admin_yayasan, kepala_sekolah, kurikulum_lead, kesiswaan_lead, operator_unit, wali_kelas, koordinator_kokurikuler, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, kurikulum_lead, koordinator_kokurikuler, wali_kelas |
| Delete | super_admin_yayasan, operator_unit, kurikulum_lead, koordinator_kokurikuler |
| Approve | super_admin_yayasan, kepala_sekolah, kurikulum_lead, wali_kelas |
| Export | super_admin_yayasan, kepala_sekolah, kurikulum_lead, wali_kelas, koordinator_kokurikuler |

### pkl_bkk (PKL, BKK, hubungan industri) — **hanya jenjang SMK**
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, humas_pkl_lead |
| Read | super_admin_yayasan, kepala_sekolah, humas_pkl_lead, kurikulum_lead, operator_unit, wali_kelas, guru_mapel, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, humas_pkl_lead |
| Delete | super_admin_yayasan, operator_unit, humas_pkl_lead |
| Approve | super_admin_yayasan, kepala_sekolah, humas_pkl_lead |
| Export | super_admin_yayasan, kepala_sekolah, humas_pkl_lead, operator_unit |

Gate: unit selain SMK → **403 ModuleBlocked** untuk semua aksi.

### sarpras (sarana prasarana, lab, bengkel, perpustakaan)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, sarpras_lead, kepala_lab_perpus |
| Read | super_admin_yayasan, kepala_sekolah, sarpras_lead, operator_unit, kepala_lab_perpus, kurikulum_lead |
| Update | super_admin_yayasan, operator_unit, sarpras_lead, kepala_lab_perpus |
| Delete | super_admin_yayasan, operator_unit, sarpras_lead |
| Approve | super_admin_yayasan, kepala_sekolah, sarpras_lead |
| Export | super_admin_yayasan, kepala_sekolah, sarpras_lead, operator_unit |

### bk (bimbingan konseling)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, guru_bk |
| Read | super_admin_yayasan, kepala_sekolah, kesiswaan_lead, operator_unit, guru_bk, wali_kelas |
| Update | super_admin_yayasan, operator_unit, guru_bk |
| Delete | super_admin_yayasan, operator_unit, guru_bk |
| Approve | super_admin_yayasan, kepala_sekolah, kesiswaan_lead |
| Export | super_admin_yayasan, kepala_sekolah, guru_bk, kesiswaan_lead |

### keuangan_wa (tagihan SPP, pembayaran, kwitansi, WhatsApp Gateway)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, operator_unit, bendahara |
| Read | super_admin_yayasan, kepala_sekolah, operator_unit, bendahara, murid, orang_tua |
| Update | super_admin_yayasan, operator_unit, bendahara, orang_tua (upload bukti transfer & ubah nomor WA via OTP) |
| Delete | super_admin_yayasan, operator_unit, bendahara |
| Approve (verifikasi bukti transfer) | super_admin_yayasan, kepala_sekolah, bendahara |
| Export | super_admin_yayasan, kepala_sekolah, bendahara, operator_unit |

Scope khusus:
- `orang_tua` / `murid` hanya membaca `invoice`/`payment` dengan `student_id` = scope anaknya.
- `orang_tua` boleh `Update` hanya untuk bukti transfer dan nomor WA (wajib OTP `otp_verifications`).
- `bendahara` boleh trigger/resend WA SPP (`ActionApprove` + `whatsapp.logs/resend`).

### audit_log
| Aksi | Peran yang diizinkan |
|---|---|
| Read | super_admin_yayasan, kepala_sekolah |
| Export | super_admin_yayasan, kepala_sekolah |
| Create/Update/Delete | sistem (append-only, tidak lewat UI) |

### 3.3 Scope & State — ringkasan aturan

### 3.4 Mode transisi adaptif

`rbac.TransitionModeFor(unit)` mengembalikan `direct_class_teacher` untuk SD dan
`two_step` untuk SMP/SMA/SMK. `actions.TransitionReportCard` menerima `verify`
dari `draft` hanya pada mode `direct_class_teacher`, sehingga guru kelas SD dapat
memverifikasi langsung dan kepala sekolah mengunci.

| Aturan | Implementasi |
|---|---|
| Batas unit (NPSN) | `Scope.UnitID` dicocokkan dengan `unit_id` aktif; beda unit → 403 / 404 |
| Scope opsional | `academic_year_id`, `rombel_id`, `major_id`, `mapel_id`, `student_id` di `scope_json` |
| Multi-role | beberapa baris `user_role_assignments` → union permission |
| Masa berlaku SK | `valid_from` / `valid_until` dihormati saat memuat assignment |
| Gate jenjang | `ModuleEnabled`: `pkl_bkk` hanya SMK; `spmb` kelas 1 SD diblokir |
| E-Rapor | `CanTransitionReportCard`: draft→submitted (guru_mapel), submitted→verified (wali_kelas), verified→locked (kepala_sekolah) |
| Audit | `audit_logs` mencatat transisi rapor, verifikasi bayar, grant role, unlock request |

## 4. Sidebar dinamis & visibilitas per jenjang

Menu difilter oleh `rbac.MenuFor(ctx)` dengan tiga lapis:
1. **RBAC** — `module.read` (capability), 2. **gate jenjang** — `/smk` hanya
SMK, `/master-data` memakai label “Data Induk & Rombel” saat `MajorsEnabled`
false, 3. **peran operator** — `/whatsapp` & `/audit-log` hanya untuk
super admin, kepala sekolah, operator unit, bendahara.

`rbac.MenuFor(ctx)` menghasilkan `menu[]` yang dikirim sebagai shared props
Inertia (`bootstrap/app.go`) dan payload `/api/me`. Frontend (`AppLayout.tsx`)
hanya merender item yang ada di `menu[]` dan menyembunyikan `/smk` untuk unit
non-SMK. Menu `whatsapp` & `audit_log` hanya muncul untuk
`super_admin_yayasan`, `kepala_sekolah`, `operator_unit`, `bendahara`.