import { getHolidaysForYearFallback } from "@/data/holidays-id";
import {
  normalizeCustomHolidays,
  normalizeDayoffHolidays,
  normalizeNagerHolidays,
  type CalendarDataSource,
  type CalendarHoliday,
} from "./calendar-api";

export interface HolidayResolution {
  holidays: CalendarHoliday[];
  source: CalendarDataSource;
  warning?: string;
}

function applyKnownCutiOverrides(year: number, holidays: CalendarHoliday[]): CalendarHoliday[] {
  const knownCutiDates = new Set(
    getHolidaysForYearFallback(year)
      .filter((h) => h.type === "cuti")
      .map((h) => h.date)
  );
  if (knownCutiDates.size === 0) return holidays;
  return holidays.map((h) => {
    if (h.type === "cuti" || !knownCutiDates.has(h.date)) return h;
    return {
      ...h,
      type: "cuti",
      description: h.description.replace(/^Libur Nasional:/, "Cuti Bersama:"),
    };
  });
}

export async function resolveHolidaysForYear(
  year: number,
  fetchImpl: typeof fetch = fetch
): Promise<HolidayResolution> {
  // 1. Optional custom upstream API configured via server-only env vars
  const customUrl = process.env.CALENDAR_API_URL?.trim();
  if (customUrl) {
    try {
      const targetUrl = customUrl.includes("{year}")
        ? customUrl.replaceAll("{year}", String(year))
        : `${customUrl}${customUrl.includes("?") ? "&" : "?"}year=${year}`;
      const headers: Record<string, string> = { Accept: "application/json" };
      const apiKey = process.env.CALENDAR_API_KEY?.trim();
      if (apiKey) {
        headers["x-api-key"] = apiKey;
        headers["Authorization"] = `Bearer ${apiKey}`;
      }
      const res = await fetchImpl(targetUrl, {
        headers,
        next: { revalidate: 86400 },
      } as RequestInit);
      if (res.ok) {
        const json = await res.json();
        const normalized = normalizeCustomHolidays(json);
        if (normalized.length > 0) {
          return { holidays: normalized, source: "custom" };
        }
      }
    } catch {
      // Fall through to public Indonesian holiday APIs
    }
  }

  // 2. Primary free lifetime Indonesian holiday + cuti bersama API (Dayoff API)
  try {
    const res = await fetchImpl(`https://dayoffapi.vercel.app/api?year=${year}`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
    } as RequestInit);
    if (res.ok) {
      const json = await res.json();
      const normalized = normalizeDayoffHolidays(json);
      if (normalized.length > 0) {
        return { holidays: applyKnownCutiOverrides(year, normalized), source: "dayoffapi" };
      }
    }
  } catch {
    // Fall through to Nager.Date
  }

  // 3. Global multi-year fallback (Nager.Date) for far-future or past years
  try {
    const res = await fetchImpl(`https://date.nager.at/api/v3/PublicHolidays/${year}/ID`, {
      headers: { Accept: "application/json" },
      next: { revalidate: 86400 },
    } as RequestInit);
    if (res.ok) {
      const json = await res.json();
      const normalized = normalizeNagerHolidays(json);
      if (normalized.length > 0) {
        return { holidays: applyKnownCutiOverrides(year, normalized), source: "nager" };
      }
    }
  } catch {
    // Fall through to offline fallback
  }

  // 4. Offline fallback
  const offline = getHolidaysForYearFallback(year);
  return {
    holidays: offline,
    source: "fallback",
    warning:
      offline.length > 0
        ? "Menggunakan data libur offline sementara karena API eksternal tidak dapat dijangkau."
        : `Data libur tahun ${year} tidak dapat dimuat dari API. Periksa koneksi lalu coba lagi.`,
  };
}
