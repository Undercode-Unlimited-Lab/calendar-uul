import type { IndonesianHoliday } from "../data/holidays-id";

export const WEEKDAY_LABELS = ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"] as const;

export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

export type IndonesiaZoneId = "WIB" | "WITA" | "WIT";

export const INDONESIA_ZONES: Record<
  IndonesiaZoneId,
  { id: IndonesiaZoneId; timeZone: string; label: string }
> = {
  WIB: { id: "WIB", timeZone: "Asia/Jakarta", label: "WIB (Sumatera, Jawa, Kalbar, Kalteng)" },
  WITA: { id: "WITA", timeZone: "Asia/Makassar", label: "WITA (Bali, NTB, NTT, Kalsel-Tim-Ut, Sulawesi)" },
  WIT: { id: "WIT", timeZone: "Asia/Jayapura", label: "WIT (Maluku, Papua)" },
};

export interface CalendarCell {
  isoDate: string;
  day: number;
  inMonth: boolean;
  isSaturday: boolean;
  isSunday: boolean;
  holiday: IndonesianHoliday | null;
}

function formatUtcIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/**
 * Generates a fixed 42-cell (6x7) Monday-first calendar grid so Sab & Min stay in the 2 rightmost columns.
 */
export function buildMonthGrid(
  year: number,
  monthIndex: number,
  holidayMap: Map<string, IndonesianHoliday>
): CalendarCell[] {
  const firstDow = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay();
  const mondayOffset = (firstDow + 6) % 7;
  const cells: CalendarCell[] = [];

  for (let i = 0; i < 42; i++) {
    const d = new Date(Date.UTC(year, monthIndex, 1 - mondayOffset + i));
    const isoDate = formatUtcIso(d);
    const col = i % 7;
    cells.push({
      isoDate,
      day: d.getUTCDate(),
      inMonth: d.getUTCFullYear() === year && d.getUTCMonth() === monthIndex,
      isSaturday: col === 5,
      isSunday: col === 6,
      holiday: holidayMap.get(isoDate) ?? null,
    });
  }

  return cells;
}

export function getTodayIsoInZone(zoneId: IndonesiaZoneId, now: Date = new Date()): string {
  const { timeZone } = INDONESIA_ZONES[zoneId];
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
