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

## 1. Matriks Peran × Modul (ringkas, satu sel per modul)

| # | Peran | onboarding | master_data | spmb | kesiswaan | e_rapor_intra | e_rapor_koku | pkl_bkk | sarpras | bk | keuangan_wa | audit_log |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `super_admin_yayasan` | C R U | C R U D E | C R U D A E | C R U D A E | C R U D A L E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | R E |
| 2 | `kepala_sekolah` | R U | C R U E | R A E | R A E | R A L E | R A E | R A E | R A E | R A E | R A E | R E |
| 3 | `waka_kurikulum` | — | R U E | R | R | R U D A E | R U D A E | R | R | — | — | — |
| 4 | `waka_kesiswaan` | — | R U | — | C R U D A E | — | R | — | — | R A E | — | — |
| 5 | `waka_sarpras` | — | R U | — | — | — | — | — | C R U D A E | — | — | — |
| 6 | `waka_humas` | — | R | C R U A E | — | — | — | C R U D A E | — | — | — | — |
| 7 | `ktu_operator` | R | C R U D E | C R U D A E | C R U D A E | C R U D A E | C R U D A E | C R U D E | C R U D E | C R U D E | C R U D E | — |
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

## 2. Matriks Detail per Modul (aksi × peran)

### onboarding (unit / NPSN)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan |
| Read | super_admin_yayasan, kepala_sekolah, ktu_operator |
| Update | super_admin_yayasan, kepala_sekolah |
| Delete / Approve / Lock / Export | — |

### master_data (tahun ajaran, rombel, mapel, guru, murid)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, kepala_sekolah, ktu_operator |
| Read | semua peran staf (1–13); murid & orang_tua tidak |
| Update | super_admin_yayasan, kepala_sekolah, ktu_operator, waka_kurikulum, waka_kesiswaan, waka_sarpras |
| Delete | super_admin_yayasan, ktu_operator |
| Approve / Lock | — |
| Export | super_admin_yayasan, kepala_sekolah, ktu_operator, waka_kurikulum |

### spmb (pendaftaran murid baru + gate calistung SD kelas 1)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, waka_humas |
| Read | super_admin_yayasan, kepala_sekolah, ktu_operator, waka_kurikulum, waka_humas, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, waka_humas |
| Delete | super_admin_yayasan, ktu_operator |
| Approve (verifikasi berkas) | super_admin_yayasan, kepala_sekolah, ktu_operator, waka_humas |
| Export | super_admin_yayasan, kepala_sekolah, ktu_operator, waka_humas |

Gate: `spmb` + `grade = 1` + `jenjang = SD` → **403 ModuleBlocked** (calistung test diblokir).

### kesiswaan (presensi, jurnal KBM, ekstrakurikuler)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, waka_kesiswaan, wali_kelas, guru_mapel, guru_bk |
| Read | super_admin_yayasan, kepala_sekolah, waka_kurikulum, waka_kesiswaan, ktu_operator, wali_kelas, guru_mapel, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, waka_kesiswaan, wali_kelas, guru_mapel, guru_bk |
| Delete | super_admin_yayasan, ktu_operator, waka_kesiswaan |
| Approve | super_admin_yayasan, kepala_sekolah, waka_kesiswaan |
| Export | super_admin_yayasan, kepala_sekolah, waka_kesiswaan, wali_kelas |

### e_rapor_intra (nilai intrakurikuler + state machine)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, guru_mapel, koordinator_kokurikuler |
| Read | super_admin_yayasan, kepala_sekolah, waka_kurikulum, ktu_operator, wali_kelas, guru_mapel, koordinator_kokurikuler, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, waka_kurikulum, guru_mapel |
| Delete | super_admin_yayasan, ktu_operator, waka_kurikulum |
| Approve | super_admin_yayasan, kepala_sekolah, waka_kurikulum, wali_kelas |
| Lock | super_admin_yayasan, kepala_sekolah |
| Export | super_admin_yayasan, kepala_sekolah, waka_kurikulum, wali_kelas |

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
| Create | super_admin_yayasan, ktu_operator, koordinator_kokurikuler, wali_kelas |
| Read | super_admin_yayasan, kepala_sekolah, waka_kurikulum, waka_kesiswaan, ktu_operator, wali_kelas, koordinator_kokurikuler, guru_bk, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, waka_kurikulum, koordinator_kokurikuler, wali_kelas |
| Delete | super_admin_yayasan, ktu_operator, waka_kurikulum, koordinator_kokurikuler |
| Approve | super_admin_yayasan, kepala_sekolah, waka_kurikulum, wali_kelas |
| Export | super_admin_yayasan, kepala_sekolah, waka_kurikulum, wali_kelas, koordinator_kokurikuler |

### pkl_bkk (PKL, BKK, hubungan industri) — **hanya jenjang SMK**
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, waka_humas |
| Read | super_admin_yayasan, kepala_sekolah, waka_humas, waka_kurikulum, ktu_operator, wali_kelas, guru_mapel, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, waka_humas |
| Delete | super_admin_yayasan, ktu_operator, waka_humas |
| Approve | super_admin_yayasan, kepala_sekolah, waka_humas |
| Export | super_admin_yayasan, kepala_sekolah, waka_humas, ktu_operator |

Gate: unit selain SMK → **403 ModuleBlocked** untuk semua aksi.

### sarpras (sarana prasarana, lab, bengkel, perpustakaan)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, waka_sarpras, kepala_lab_perpus |
| Read | super_admin_yayasan, kepala_sekolah, waka_sarpras, ktu_operator, kepala_lab_perpus, waka_kurikulum |
| Update | super_admin_yayasan, ktu_operator, waka_sarpras, kepala_lab_perpus |
| Delete | super_admin_yayasan, ktu_operator, waka_sarpras |
| Approve | super_admin_yayasan, kepala_sekolah, waka_sarpras |
| Export | super_admin_yayasan, kepala_sekolah, waka_sarpras, ktu_operator |

### bk (bimbingan konseling)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, guru_bk |
| Read | super_admin_yayasan, kepala_sekolah, waka_kesiswaan, ktu_operator, guru_bk, wali_kelas |
| Update | super_admin_yayasan, ktu_operator, guru_bk |
| Delete | super_admin_yayasan, ktu_operator, guru_bk |
| Approve | super_admin_yayasan, kepala_sekolah, waka_kesiswaan |
| Export | super_admin_yayasan, kepala_sekolah, guru_bk, waka_kesiswaan |

### keuangan_wa (tagihan SPP, pembayaran, kwitansi, WhatsApp Gateway)
| Aksi | Peran yang diizinkan |
|---|---|
| Create | super_admin_yayasan, ktu_operator, bendahara |
| Read | super_admin_yayasan, kepala_sekolah, ktu_operator, bendahara, murid, orang_tua |
| Update | super_admin_yayasan, ktu_operator, bendahara, orang_tua (upload bukti transfer & ubah nomor WA via OTP) |
| Delete | super_admin_yayasan, ktu_operator, bendahara |
| Approve (verifikasi bukti transfer) | super_admin_yayasan, kepala_sekolah, bendahara |
| Export | super_admin_yayasan, kepala_sekolah, bendahara, ktu_operator |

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

## 3. Scope & State — ringkasan aturan

| Aturan | Implementasi |
|---|---|
| Batas unit (NPSN) | `Scope.UnitID` dicocokkan dengan `unit_id` aktif; beda unit → 403 / 404 |
| Scope opsional | `academic_year_id`, `rombel_id`, `major_id`, `mapel_id`, `student_id` di `scope_json` |
| Multi-role | beberapa baris `user_role_assignments` → union permission |
| Masa berlaku SK | `valid_from` / `valid_until` dihormati saat memuat assignment |
| Gate jenjang | `ModuleEnabled`: `pkl_bkk` hanya SMK; `spmb` kelas 1 SD diblokir |
| E-Rapor | `CanTransitionReportCard`: draft→submitted (guru_mapel), submitted→verified (wali_kelas), verified→locked (kepala_sekolah) |
| Audit | `audit_logs` mencatat transisi rapor, verifikasi bayar, grant role, unlock request |

## 4. Sidebar dinamis

`rbac.MenuFor(ctx)` menghasilkan `menu[]` yang dikirim sebagai shared props
Inertia (`bootstrap/app.go`) dan payload `/api/me`. Frontend (`AppLayout.tsx`)
hanya merender item yang ada di `menu[]` dan menyembunyikan `/smk` untuk unit
non-SMK. Menu `whatsapp` & `audit_log` hanya muncul untuk
`super_admin_yayasan`, `kepala_sekolah`, `ktu_operator`, `bendahara`.