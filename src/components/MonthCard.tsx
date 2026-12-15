"use client";

import { ChevronRight, Maximize2, Pin, PinOff } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { CalendarHoliday } from "@/lib/calendar-api";
import { buildMonthGrid, MONTH_NAMES, WEEKDAY_LABELS } from "@/lib/calendar";
import { cn } from "@/lib/utils";

export type MonthCardVariant = "grid" | "popup" | "pinned" | "popout";

interface MonthCardProps {
  year: number;
  monthIndex: number;
  holidayMap: Map<string, CalendarHoliday>;
  todayIso: string;
  selectedDate?: string;
  variant?: MonthCardVariant;
  isPinned?: boolean;
  onOpenPopup?: (monthIndex: number) => void;
  onTogglePin?: (monthIndex: number) => void;
  onSelectDate?: (isoDate: string) => void;
}

export function MonthCard({
  year,
  monthIndex,
  holidayMap,
  todayIso,
  selectedDate,
  variant = "grid",
  isPinned = false,
  onOpenPopup,
  onTogglePin,
  onSelectDate,
}: MonthCardProps) {
  const monthName = MONTH_NAMES[monthIndex] ?? "";
  const monthNumber = String(monthIndex + 1).padStart(2, "0");
  const cells = buildMonthGrid(year, monthIndex, holidayMap);
  const prefix = `${year}-${monthNumber}-`;
  const monthHolidays = Array.from(holidayMap.values())
    .filter((h) => h.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date));
  const isCompact = variant === "pinned" || variant === "popout";
  const isLarge = variant === "popup";

  return (
    <article
      className={cn(
        "flex flex-col rounded-xl border bg-card text-card-foreground transition-colors",
        variant === "grid" && "border-border p-4 hover:border-[var(--ring)]/45",
        variant === "popup" && "border-border bg-popover/95 p-5 backdrop-blur-md",
        variant === "pinned" && "border-border bg-popover/92 p-3.5 backdrop-blur-md shadow-2xl",
        variant === "popout" && "border-border p-4"
      )}
    >
      {/* Header Bulan */}
      <div className="mb-3 flex items-center justify-between gap-2">
        {variant === "grid" && onOpenPopup ? (
          <button
            type="button"
            onClick={() => onOpenPopup(monthIndex)}
            aria-label={`Buka popup detail ${monthName} ${year}`}
            className="group -ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-left text-base font-semibold tracking-tight text-foreground transition-colors hover:bg-accent/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <span>{monthName}</span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground"
            />
          </button>
        ) : (
          <div className="flex items-baseline gap-2">
            <h2
              className={cn(
                "font-semibold tracking-tight text-foreground",
                isLarge ? "text-xl" : "text-base"
              )}
            >
              {monthName}
            </h2>
            {variant !== "grid" && (
              <span className="font-mono text-xs text-muted-foreground">{year}</span>
            )}
          </div>
        )}

        <div className="flex items-center gap-1">
          {variant === "grid" && onOpenPopup && (
            <button
              type="button"
              onClick={() => onOpenPopup(monthIndex)}
              aria-label={`Popup ${monthName} ${year}`}
              title={`Popup ${monthName}`}
              className="inline-flex size-11 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-8"
            >
              <Maximize2 aria-hidden="true" className="size-3.5" />
            </button>
          )}

          {variant === "grid" && onTogglePin && (
            <button
              type="button"
              onClick={() => onTogglePin(monthIndex)}
              aria-label={isPinned ? `Lepas pin ${monthName}` : `Pin ${monthName} ke layar`}
              aria-pressed={isPinned}
              title={isPinned ? "Lepas pin bulan" : "Pin bulan ke window"}
              className={cn(
                "inline-flex size-11 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:size-8",
                isPinned
                  ? "bg-[var(--today-bg)] text-[var(--accent-brand)]"
                  : "text-muted-foreground hover:bg-accent hover:text-foreground"
              )}
            >
              {isPinned ? (
                <PinOff aria-hidden="true" className="size-3.5" />
              ) : (
                <Pin aria-hidden="true" className="size-3.5" />
              )}
            </button>
          )}

          <span className="ml-1 font-mono text-xs font-medium text-muted-foreground tabular-nums">
            {monthNumber}
          </span>
        </div>
      </div>

      {/* Grid Tanggal: Senin - Minggu (Sabtu & Minggu di 2 kolom kanan) */}
      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-2.5">
        <div
          className="mb-1.5 grid grid-cols-7 gap-1 text-center"
          role="row"
          aria-label="Hari dalam seminggu"
        >
          {WEEKDAY_LABELS.map((dayLabel, idx) => (
            <span
              key={dayLabel}
              className={cn(
                "py-1 text-[11px] font-semibold tracking-wide",
                idx === 6 && "text-[var(--sunday-fg)]",
                idx === 5 && "text-[var(--saturday-fg)]",
                idx < 5 && "text-card-foreground"
              )}
            >
              {dayLabel}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isToday = cell.isoDate === todayIso;
            const isSelected = cell.inMonth && selectedDate === cell.isoDate;
            const holiday = cell.inMonth ? cell.holiday : null;
            const isNational = holiday?.type === "national";
            const isCuti = holiday?.type === "cuti";

            const cellBadge = (
              <span
                className={cn(
                  "relative mx-auto flex items-center justify-center rounded-full font-mono tabular-nums transition-colors",
                  isLarge ? "size-9 text-sm" : isCompact ? "size-7 text-xs" : "size-8 text-xs",
                  !cell.inMonth && "text-[var(--outside-day)]",
                  cell.inMonth && !holiday && cell.isSunday && "font-semibold text-[var(--sunday-fg)]",
                  cell.inMonth &&
                    !holiday &&
                    cell.isSaturday &&
                    !cell.isSunday &&
                    "text-[var(--saturday-fg)]",
                  cell.inMonth &&
                    !holiday &&
                    !cell.isSunday &&
                    !cell.isSaturday &&
                    "text-card-foreground",
                  isNational &&
                    "bg-[var(--holiday-national-bg)] font-bold text-[var(--holiday-national-fg)]",
                  isCuti && "bg-[var(--holiday-joint-bg)] font-bold text-[var(--holiday-joint-fg)]",
                  isToday &&
                    !holiday &&
                    "bg-[var(--today-bg)] font-bold text-[var(--today-fg)] ring-2 ring-[var(--ring)]",
                  isToday && holiday && "ring-2 ring-[var(--ring)] ring-offset-2 ring-offset-[var(--surface-subtle)]",
                  isSelected && !isToday && "ring-2 ring-foreground/60"
                )}
              >
                {cell.day}
              </span>
            );

            if (!holiday && (!onSelectDate || !cell.inMonth)) {
              return (
                <div key={cell.isoDate} className="flex items-center justify-center py-0.5">
                  {cellBadge}
                </div>
              );
            }

            if (!holiday && onSelectDate && cell.inMonth) {
              return (
                <div key={cell.isoDate} className="flex items-center justify-center py-0.5">
                  <button
                    type="button"
                    onClick={() => onSelectDate(cell.isoDate)}
                    aria-label={`${cell.day} ${monthName} ${year}`}
                    className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {cellBadge}
                  </button>
                </div>
              );
            }

            return (
              <div key={cell.isoDate} className="flex items-center justify-center py-0.5">
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        onClick={() => onSelectDate?.(cell.isoDate)}
                        className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        aria-label={`${cell.day} ${monthName} ${year}: ${holiday?.name} (${holiday?.type === "cuti" ? "Cuti Bersama" : "Libur Nasional"})`}
                      >
                        {cellBadge}
                      </button>
                    }
                  />
                  <TooltipContent side="top" className="border border-border bg-popover text-popover-foreground">
                    <span className="font-medium">
                      {holiday?.name}
                      {holiday?.type === "cuti" ? " (Cuti Bersama)" : ""}
                    </span>
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daftar Keterangan Libur & Cuti */}
      <div className={cn("mt-3 flex flex-col gap-1.5", isLarge ? "text-sm" : "text-xs")}>
        {monthHolidays.length === 0 ? (
          <p className="py-1 text-muted-foreground">
            Tidak ada hari libur nasional pada bulan ini.
          </p>
        ) : (
          monthHolidays.map((h) => {
            const dayNum = Number(h.date.slice(8, 10));
            const isNational = h.type === "national";
            return (
              <div
                key={`${h.date}-${h.name}`}
                className="flex items-start gap-2.5 leading-snug text-card-foreground"
              >
                <span className="w-5 shrink-0 text-right font-mono font-semibold text-foreground tabular-nums">
                  {dayNum}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 h-3.5 w-1 shrink-0 rounded-full",
                    isNational
                      ? "bg-[var(--holiday-national-bg)]"
                      : "bg-[var(--holiday-joint-bg)]"
                  )}
                />
                <span className="min-w-0 flex-1 text-muted-foreground">
                  {h.name}
                  {!isNational && (
                    <span className="ml-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold bg-[var(--holiday-joint-bg)] text-[var(--holiday-joint-fg)]">
                      Cuti
                    </span>
                  )}
                </span>
              </div>
            );
          })
        )}
      </div>
    </article>
  );
}
