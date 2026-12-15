export type HolidayType = "national" | "cuti";

export interface CalendarHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  type: HolidayType;
  description: string;
}

export type CalendarDataSource = "custom" | "dayoffapi" | "nager" | "fallback";

export interface CalendarApiResponse {
  year: number;
  navYears: number[];
  source: CalendarDataSource;
  holidays: CalendarHoliday[];
  warning?: string;
}

export function normalizeIsoDate(raw: string): string | null {
  const match = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function buildNavYears(year: number): number[] {
  return [year - 2, year - 1, year, year + 1, year + 2];
}

export function normalizeDayoffHolidays(raw: unknown): CalendarHoliday[] {
  if (!Array.isArray(raw)) return [];
  const results: CalendarHoliday[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const date = typeof record.tanggal === "string" ? normalizeIsoDate(record.tanggal) : null;
    const name = typeof record.keterangan === "string" ? record.keterangan.trim() : "";
    if (!date || !name) continue;
    const isCuti = Boolean(record.is_cuti) || /cuti bersama|cuti\b/i.test(name);
    const kindLabel = isCuti ? "Cuti Bersama" : "Libur Nasional";
    const display =
      typeof record.tanggal_display === "string" && record.tanggal_display.trim()
        ? record.tanggal_display.trim()
        : "";
    results.push({
      date,
      name,
      type: isCuti ? "cuti" : "national",
      description: display ? `${kindLabel}: ${name} (${display})` : `${kindLabel}: ${name}`,
    });
  }
  return results;
}

export function normalizeNagerHolidays(raw: unknown): CalendarHoliday[] {
  if (!Array.isArray(raw)) return [];
  const results: CalendarHoliday[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const date = typeof record.date === "string" ? normalizeIsoDate(record.date) : null;
    const localName = typeof record.localName === "string" ? record.localName.trim() : "";
    const engName = typeof record.name === "string" ? record.name.trim() : "";
    const name = localName || engName;
    if (!date || !name) continue;
    const isCuti = /cuti/i.test(name);
    const kindLabel = isCuti ? "Cuti Bersama" : "Libur Nasional";
    results.push({
      date,
      name,
      type: isCuti ? "cuti" : "national",
      description:
        engName && engName !== name
          ? `${kindLabel}: ${name} (${engName})`
          : `${kindLabel}: ${name}`,
    });
  }
  return results;
}

export function normalizeCustomHolidays(raw: unknown): CalendarHoliday[] {
  const list = Array.isArray(raw)
    ? raw
    : raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).holidays)
      ? ((raw as Record<string, unknown>).holidays as unknown[])
      : raw && typeof raw === "object" && Array.isArray((raw as Record<string, unknown>).data)
        ? ((raw as Record<string, unknown>).data as unknown[])
        : [];

  const results: CalendarHoliday[] = [];
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const rawDate =
      typeof record.date === "string"
        ? record.date
        : typeof record.tanggal === "string"
          ? record.tanggal
          : "";
    const date = normalizeIsoDate(rawDate);
    const rawName =
      typeof record.name === "string"
        ? record.name
        : typeof record.keterangan === "string"
          ? record.keterangan
          : "";
    const name = rawName.trim();
    if (!date || !name) continue;
    const rawType = record.type ?? record.category;
    const isCuti =
      rawType === "cuti" ||
      rawType === "joint_leave" ||
      Boolean(record.is_cuti) ||
      /cuti bersama|cuti\b/i.test(name);
    const kindLabel = isCuti ? "Cuti Bersama" : "Libur Nasional";
    const description =
      typeof record.description === "string" && record.description.trim()
        ? record.description.trim()
        : `${kindLabel}: ${name}`;
    results.push({
      date,
      name,
      type: isCuti ? "cuti" : "national",
      description,
    });
  }
  return results;
}

export function buildHolidayMap(holidays: CalendarHoliday[]): Map<string, CalendarHoliday> {
  const map = new Map<string, CalendarHoliday>();
  for (const item of holidays) {
    map.set(item.date, item);
  }
  return map;
}

export async function fetchCalendarData(
  year: number,
  fetchImpl: typeof fetch = fetch
): Promise<CalendarApiResponse> {
  const res = await fetchImpl(`/api/calendar?year=${year}`, {
    method: "GET",
    headers: { Accept: "application/json" },
  });

  let payload: unknown = null;
  try {
    payload = await res.json();
  } catch {
    if (!res.ok) {
      throw new Error(`Permintaan gagal dengan status ${res.status}.`);
    }
    throw new Error("Respons server tidak valid.");
  }

  if (!res.ok) {
    const message =
      payload &&
      typeof payload === "object" &&
      "error" in payload &&
      typeof (payload as Record<string, unknown>).error === "string"
        ? ((payload as Record<string, unknown>).error as string)
        : `Permintaan gagal dengan status ${res.status}.`;
    throw new Error(message);
  }

  return payload as CalendarApiResponse;
}
