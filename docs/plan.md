# Rencana Proyek: uc-c (UnderCode Calendar)

Dokumen ini berisi blueprint desain, arsitektur ringkas, dan rencana implementasi **uc-c (UnderCode Calendar)** setelah disaring dengan standar **antislop (Mode: During)** dan **ponytail**.

---

## 1. Design Read & Arah Visual (antislop Part 3)

> **Design Read:** Reading this as: aplikasi web kalender referensi tahunan & bulanan Indonesia (`uc-c`) untuk pengguna di Indonesia, dengan gaya utilitas teknis dark obsidian berpola kotak-kotak catur yang diturunkan dari [logo.jpg](../logo.jpg), dial **ENERGY 1 / RHYTHM 1 / MOTION 2**.

- **ENERGY 1 (Tenang & fokus data):** Tidak ada hero marketing, stat card palsu, atau dekorasi berlebihan. Fokus langsung pada 12 kartu bulan.
- **RHYTHM 1 (Grid seragam yang disengaja):** Semua 12 kartu bulan memakai ukuran dan struktur yang seragam agar perbandingan antarbulan mudah dipindai (`R-05`).
- **MOTION 2 (Transisi terarah):** Animasi Motion.dev dipakai khusus untuk popup bulan, pinned floating window, dan pergantian tahun. Tidak ada loop/pulse terus-menerus, dan wajib menghormati `prefers-reduced-motion` (`R-19`, `R-39`).
- **Identitas & Batas Pemakaian Teknik:**
  - **Latar kotak-kotak catur (`R-07`):** Digunakan karena diminta langsung oleh pemilik produk agar menyatu dengan estetika [logo.jpg](../logo.jpg).
  - **Glassmorphism (`R-10`):** Maksimal pada 1-2 layer overlay (`MonthPopup` dan `PinnedMonthWindow`). Semua 12 kartu bulan tetap solid matte agar angka tanggal tajam dan mudah dibaca.
  - **Glow aksen (`R-13`):** Maksimal 1-2 titik fokus (ambient tipis di logo header dan penanda "Hari Ini" / window aktif saat di-drag).

---

## 2. Tujuan & Fitur Inti (Tanpa Bloat)

1. **Kalender Indonesia Senin-Minggu (`Sab` & `Min` di Kanan)**
   - Urutan kolom hari wajib: `Sen`, `Sel`, `Rab`, `Kam`, `Jum`, `Sab`, `Min`.
   - **Sabtu (`Sab`)** dan **Minggu (`Min`)** selalu berada pada **2 kolom paling kanan**.
2. **Tanggal Merah & Cuti Bersama Indonesia**
   - Menampilkan **Hari Libur Nasional** dan **Cuti Bersama** resmi Indonesia (SKB 3 Menteri) dari dataset lokal terverifikasi tanpa menebak tanggal yang belum resmi (`R-36`, `R-38`).
   - Penyesuaian zona waktu Indonesia (**WIB**, **WITA**, **WIT**) menggunakan `Intl.DateTimeFormat` bawaan browser untuk menandai *"Hari Ini"* secara akurat sesuai wilayah pengguna.
3. **Popup Bulan & Pin-to-Window**
   - Setiap kartu bulan memiliki tombol/trigger untuk membuka **Month Popup** (`Dialog` dari shadcn/ui).
   - Di dalam popup terdapat tombol **Pin ke Layar** (floating pinned window di dalam aplikasi, bisa digeser di desktop dan otomatis dock rapi di mobile, tersimpan di `localStorage`) serta tombol **Pop-out Window** (memanfaatkan Document Picture-in-Picture API pada Chrome/Edge dengan fallback `window.open` ke `?popout=YYYY-MM`).

---

## 3. Tech Stack (Minimal & Tepat Guna)

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS (checkerboard + grid di `globals.css`, tanpa komponen wrapper ekstra)
- **UI Primitives:** shadcn/ui (`Button`, `Dialog`, `Select`, `Tooltip`)
- **Animasi:** Motion (`motion/react`)
- **Ikon:** Lucide React (`Pin`, `PinOff`, `PictureInPicture2`, `ChevronLeft`, `ChevronRight`, `X`) dengan `aria-hidden="true"` dan label aksesibel pada tombol ikon (`R-04`, `R-39`)
- **Kalkulasi Tanggal:** Helper TypeScript murni berbasis `Date.UTC` dan `Intl.DateTimeFormat('id-ID')` (tanpa menambah dependency `date-fns`)

---

## 4. Palet Warna Terverifikasi WCAG AA (`R-25`)

Seluruh pasangan teks dan latar belakang diuji dengan formula kontras WCAG 2.x (minimal `4.5:1` untuk teks normal):

| Elemen | Warna Teks | Warna Latar | Rasio Kontras | Keterangan |
|---|---|---|---|---|
| Canvas Utama | `#F8FAFC` | `#05070B` | Lulus AA | Deep obsidian + pola catur halus `#080C14` |
| Kartu Bulan (Matte) | `#E2E8F0` | `#0A0E16` | Lulus AA | Border tipis `rgba(255,255,255,0.08)` |
| Libur Nasional (Tanggal Merah) | `#FFFFFF` | `#DC2626` | `4.83:1` (Pass) | Bulatan merah solid + teks putih bold |
| Cuti Bersama | `#1F0909` | `#FCA5A5` | `10.05:1` (Pass) | Bulatan rose lembut + teks gelap |
| Hari Minggu (`Min`) | `#EF4444` | `#0A0E16` | `5.13:1` (Pass) | Teks merah di kolom paling kanan |
| Hari Sabtu (`Sab`) | `#94A3B8` | `#0A0E16` | `7.53:1` (Pass) | Muted slate di kolom ke-6 |
| Tanggal Luar Bulan | `#7889A3` | `#0A0E16` | `5.43:1` (Pass) | Tetap terbaca namun jelas lebih redup |
| Penanda Hari Ini & Fokus | `#60A5FA` | `#0A0E16` | Ring `>= 3:1` | Aksen biru dari glow [logo.jpg](../logo.jpg) |

*Catatan `antislop-human`:* Penandaan Libur Nasional vs Cuti Bersama tidak hanya mengandalkan warna, tetapi juga dipasangkan dengan keterangan teks di daftar bawah kartu dan tooltip tanggal.

---

## 5. Responsivitas, Aksesibilitas & UI States (`R-03`, `R-27`, `R-32`, `R-39`, `R-40`)

- **Reflow 3+ Breakpoint (`antislop-layoutmobile`):**
  - Mobile sempit: `1 kolom` kartu bulan per baris, tanpa horizontal scroll.
  - Tablet: `2 kolom` kartu bulan.
  - Laptop / Desktop standar: `3 kolom` kartu bulan.
  - Desktop lebar: `4 kolom` kartu bulan (mirip grid 4 bulan per baris pada referensi).
- **Target Sentuh & Kontrol:**
  - Tombol header bulan, stepper tahun, pemilih zona waktu, dan tombol popup/pin memiliki area sentuh minimal `44x44px` di mobile (`R-03`).
  - Seluruh kontrol memakai elemen native `<button type="button">` dengan `cursor: pointer` dan `:focus-visible` ring kontras tinggi (`R-32`, `R-39`), bukan `<div onClick>`.
  - `logo.jpg` dirender dengan dimensi eksplisit (`width` & `height`) untuk mencegah pergeseran layout (`R-40`).
- **UI States Lengkap (`R-27`):**
  - **Empty state:** Bulan tanpa tanggal merah menampilkan teks ringkas `"Tidak ada hari libur nasional pada bulan ini."` agar tinggi daftar konsisten dan informatif.
  - **Loading / Hydration state:** Penandaan "Hari Ini" (berbasis zona waktu) aman terhadap SSR hydration mismatch tanpa layout jump.
  - **Error / Unsupported state:** Jika Document Picture-in-Picture tidak didukung atau diblokir browser, tampilkan pesan status singkat dan jalankan fallback otomatis (`window.open` / in-app pin).
- **Perilaku Pin di Mobile vs Desktop:**
  - Di desktop (`>= 640px`), pinned month tampil sebagai floating window yang bisa digeser (`drag`) maupun dipindah/tutup lewat tombol keyboard-friendly.
  - Di mobile (`< 640px`), pinned month otomatis tersusun sebagai tray/drawer ringkas di bagian bawah agar tidak menutupi kalender atau keluar layar.

---

## 6. Struktur File Ringkas (Prinsip Ponytail)

```text
uc-c/
├── docs/
│   ├── plan.md                      # Blueprint rencana ini
│   └── readme.md                    # Ringkasan proyek
├── public/
│   └── images/
│       └── logo.jpg                 # Salinan logo dari root repo
├── src/
│   ├── app/
│   │   ├── layout.tsx               # Root layout (lang="id", font, MotionConfig reducedMotion="user")
│   │   ├── globals.css              # Tailwind CSS + background hitam kotak-kotak catur + focus styles
│   │   └── page.tsx                 # Entry utama + deteksi mode ?popout=YYYY-MM
│   ├── components/
│   │   ├── ui/                      # Komponen shadcn/ui yang dipakai saja
│   │   ├── CalendarWorkspace.tsx    # TopBar (logo, tahun, WIB/WITA/WIT) + grid 12 MonthCard
│   │   ├── MonthCard.tsx            # Kartu 1 bulan (header tombol popup, grid Sen-Min, daftar libur)
│   │   ├── MonthPopupDialog.tsx     # Popup detail bulan + tombol Pin ke Layar & Pop-out Window
│   │   └── PinnedMonthWindow.tsx    # In-app floating pinned window + Document PiP / popup fallback
│   ├── data/
│   │   └── holidays-id.ts           # Dataset resmi Libur Nasional & Cuti Bersama Indonesia
│   └── lib/
│       ├── calendar.ts              # Generator matriks 42 sel (Sen-Min) & helper WIB/WITA/WIT
│       └── utils.ts                 # Helper cn() untuk shadcn/ui
└── package.json
```

---

## 7. Tahapan Eksekusi

1. **Fase 1 - Setup & Theme Shell:** Inisialisasi Next.js + Tailwind CSS + shadcn/ui + `motion`, pasang `logo.jpg`, dan bangun background hitam kotak-kotak catur di `globals.css`.
2. **Fase 2 - Engine Kalender & Data Indonesia:** Implementasi `lib/calendar.ts` (`Sen-Min`, `Sab` & `Min` di kanan), `holidays-id.ts`, serta `CalendarWorkspace` + `MonthCard` dengan warna kontras terverifikasi dan unit check logika matriks tanggal.
3. **Fase 3 - Popup & Pin-to-Window:** Implementasi `MonthPopupDialog`, `PinnedMonthWindow` (in-app draggable + `localStorage` + mobile dock), dan pop-out Document PiP / `?popout=YYYY-MM`.
4. **Fase 4 - Verifikasi Delivery Gate:** Jalankan build, cek console, uji responsivitas 3+ breakpoint + zoom 200%, uji navigasi keyboard (`Tab`, `Enter`, `Escape`), dan uji klik setiap kontrol interaktif (`R-35`).
