"use client";

import type { CalendarHoliday } from "@/lib/calendar-api";
import {
  buildMonthGrid,
  formatIndonesianDate,
  MONTH_NAMES,
  WEEKDAY_LABELS,
} from "@/lib/calendar";
import { cn } from "@/lib/utils";

interface MonthLayoutProps {
  year: number;
  monthIndex: number;
  selectedDate: string;
  todayIso: string;
  holidayMap: Map<string, CalendarHoliday>;
  onSelectDate: (isoDate: string) => void;
}

export function MonthLayout({
  year,
  monthIndex,
  selectedDate,
  todayIso,
  holidayMap,
  onSelectDate,
}: MonthLayoutProps) {
  const cells = buildMonthGrid(year, monthIndex, holidayMap);
  const selectedHoliday = holidayMap.get(selectedDate) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <section
        aria-label={`Kalender bulanan ${MONTH_NAMES[monthIndex]} ${year}`}
        className="rounded-xl border border-border bg-card p-3 sm:p-4"
      >
        <div className="mb-2 grid grid-cols-7 gap-1 text-center">
          {WEEKDAY_LABELS.map((label, idx) => (
            <span
              key={label}
              className={cn(
                "py-1.5 text-xs font-semibold tracking-wide",
                idx === 6 && "text-[var(--sunday-fg)]",
                idx === 5 && "text-[var(--saturday-fg)]",
                idx < 5 && "text-muted-foreground"
              )}
            >
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
          {cells.map((cell) => {
            const isToday = cell.isoDate === todayIso;
            const isSelected = cell.isoDate === selectedDate;
            const holiday = cell.inMonth ? cell.holiday : null;

            return (
              <div
                key={cell.isoDate}
                className={cn(
                  "flex min-h-14 flex-col rounded-lg border p-1 transition-colors sm:min-h-24 sm:p-2",
                  cell.inMonth
                    ? "border-[var(--border-subtle)] bg-[var(--surface-subtle)]"
                    : "border-transparent bg-transparent opacity-50",
                  isSelected && "border-[var(--ring)] ring-1 ring-[var(--ring)]"
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelectDate(cell.isoDate)}
                  aria-label={`${formatIndonesianDate(cell.isoDate)}${holiday ? `, ${holiday.name}` : ""}`}
                  className="flex min-h-8 w-full items-center justify-between rounded px-1 text-left focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span
                    className={cn(
                      "inline-flex size-7 items-center justify-center rounded-full font-mono text-xs tabular-nums",
                      !cell.inMonth && "text-[var(--outside-day)]",
                      cell.inMonth && !holiday && cell.isSunday && "font-semibold text-[var(--sunday-fg)]",
                      cell.inMonth && !holiday && cell.isSaturday && "text-[var(--saturday-fg)]",
                      holiday?.type === "national" &&
                        "bg-[var(--holiday-national-bg)] font-bold text-[var(--holiday-national-fg)]",
                      holiday?.type === "cuti" &&
                        "bg-[var(--holiday-joint-bg)] font-bold text-[var(--holiday-joint-fg)]",
                      isToday &&
                        !holiday &&
                        "bg-[var(--today-bg)] font-bold text-[var(--today-fg)] ring-1 ring-[var(--ring)]"
                    )}
                  >
                    {cell.day}
                  </span>
                </button>

                {holiday && (
                  <div className="mt-1 hidden sm:block">
                    <span
                      className={cn(
                        "block truncate rounded px-1.5 py-0.5 text-[11px] font-medium",
                        holiday.type === "national"
                          ? "bg-[var(--holiday-national-bg)] text-[var(--holiday-national-fg)]"
                          : "bg-[var(--holiday-joint-bg)] text-[var(--holiday-joint-fg)]"
                      )}
                      title={holiday.description}
                    >
                      {holiday.name}
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <section
        aria-label="Detail tanggal terpilih"
        className="rounded-xl border border-border bg-card p-4"
      >
        <h2 className="text-base font-semibold text-foreground">
          {formatIndonesianDate(selectedDate)}
        </h2>
        {selectedHoliday ? (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 text-xs font-semibold",
                selectedHoliday.type === "national"
                  ? "bg-[var(--holiday-national-bg)] text-[var(--holiday-national-fg)]"
                  : "bg-[var(--holiday-joint-bg)] text-[var(--holiday-joint-fg)]"
              )}
            >
              {selectedHoliday.type === "cuti" ? "Cuti Bersama" : "Libur Nasional"}
            </span>
            <span className="text-sm text-foreground">{selectedHoliday.name}</span>
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted-foreground">
            Tidak ada hari libur nasional atau cuti bersama pada tanggal ini.
          </p>
        )}
      </section>
    </div>
  );
}
