import type { CalendarHoliday } from "./calendar-api";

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

export type CalendarLayoutMode = "year" | "month";

export interface CalendarCell {
  isoDate: string;
  day: number;
  inMonth: boolean;
  isSaturday: boolean;
  isSunday: boolean;
  holiday: CalendarHoliday | null;
}

export function formatUtcIso(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function parseIsoToUtcDate(isoDate: string): Date {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
}

export function addMonthsIso(isoDate: string, deltaMonths: number): string {
  const d = parseIsoToUtcDate(isoDate);
  const originalDay = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + deltaMonths);
  const daysInTargetMonth = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)
  ).getUTCDate();
  d.setUTCDate(Math.min(originalDay, daysInTargetMonth));
  return formatUtcIso(d);
}

export function formatIndonesianDate(isoDate: string): string {
  const d = parseIsoToUtcDate(isoDate);
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

/**
 * Generates a fixed 42-cell (6x7) Monday-first calendar grid so Sab & Min stay in the 2 rightmost columns.
 */
export function buildMonthGrid(
  year: number,
  monthIndex: number,
  holidayMap: Map<string, CalendarHoliday>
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

export function getTodayIso(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}
