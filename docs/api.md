# Dokumentasi API Kalender (`uc-c`)

Seluruh komunikasi API dijalankan melalui Route Handler Next.js di sisi server sehingga kredensial upstream (jika digunakan) tidak pernah terekspos ke kode client.

## Konfigurasi Server (Opsional)

Atur variabel lingkungan berikut hanya di sisi server (`.env.local` atau environment deployment, **jangan** gunakan prefix `NEXT_PUBLIC_`):

- `CALENDAR_API_URL`: URL endpoint API libur kustom (opsional, mendukung placeholder `{year}`).
- `CALENDAR_API_KEY`: API key untuk endpoint kustom (dikirim via header `x-api-key` dan `Authorization: Bearer ...`).

Jika `CALENDAR_API_URL` tidak disetel, server otomatis mengambil data libur nasional & cuti bersama secara dinamis dari `https://dayoffapi.vercel.app/api?year={year}` dengan fallback ke `https://date.nager.at/api/v3/PublicHolidays/{year}/ID` dan fallback offline.

---

## Endpoint

### `GET /api/calendar?year=YYYY`

Mengambil daftar hari libur resmi (`national`) dan cuti bersama (`cuti`) yang dinormalisasi ke struktur `kalenderku.id` untuk tahun `YYYY` (`1970`–`2100`).

**Contoh Respons (`200 OK`):**
```json
{
  "year": 2026,
  "navYears": [2024, 2025, 2026, 2027, 2028],
  "source": "dayoffapi",
  "holidays": [
    {
      "date": "2026-01-01",
      "name": "Tahun Baru 2026 Masehi",
      "type": "national",
      "description": "Libur Nasional: Tahun Baru 2026 Masehi (Kamis, 1 Januari 2026)"
    },
    {
      "date": "2026-02-16",
      "name": "Cuti Bersama Tahun Baru Imlek 2577 Kongzili",
      "type": "cuti",
      "description": "Cuti Bersama: Cuti Bersama Tahun Baru Imlek 2577 Kongzili (Senin, 16 Februari 2026)"
    }
  ]
}
```
