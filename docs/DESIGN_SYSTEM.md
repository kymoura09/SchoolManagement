# SIMS Design System — Calm, Human-Centered, Quiet Chrome

Standar UI/UX SaaS 2026 untuk SIMS multi-unit (SD/SMP/SMA/SMK). Dokumen ini berisi design tokens, wireframe, dan komponen inti.

## 1. Design Tokens

Sumber kebenaran: `resources/css/app.css` (Tailwind v4 `@theme` + CSS variables). Mode gelap diaktifkan lewat class `.dark` pada `<html>` (controller: `resources/js/lib/theme.ts`, persist di `localStorage`).

### Palet inti (Light / Dark)

| Token | Light | Dark | Pemakaian |
| --- | --- | --- | --- |
| `--surface-canvas` | `#f4f6f9` | `#0b1220` | Latar aplikasi |
| `--surface-card` | `#ffffff` | `#131c2e` | Kartu / panel |
| `--surface-subtle` | `#f8fafc` | `#18233a` | Baris / input tenang |
| `--surface-muted` | `#eef2f7` | `#1c2942` | Track, hover, chip |
| `--text-strong` | `#0f172a` | `#f1f5f9` | Judul & nilai |
| `--text-body` | `#334155` | `#cbd5e1` | Teks isi |
| `--text-muted` | `#64748b` | `#94a3b8` | Label sekunder |
| `--text-faint` | `#94a3b8` | `#64748b` | Placeholder, meta |
| `--border-subtle` | `#e2e8f0` | `#24324a` | Hairline border |
| `--border-strong` | `#cbd5e1` | `#33455f` | Input, divider tegas |
| `--accent` | `#2e7d32` | `#4caf50` | Emerald — aksi utama |
| `--accent-soft` | `#e8f5e9` | `#14301d` | Latar status positif |
| `--gold` | `#f2b705` | `#f5c518` | Highlight / badge penting |
| `--navy` | `#0f2744` | `#17385f` | Deep navy — informational |
| `--status-warning` | `#b45309` | `#fbbf24` | Perlu tindakan |
| `--status-danger` | `#b91c1c` | `#f87171` | Gagal / tunggakan |
| `--status-info` | `#1d4ed8` | `#93c5fd` | Netral informatif |
| `--jenjang-sd` | `#2563eb` | — | Badge SD |
| `--jenjang-smp` | `#7c3aed` | — | Badge SMP |
| `--jenjang-sma` | `#0d9488` | — | Badge SMA |
| `--jenjang-smk` | `#b45309` | — | Badge SMK |

Sidebar & header memakai **Dark Slate `#1e293b`** (sidebar permanen) dan **Deep Navy `#0f2744`** sebagai gradasi login/onboarding. Aksen utama & status positif **Emerald `#2e7d32`**, highlight **Gold `#f2b705`**.

### Tipografi

- Sans utama: `Plus Jakarta Sans` (400–800), fallback `ui-sans-serif`. Sangat terbaca untuk tabel padat, `font-variant-numeric: tabular-nums` pada angka.
- Kode / NISN / idempotency: monospace.
- Skala: `text-[10px]` meta uppercase → `text-xs` label → `text-sm` isi → `text-2xl` judul halaman → `text-2xl font-extrabold` metric.
- Kontras memenuhi WCAG AA (teks body ≥ 4.5:1 terhadap surface; label muted di kalibrasi per tema).

### Spacing, Radius, Elevation

```css
--space-1: 4px;  --space-2: 8px;  --space-3: 12px;
--space-4: 16px; --space-5: 20px; --space-6: 24px; --space-8: 32px;

--radius-sm: 8px;  --radius-md: 12px; --radius-lg: 16px; --radius-xl: 20px;

--shadow-card: 0 1px 2px rgba(15,23,42,.04);   /* quiet: border > shadow */
--shadow-pop: 0 12px 32px rgba(15,23,42,.16);  /* overlay: command palette, dropdown */
```

Prinsip *quiet chrome*: gunakan **hairline border** (`--border-subtle`) + radius besar, hindari shadow tebal. Overlay (command palette, switcher) memakai `shadow-pop` saja.

### Config setara Tailwind v3 (`tailwind.config.js`)

```js
module.exports = {
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        slate: { deep: '#1e293b' },
        navy: { DEFAULT: '#0f2744', soft: '#17385f' },
        emerald: { brand: '#2e7d32', bright: '#4caf50' },
        gold: { bright: '#f2b705' },
      },
      fontFamily: { sans: ['Plus Jakarta Sans', 'ui-sans-serif', 'system-ui'] },
      borderRadius: { sm: '8px', md: '12px', lg: '16px', xl: '20px' },
      boxShadow: { card: '0 1px 2px rgba(15,23,42,.04)', pop: '0 12px 32px rgba(15,23,42,.16)' },
    },
  },
};
```

## 2. Wireframe Layout

### A. Onboarding Wizard (1 layar)

```
┌──────────────────────────────────────────────────────────────────────────┐
│  [Logo SIMS]  Setup Awal Unit Sekolah                                    │
│               Satu layar untuk mengaktifkan tenant multi-unit NPSN.      │
│                                                                          │
│  ┌───────────────────────────────────┐   ┌─────────────────────────────┐ │
│  │ FORM (sims-card)                  │   │ LIVE PREVIEW (sticky)       │ │
│  │ Nama Sekolah        [__________]  │   │ ┌ Dark Slate header ───────┐│ │
│  │ Jenjang [SD][SMP][SMA][SMK]       │   │ │ ✨ Profil Jenjang        ││ │
│  │ NPSN (8 digit)      [01234567]    │   │ ├──────────────────────────┤│ │
│  │ ⚠ NPSN & jenjang terkunci         │   │ │ [SMK] SMK · Fase E–F     ││ │
│  │                                   │   │ │ ✓ Jurusan    Aktif       ││ │
│  │ [ Buat Unit & Lanjutkan → ]       │   │ │ ✓ PKL        Aktif       ││ │
│  │                                   │   │ │ ✓ BKK        Aktif       ││ │
│  │                                   │   │ │ ✗ Calistung  Nonaktif    ││ │
│  │                                   │   │ └──────────────────────────┘│ │
│  └───────────────────────────────────┘   └─────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────┘
```

### B. Dashboard Utama (role-aware)

```
┌────────────┬──────────────────────────────────────────────────────────────┐
│ ◀ SIDEBAR  │ [SMK] SMK Negeri 1  ▾   NPSN 01234567    [🔎 Cari… Ctrl+K] [☾]│
│ #1e293b    ├──────────────────────────────────────────────────────────────┤
│            │ Dashboard                                                    │
│ UTAMA      │ ┌──────────────────────────────────────────────────────────┐ │
│ ▸ Dashboard│ │ ✨ RINGKASAN HARIAN AI        [Tindak lanjut →]          │ │
│ ▸ Master   │ │  Selamat pagi, Admin 👋                                 │ │
│ ▸ Kesiswaan│ │  • 2 dari 3 murid belum tercatat presensinya hari ini    │ │
│            │ │  • 2 tagihan SPP belum lunas                             │ │
│ AKADEMIK   │ └──────────────────────────────────────────────────────────┘ │
│ ▸ SPMB     │ ┌───────────┐┌───────────┐┌───────────┐┌───────────┐       │
│ ▸ E-Rapor  │ │ Kehadiran ││ E-Rapor   ││ SPMB      ││ Kolektib. │       │
│ ▸ PKL/BKK  │ │ 33%       ││ 3         ││ 2         ││ 33%       │       │
│            │ └───────────┘└───────────┘└───────────┘└───────────┘       │
│ KEUANGAN   │ ┌────────────────────────────────┐┌─────────────────────┐  │
│ ▸ SPP      │ │ ANTREAN TINDAKAN       2 item  ││ Tren Kehadiran      │  │
│ ▸ WhatsApp │ │ ▸ 1 berkas SPMB   [Verifikasi] ││  ╱╲__╱╲              │  │
│            │ │ ▸ 1 bukti transfer[Rekonsil.]  ││ 33% ▲ +2% vs kemarin │  │
│ [User]     │ │ ▸ 2 rapor draft   [Input Nilai]││ Kolektibilitas SPP  │  │
│ [Keluar]   │ └────────────────────────────────┘└─────────────────────┘  │
└────────────┴──────────────────────────────────────────────────────────────┘
```

Widget dashboard mengikuti peran (`widgets` dari backend):

- Admin/Operator: kehadiran, status rapor, kuota SPMB, kolektibilitas
- Bendahara/TU: kolektibilitas, tunggakan, tagihan aktif
- Guru Mapel/Wali Kelas/Koordinator: kehadiran, status rapor
- Guru BK: kehadiran, SPMB
- Murid/Orang Tua: kehadiran, tagihan, rapor

### C. Workspace E-Rapor

```
┌────────────┬──────────────────────────────────────────────────────────────┐
│ SIDEBAR    │ E-Rapor                        [Tersimpan otomatis ●]         │
│            │ [Intrakurikuler][Kokurikuler][Status Rapor]                  │
│            │ ┌──────────────────────────────────────────────────────────┐ │
│            │ │ Workspace Input Nilai        Mapel: [Matematika ▾]       │ │
│            │ │ ┌────────────┬────────┬────────┬────────┬──────────┐     │ │
│            │ │ │ Murid      │ TP-01  │ TP-02  │ Akhir  │ Deskripsi│     │ │
│            │ │ ├────────────┼────────┼────────┼────────┼──────────┤     │ │
│            │ │ │ Ahmad F.   │82/88   │70/72   │ 78     │ ✨ Draf AI│     │ │
│            │ │ │ Siti N.    │90/92   │86/88   │ 89     │ ✨ Draf AI│     │ │
│            │ │ └────────────┴────────┴────────┴────────┴──────────┘     │ │
│            │ │ ✨ Draf Otomatis: "Sangat baik TP-01 (91), perlu          │ │
│            │ │    penguatan TP-02 (71)"     [✓ Terima] [Sunting]          │ │
│            │ └──────────────────────────────────────────────────────────┘ │
│            │ Kokurikuler: dimensi profil (chips) + naratif AI (tanpa skor) │
│            │ Status Rapor: Draft → Submitted → Verified → Locked           │
└────────────┴──────────────────────────────────────────────────────────────┘
```

## 3. Komponen Inti

| Komponen | Lokasi | Catatan |
| --- | --- | --- |
| Shell (Sidebar collapsible + Topbar unit switcher + theme toggle) | `resources/js/layouts/AppLayout.tsx` | Sidebar Dark Slate, collapse tersimpan di `localStorage`; switcher unit khusus Super Admin dengan badge jenjang berwarna; tombol `Cmd/Ctrl+K`. |
| Command Palette | `resources/js/components/CommandPalette.tsx` | Navigasi, aksi cepat (Catat Pembayaran SPP, Input Nilai, Presensi), cari murid nama/NISN. Arrow/Enter/Esc. |
| Theme controller | `resources/js/lib/theme.ts` | Toggle light/dark, persist, hormati `prefers-color-scheme`. |
| UI primitives | `resources/js/components/ui.tsx` | Card, Field, Input, Select, Textarea, Button, Badge, JenjangBadge, Flash, Skeleton, TableSkeleton, EmptyState. |
| Dashboard widgets | `resources/js/components/DashboardWidgets.tsx` | KpiCard, AiSummaryBar, Sparkline. |
| Data Table | `resources/js/components/DataTable.tsx` | Sticky header, filter multi-kolom, saved views, density compact/comfortable, bulk action bar, ekspor CSV `.xlsx`-ready, empty state. |

## 4. Microinteractions, Empty State, Responsivitas

- **Skeleton loading**: `Skeleton`, `TableSkeleton`, `DataTable loading` — shimmer lembut.
- **Empty state**: tiap tabel menjelaskan langkah berikutnya + CTA utama & sekunder (contoh: *"Belum ada rombel — Impor dari Excel atau Buat Manual"*).
- **Auto-save E-Rapor**: indikator `Menyimpan...` → `Tersimpan otomatis` saat sel berubah.
- **Responsif**: sidebar menjadi drawer di < 1024px; tabel punya `min-w` + scroll horizontal; tombol presensi QR & finance split-view nyaman di mobile (`lg:grid-cols-5` → 1 kolom).
- **Reduced motion**: `prefers-reduced-motion` mematikan animasi.
