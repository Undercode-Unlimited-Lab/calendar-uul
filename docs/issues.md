# Rencana Implementasi Issue #1: Calendar Enhancements

Dokumen ini adalah rencana kerja untuk [Issue #1](https://github.com/Undercode-Unlimited-Lab/calendar-uul/issues/1) pada branch `feat/issue-1-calendar-enhancements`, disusun dengan prinsip **ponytail** (perubahan paling ringkas yang menuntaskan seluruh kriteria) dan **antislop (Mode: During)**.

---

## Ringkasan Cakupan Issue #1

1. **Integrasi API Kalender** (ambil & simpan data event/kalender, state loading/empty/error, kredensial hanya di server, unit/integration test).
2. **Multi-Tema Visual** (`Light`, `Dark`, `Vice`, tersimpan antar kunjungan, kontras WCAG AA terjaga).
3. **Peningkatan Performa** (baseline & target Lighthouse Mobile >= 90, optimasi aset, lazy-load komponen non-esensial, tanpa regresi).
4. **Responsivitas Mobile & Tablet** (tanpa horizontal overflow, target sentuh >= 44px, adaptasi konten di phone/tablet/desktop).
5. **Multi-Layout Kalender** (`Month`, `Week`, `Day`, `Agenda` + mempertahankan `Year` overview agar fitur awal tetap utuh, sinkron dengan `selectedDate` dan data yang sama).

---

## Arsitektur & Keputusan Ringkas (Ponytail)

- **Tetap pakai stack yang ada:** Next.js App Router, Tailwind CSS, `shadcn/ui` (`Button`, `Dialog`, `Select`, `Tooltip`), `motion/react`, `lucide-react`, dan helper tanggal murni di `src/lib/calendar.ts`. Tidak menambah library kalender eksternal.
- **Satu sumber kebenaran tanggal & data:** `CalendarWorkspace` menyimpan `selectedDate` (`YYYY-MM-DD` sesuai zona `WIB`/`WITA`/`WIT`) dan daftar `events` dari API sehingga perpindahan layout tidak kehilangan konteks tanggal maupun data.
- **Semua warna lewat CSS variables:** Menghapus warna hex hardcoded di komponen agar tema `Dark`, `Light`, dan `Vice` konsisten di seluruh kartu, popup, pinned window, dan layout baru.

---

## Rencana Per Fase

### Fase 1: Fondasi Tema (`Light`, `Dark`, `Vice`) & Token Kontras
- **File target:** `src/app/globals.css`, `src/app/layout.tsx`, `src/components/CalendarWorkspace.tsx`, `src/components/MonthCard.tsx`, `src/components/MonthPopupDialog.tsx`, `src/components/PinnedMonthWindow.tsx`.
- **Detail:**
  - Definisikan CSS custom properties untuk tiga tema (`[data-theme="dark"]`, `[data-theme="light"]`, `[data-theme="vice"]`), termasuk background checkerboard/grid, surface kartu, border, teks primer/sekunder, aksen Hari Ini, Libur Nasional, dan Cuti Bersama.
  - Verifikasi kontras teks/latar minimal `4.5:1` (WCAG AA) di ketiga tema (`antislop` R-25). Khusus tema `Vice`, gunakan aksen cyan/magenta secara terarah tanpa efek glow berlebihan.
  - Simpan pilihan tema di `localStorage` (`uc-c:theme`) menggunakan `useSyncExternalStore` dan script inisialisasi ringan di `layout.tsx` agar tidak terjadi flash tema saat reload.
  - Tambahkan pemilih tema di TopBar `CalendarWorkspace`.

### Fase 2: Integrasi API Kalender Lifetime (Tanpa Hardcode Tanggal) & Manajemen Event
- **Prinsip Lifetime (Zero-Hardcode):**
  - Data hari libur nasional dan cuti bersama untuk tahun apa pun (`year` dinamis, tidak terbatas 2025/2026) diambil secara **dinamis melalui server-side API** dengan urutan prioritas:
    1. **Upstream kustom (opsional via env server):** `CALENDAR_API_URL` (+ `CALENDAR_API_KEY`) jika disetel.
    2. **Dayoff API Indonesia (`https://dayoffapi.vercel.app/api?year={year}`):** Sumber utama gratis untuk libur nasional + cuti bersama Indonesia (`{ tanggal, keterangan, is_cuti }`, dengan normalisasi padding tanggal `YYYY-M-D` -> `YYYY-MM-DD`).
    3. **Nager.Date API (`https://date.nager.at/api/v3/PublicHolidays/{year}/ID`):** Fallback otomatis untuk tahun-tahun jauh ke depan (misalnya 2027, 2030, dst.) bila Dayoff API belum merilis tahun tersebut.
    4. **Offline fallback:** Bila seluruh jaringan/upstream gagal, kembalikan status `source: "fallback"` dan tampilkan state error + tombol `Coba Lagi` di UI jika tahun belum tersedia secara offline.
  - **Kontrak data mengikuti referensi `kalenderku.id`:**
    - Seluruh sumber di atas dinormalisasi di server ke format `{ date: "YYYY-MM-DD", name: string, type: "national" | "cuti", description: string }`.
    - `navYears` dihitung dinamis relatif terhadap tahun aktif (misalnya `[year - 2 .. year + 2]`, plus bebas input/stepper ke tahun mana pun).
    - Cache server (`revalidate: 86400` / 24 jam per tahun) agar respons cepat dan tidak membebani upstream.
- **File target:** `src/app/api/calendar/route.ts`, `src/app/api/events/route.ts`, `src/app/api/events/[id]/route.ts`, `src/lib/calendar-api.ts`, `src/lib/events-store.ts`, `docs/api.md`.
- **Detail:**
  - **Server-side boundary:** Route Handler Next.js menjadi satu-satunya boundary API. Kredensial (`CALENDAR_API_KEY`, dll.) hanya dibaca di server (`process.env`) dan tidak pernah masuk ke bundle client (`NEXT_PUBLIC_*` dilarang untuk secret).
  - **Endpoint & format data** (didokumentasikan di `docs/api.md`):
    - `GET /api/calendar?year=YYYY`: mengembalikan `{ year, navYears, source, holidays, events }`.
    - `POST /api/events`: membuat event baru (`title`, `date`, `startTime?`, `endTime?`, `notes?`) dengan validasi input (400 jika invalid).
    - `PATCH /api/events/[id]` & `DELETE /api/events/[id]`: ubah dan hapus event.
  - **State UI & ketahanan input (`antislop` R-27):**
    - State **loading** (indikator/skeleton stabil tanpa layout shift), **empty**, dan **error** (pesan jelas + tombol `Coba Lagi`).
    - Jika `POST`/`PATCH` gagal, form event **tidak menutup** dan **tidak menghapus input pengguna** sehingga bisa langsung diperbaiki atau dikirim ulang.
  - **Pengujian:** Tambahkan `src/lib/calendar-api.test.ts` untuk menguji skenario sukses (`GET`, `POST`, `PATCH`, `DELETE`, normalisasi tanggal `YYYY-M-D` -> `YYYY-MM-DD`, fallback Dayoff -> Nager.Date) dan skenario gagal (network error, status 4xx/5xx, serta verifikasi state error/input tetap aman).

### Fase 3: Multi-Layout Kalender (`Month`, `Week`, `Day`, `Agenda`, + `Year`)
- **File target:** `src/lib/calendar.ts`, `src/components/CalendarWorkspace.tsx`, `src/components/layouts/MonthLayout.tsx`, `src/components/layouts/WeekLayout.tsx`, `src/components/layouts/DayLayout.tsx`, `src/components/layouts/AgendaLayout.tsx`, `src/components/EventDialog.tsx`.
- **Detail:**
  - Tambahkan helper murni di `src/lib/calendar.ts` untuk menghitung rentang minggu (`Sen`–`Min`), navigasi prev/next per layout, dan pengelompokan event per tanggal.
  - Tambahkan **Layout Switcher** di TopBar (`Year`, `Month`, `Week`, `Day`, `Agenda`) dengan sinkronisasi `selectedDate` saat berpindah layout.
  - Setiap layout menampilkan hari libur Indonesia + event dari API, serta mendukung klik tanggal/tombol untuk tambah atau ubah event.
  - **Empty state wajib:** Setiap layout (terutama `Day`, `Week`, dan `Agenda`) menampilkan empty state yang jelas beserta tombol aksi saat tidak ada event.
  - Pertahankan fitur **Popup Bulan**, **Pin ke Layar**, dan **Pop-out Window** pada tampilan `Year` & `Month`.

### Fase 4: Responsivitas Mobile & Tablet
- **File target:** `src/components/CalendarWorkspace.tsx`, seluruh komponen layout di `src/components/layouts/`, `src/components/MonthCard.tsx`.
- **Detail:**
  - Pastikan TopBar (logo, kontrol layout, kontrol tema, navigasi tanggal/tahun, zona waktu `WIB`/`WITA`/`WIT`, tombol tambah event) membungkus rapi tanpa horizontal overflow pada viewport mobile (`375px`) dan tablet (`768px`).
  - Pastikan seluruh tombol dan elemen interaktif memenuhi ukuran sentuh minimal `44x44px` di layar sentuh (`antislop` R-03).
  - Adaptasi layout untuk layar kecil:
    - `Month`: sel ringkas dengan indikator titik/jumlah event yang mudah diketuk.
    - `Week`: grid 7 hari yang adaptif (atau tampilan kolom hari ringkas yang nyaman di phone tanpa menggeser seluruh halaman).
    - `Day` & `Agenda`: daftar vertikal penuh dengan tombol aksi yang mudah dijangkau jempol.

### Fase 5: Optimasi Performa & Verifikasi Akhir (Delivery Gate)
- **Baseline & Pengukuran:**
  - Jalankan build produksi (`pnpm build` & `pnpm start`) lalu ukur **Lighthouse Mobile** sebagai baseline sebelum optimasi akhir dan sesudah optimasi, catat hasilnya. Target: **Performance >= 90** di mobile.
- **Optimasi yang dilakukan:**
  - Lazy-load komponen overlay berat (`MonthPopupDialog`, `PinnedMonthWindow`, `EventDialog`) dengan `next/dynamic` agar tidak dimuat di bundle awal.
  - Optimasi aset logo (`next/image` atau WebP terkompresi dengan dimensi eksplisit `width` & `height` untuk menjaga CLS = 0).
  - Kurangi render ulang yang tidak perlu saat berpindah tanggal/tema.
- **Verifikasi Delivery Gate:**
  - `pnpm lint`, `pnpm build`, dan seluruh test (`calendar.test.ts` + `calendar-api.test.ts`) lulus.
  - Uji manual/browser pada viewport `375px`, `768px`, `1280px`, zoom `200%`, navigasi keyboard (`Tab`, `Enter`, `Escape`), ketiga tema (`Light`, `Dark`, `Vice`), dan kelima layout (`Year`, `Month`, `Week`, `Day`, `Agenda`).
  - Cek konsol bebas error dan patuh aturan `antislop` (tidak ada karakter em dash pada copy UI, tidak ada kontrol placebo).
