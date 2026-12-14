"use client";

import { ChevronRight, Maximize2, Pin, PinOff } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { getHolidaysForMonth, type IndonesianHoliday } from "@/data/holidays-id";
import { buildMonthGrid, MONTH_NAMES, WEEKDAY_LABELS } from "@/lib/calendar";
import { cn } from "@/lib/utils";

export type MonthCardVariant = "grid" | "popup" | "pinned" | "popout";

interface MonthCardProps {
  year: number;
  monthIndex: number;
  holidayMap: Map<string, IndonesianHoliday>;
  todayIso: string;
  variant?: MonthCardVariant;
  isPinned?: boolean;
  onOpenPopup?: (monthIndex: number) => void;
  onTogglePin?: (monthIndex: number) => void;
}

export function MonthCard({
  year,
  monthIndex,
  holidayMap,
  todayIso,
  variant = "grid",
  isPinned = false,
  onOpenPopup,
  onTogglePin,
}: MonthCardProps) {
  const monthName = MONTH_NAMES[monthIndex] ?? "";
  const monthNumber = String(monthIndex + 1).padStart(2, "0");
  const cells = buildMonthGrid(year, monthIndex, holidayMap);
  const monthHolidays = getHolidaysForMonth(year, monthIndex);
  const isCompact = variant === "pinned" || variant === "popout";
  const isLarge = variant === "popup";

  return (
    <article
      className={cn(
        "flex flex-col rounded-xl border bg-[#0a0e16] text-card-foreground transition-colors",
        variant === "grid" &&
          "border-white/9 p-4 hover:border-white/20",
        variant === "popup" &&
          "border-white/12 bg-[#0c111b]/95 p-5 backdrop-blur-md",
        variant === "pinned" &&
          "border-white/14 bg-[#0c111b]/92 p-3.5 backdrop-blur-md shadow-2xl shadow-black/70",
        variant === "popout" && "border-white/10 p-4"
      )}
    >
      {/* Header Bulan */}
      <div className="mb-3 flex items-center justify-between gap-2">
        {variant === "grid" && onOpenPopup ? (
          <button
            type="button"
            onClick={() => onOpenPopup(monthIndex)}
            aria-label={`Buka popup detail ${monthName} ${year}`}
            className="group -ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-left text-base font-semibold tracking-tight text-slate-100 transition-colors hover:bg-white/5 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa]"
          >
            <span>{monthName}</span>
            <ChevronRight
              aria-hidden="true"
              className="size-4 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-200"
            />
          </button>
        ) : (
          <div className="flex items-baseline gap-2">
            <h2
              className={cn(
                "font-semibold tracking-tight text-slate-100",
                isLarge ? "text-xl" : "text-base"
              )}
            >
              {monthName}
            </h2>
            {variant !== "grid" && (
              <span className="font-mono text-xs text-slate-400">{year}</span>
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
              className="inline-flex size-11 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-white/8 hover:text-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa] sm:size-8"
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
                "inline-flex size-11 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa] sm:size-8",
                isPinned
                  ? "bg-blue-500/20 text-[#60a5fa] hover:bg-blue-500/30"
                  : "text-slate-400 hover:bg-white/8 hover:text-slate-100"
              )}
            >
              {isPinned ? (
                <PinOff aria-hidden="true" className="size-3.5" />
              ) : (
                <Pin aria-hidden="true" className="size-3.5" />
              )}
            </button>
          )}

          <span className="ml-1 font-mono text-xs font-medium text-slate-400 tabular-nums">
            {monthNumber}
          </span>
        </div>
      </div>

      {/* Grid Tanggal: Senin - Minggu (Sabtu & Minggu di 2 kolom kanan) */}
      <div className="rounded-lg border border-white/6 bg-[#070a10] p-2.5">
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
                idx === 6 && "text-[#ef4444]",
                idx === 5 && "text-[#94a3b8]",
                idx < 5 && "text-slate-300"
              )}
            >
              {dayLabel}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((cell) => {
            const isToday = cell.isoDate === todayIso;
            const holiday = cell.inMonth ? cell.holiday : null;
            const isNational = holiday?.category === "national";
            const isJointLeave = holiday?.category === "joint_leave";

            const cellBadge = (
              <span
                aria-label={
                  holiday
                    ? `${cell.day} ${monthName} ${year}: ${holiday.name}`
                    : isToday
                      ? `${cell.day} ${monthName} ${year}: Hari ini`
                      : undefined
                }
                className={cn(
                  "mx-auto flex items-center justify-center rounded-full font-mono tabular-nums transition-colors",
                  isLarge ? "size-9 text-sm" : isCompact ? "size-7 text-xs" : "size-8 text-xs",
                  !cell.inMonth && "text-[#7889a3]",
                  cell.inMonth &&
                    !holiday &&
                    cell.isSunday &&
                    "font-semibold text-[#ef4444]",
                  cell.inMonth &&
                    !holiday &&
                    cell.isSaturday &&
                    !cell.isSunday &&
                    "text-[#94a3b8]",
                  cell.inMonth &&
                    !holiday &&
                    !cell.isSunday &&
                    !cell.isSaturday &&
                    "text-slate-200",
                  isNational && "bg-[#dc2626] font-bold text-white",
                  isJointLeave && "bg-[#fca5a5] font-bold text-[#1f0909]",
                  isToday &&
                    !holiday &&
                    "ring-2 ring-[#60a5fa] bg-[#172554]/60 font-bold text-white",
                  isToday && holiday && "ring-2 ring-[#60a5fa] ring-offset-2 ring-offset-[#070a10]"
                )}
              >
                {cell.day}
              </span>
            );

            if (!holiday) {
              return (
                <div key={cell.isoDate} className="flex items-center justify-center py-0.5">
                  {cellBadge}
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
                        className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60a5fa]"
                        aria-label={`${cell.day} ${monthName}: ${holiday.name}`}
                      >
                        {cellBadge}
                      </button>
                    }
                  />
                  <TooltipContent side="top" className="bg-[#0c111b] text-slate-100 ring-1 ring-white/15">
                    <span className="font-medium">{holiday.name}</span>
                  </TooltipContent>
                </Tooltip>
              </div>
            );
          })}
        </div>
      </div>

      {/* Daftar Keterangan Libur */}
      <div className={cn("mt-3 flex flex-col gap-1.5", isLarge ? "text-sm" : "text-xs")}>
        {monthHolidays.length === 0 ? (
          <p className="py-1 text-slate-400">
            Tidak ada hari libur nasional pada bulan ini.
          </p>
        ) : (
          monthHolidays.map((h) => {
            const dayNum = Number(h.date.slice(8, 10));
            const isNational = h.category === "national";
            return (
              <div
                key={h.date}
                className="flex items-start gap-2.5 leading-snug text-slate-200"
              >
                <span className="w-5 shrink-0 text-right font-mono font-semibold text-slate-100 tabular-nums">
                  {dayNum}
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "mt-0.5 h-3.5 w-0.5 shrink-0 rounded-full",
                    isNational ? "bg-[#dc2626]" : "bg-[#fca5a5]"
                  )}
                />
                <span className="min-w-0 flex-1 text-slate-300">
                  {h.name}
                  {!isNational && isLarge && (
                    <span className="ml-1.5 text-[11px] font-medium text-[#fca5a5]">
                      (Cuti Bersama)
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
