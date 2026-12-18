"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight, Palette, RefreshCw } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getHolidaysForYearFallback } from "@/data/holidays-id";
import {
  buildHolidayMap,
  fetchCalendarData,
  type CalendarApiResponse,
  type CalendarHoliday,
} from "@/lib/calendar-api";
import {
  addMonthsIso,
  getTodayIso,
  MONTH_NAMES,
  type CalendarLayoutMode,
} from "@/lib/calendar";
import { cn } from "@/lib/utils";
import { MonthCard } from "./MonthCard";
import { usePopoutMonth, type PinnedMonthItem } from "./PinnedMonthWindow";

const MonthPopupDialog = dynamic(
  () => import("./MonthPopupDialog").then((m) => m.MonthPopupDialog),
  { ssr: false }
);
const PinnedMonthWindow = dynamic(
  () => import("./PinnedMonthWindow").then((m) => m.PinnedMonthWindow),
  { ssr: false }
);
const MonthLayout = dynamic(
  () => import("./layouts/MonthLayout").then((m) => m.MonthLayout)
);

type ThemeMode = "dark" | "light" | "vice";

const PIN_STORAGE_KEY = "uc-c:pinned-months";
const THEME_STORAGE_KEY = "uc-c:theme";
const STORAGE_EVENT = "uc-c:storage";
const EMPTY_PINS: PinnedMonthItem[] = [];

const LAYOUT_OPTIONS: { id: CalendarLayoutMode; label: string }[] = [
  { id: "year", label: "Tahun" },
  { id: "month", label: "Bulan" },
];

let cachedPinsRaw: string | null = null;
let cachedPinsParsed: PinnedMonthItem[] = EMPTY_PINS;

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(STORAGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getPinnedSnapshot(): PinnedMonthItem[] {
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY);
    if (raw === cachedPinsRaw) return cachedPinsParsed;
    cachedPinsRaw = raw;
    if (!raw) {
      cachedPinsParsed = EMPTY_PINS;
      return cachedPinsParsed;
    }
    const parsed = JSON.parse(raw);
    cachedPinsParsed = Array.isArray(parsed)
      ? parsed.filter(
          (item): item is PinnedMonthItem =>
            typeof item?.year === "number" &&
            typeof item?.monthIndex === "number" &&
            item.monthIndex >= 0 &&
            item.monthIndex <= 11
        )
      : EMPTY_PINS;
    return cachedPinsParsed;
  } catch {
    return EMPTY_PINS;
  }
}

function getPinnedServerSnapshot(): PinnedMonthItem[] {
  return EMPTY_PINS;
}

function getThemeSnapshot(): ThemeMode {
  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    return saved === "light" || saved === "dark" || saved === "vice" ? saved : "dark";
  } catch {
    return "dark";
  }
}

interface CalendarWorkspaceProps {
  initialYear: number;
  initialTodayIso: string;
  popoutTarget?: PinnedMonthItem | null;
}

export function CalendarWorkspace({
  initialYear,
  initialTodayIso,
  popoutTarget = null,
}: CalendarWorkspaceProps) {
  const [selectedDate, setSelectedDate] = useState(initialTodayIso);
  const [layout, setLayout] = useState<CalendarLayoutMode>("year");
  const [popupMonth, setPopupMonth] = useState<number | null>(null);

  const [calendarByYear, setCalendarByYear] = useState<Record<number, CalendarApiResponse>>({});
  const [errorByYear, setErrorByYear] = useState<Record<number, string | null>>({});
  const [reloadNonce, setReloadNonce] = useState(0);

  const year = Number(selectedDate.slice(0, 4)) || initialYear;
  const monthIndex = (Number(selectedDate.slice(5, 7)) || 1) - 1;

  const isClient = useSyncExternalStore(
    subscribeStorage,
    () => true,
    () => false
  );

  const pinnedMonths = useSyncExternalStore(
    subscribeStorage,
    getPinnedSnapshot,
    getPinnedServerSnapshot
  );

  const theme = useSyncExternalStore(
    subscribeStorage,
    getThemeSnapshot,
    () => "dark" as ThemeMode
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.classList.toggle("dark", theme !== "light");
  }, [theme]);

  const todayIso = isClient ? getTodayIso() : initialTodayIso;

  useEffect(() => {
    if (popoutTarget) return;
    let cancelled = false;

    fetchCalendarData(year)
      .then((data) => {
        if (cancelled) return;
        setCalendarByYear((prev) => ({ ...prev, [year]: data }));
        setErrorByYear((prev) => ({ ...prev, [year]: null }));
      })
      .catch((err) => {
        if (cancelled) return;
        const msg =
          err instanceof Error
            ? err.message
            : `Gagal memuat data kalender tahun ${year}.`;
        setErrorByYear((prev) => ({ ...prev, [year]: msg }));
      });

    return () => {
      cancelled = true;
    };
  }, [year, reloadNonce, popoutTarget]);

  const activeData = calendarByYear[year];
  const holidays: CalendarHoliday[] = useMemo(
    () => activeData?.holidays ?? getHolidaysForYearFallback(year),
    [activeData, year]
  );
  const holidayMap = useMemo(() => buildHolidayMap(holidays), [holidays]);

  const holidayMapByYear = useMemo(() => {
    const out: Record<number, Map<string, CalendarHoliday>> = {};
    for (const [yKey, payload] of Object.entries(calendarByYear)) {
      out[Number(yKey)] = buildHolidayMap(payload.holidays);
    }
    return out;
  }, [calendarByYear]);

  const { openPopout, pipPortal, pipMediaNodes, popoutError, clearPopoutError } =
    usePopoutMonth(todayIso, theme, holidayMapByYear);

  // Standalone view when opened via fallback window.open(?popout=YYYY-MM)
  if (popoutTarget) {
    const popoutMap = buildHolidayMap(getHolidaysForYearFallback(popoutTarget.year));
    return (
      <main className="min-h-dvh p-3">
        <MonthCard
          year={popoutTarget.year}
          monthIndex={popoutTarget.monthIndex}
          holidayMap={popoutMap}
          todayIso={todayIso}
          variant="popout"
        />
      </main>
    );
  }

  function handleThemeChange(nextTheme: ThemeMode) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }

  function handleTogglePin(
    targetMonthIndex: number,
    targetYear: number = year,
    launchFloating: boolean = false
  ) {
    const exists = pinnedMonths.some(
      (item) => item.year === targetYear && item.monthIndex === targetMonthIndex
    );
    const nextPins = exists
      ? pinnedMonths.filter(
          (item) => !(item.year === targetYear && item.monthIndex === targetMonthIndex)
        )
      : [...pinnedMonths, { year: targetYear, monthIndex: targetMonthIndex }];

    try {
      window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(nextPins));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors
    }

    if (!exists && launchFloating) {
      void openPopout(targetYear, targetMonthIndex);
    }
  }

  function handleStepPeriod(direction: -1 | 1) {
    if (layout === "year") {
      setSelectedDate((prev) => addMonthsIso(prev, direction * 12));
    } else {
      setSelectedDate((prev) => addMonthsIso(prev, direction));
    }
  }

  const periodLabel =
    layout === "year" ? String(year) : `${MONTH_NAMES[monthIndex]} ${year}`;

  const apiError = errorByYear[year] ?? null;
  const isLoading = !activeData && !apiError;

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
      {/* Header Utama */}
      <header className="mb-5 flex flex-col gap-4 border-b border-border pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Image
              src="/images/logo.jpg"
              alt="Logo UnderCode Calendar"
              width={44}
              height={44}
              priority
              className="size-11 object-cover"
            />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold tracking-tight text-foreground sm:text-xl">
              uc-c <span className="font-normal text-muted-foreground">UnderCode Calendar</span>
            </h1>
            <p className="text-xs text-muted-foreground">
              Kalender Indonesia Senin-Minggu, penandaan tanggal merah nasional &amp; cuti bersama
            </p>
          </div>
        </div>

        <nav
          aria-label="Kontrol kalender"
          className="flex flex-wrap items-center gap-2 sm:gap-2.5"
        >
          {/* Stepper Periode */}
          <div className="flex items-center rounded-lg border border-border bg-card p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => handleStepPeriod(-1)}
              aria-label="Periode sebelumnya"
              className="size-11 text-muted-foreground hover:text-foreground sm:size-9"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Button>
            <span
              className="min-w-20 px-2 text-center font-mono text-xs font-semibold text-foreground tabular-nums sm:text-sm"
              aria-live="polite"
            >
              {periodLabel}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => handleStepPeriod(1)}
              aria-label="Periode berikutnya"
              className="size-11 text-muted-foreground hover:text-foreground sm:size-9"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </div>

          {/* Pemilih Tema */}
          <div className="flex items-center">
            <label htmlFor="theme-select" className="sr-only">
              Pilih tema tampilan
            </label>
            <Select
              value={theme}
              onValueChange={(val) => {
                if (val) handleThemeChange(val as ThemeMode);
              }}
            >
              <SelectTrigger
                id="theme-select"
                aria-label="Pilih tema visual"
                className="min-h-11 gap-1.5 bg-card text-foreground sm:min-h-9"
              >
                <Palette aria-hidden="true" className="size-4 text-[var(--accent-brand)]" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-border bg-popover text-popover-foreground">
                <SelectItem value="dark">Tema Dark</SelectItem>
                <SelectItem value="light">Tema Light</SelectItem>
                <SelectItem value="vice">Tema Vice</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </nav>
      </header>

      {/* Layout Switcher & Legenda */}
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="group"
          aria-label="Pilih layout kalender"
          className="inline-flex flex-wrap gap-1 rounded-xl border border-border bg-card p-1"
        >
          {LAYOUT_OPTIONS.map((opt) => {
            const active = layout === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => setLayout(opt.id)}
                className={cn(
                  "min-h-11 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-ring sm:min-h-8",
                  active
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full bg-[var(--holiday-national-bg)]"
            />
            <span>Libur Nasional</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full bg-[var(--holiday-joint-bg)]"
            />
            <span>Cuti Bersama</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full border-2 border-[var(--ring)] bg-[var(--today-bg)]"
            />
            <span>Hari Ini ({todayIso})</span>
          </span>
        </div>
      </div>

      {/* Status Loading / Error / Warning API */}
      {isLoading && (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-border bg-card px-4 py-3 text-xs text-muted-foreground"
        >
          <RefreshCw aria-hidden="true" className="size-3.5 animate-spin" />
          <span>Memuat data kalender tahun {year} dari API...</span>
        </div>
      )}

      {apiError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/40 bg-destructive/15 px-4 py-3 text-xs text-foreground"
        >
          <span>{apiError}</span>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              setErrorByYear((prev) => ({ ...prev, [year]: null }));
              setReloadNonce((n) => n + 1);
            }}
            className="min-h-11 gap-1.5 sm:min-h-8"
          >
            <RefreshCw aria-hidden="true" className="size-3.5" />
            <span>Coba Lagi</span>
          </Button>
        </div>
      )}

      {activeData?.warning && !apiError && (
        <div
          role="status"
          className="mb-4 rounded-xl border border-border bg-card px-4 py-2.5 text-xs text-muted-foreground"
        >
          {activeData.warning}
        </div>
      )}

      {/* Konten Utama Berdasarkan Layout */}
      <main className="flex-1 pb-24 sm:pb-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${layout}-${layout === "year" ? year : `${year}-${monthIndex}`}`}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
          >
            {layout === "year" && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 12 }, (_, idx) => {
                  const isPinned = pinnedMonths.some(
                    (item) => item.year === year && item.monthIndex === idx
                  );
                  return (
                    <MonthCard
                      key={`${year}-${idx}`}
                      year={year}
                      monthIndex={idx}
                      holidayMap={holidayMap}
                      todayIso={todayIso}
                      selectedDate={selectedDate}
                      isPinned={isPinned}
                      onOpenPopup={(m) => {
                        clearPopoutError();
                        setPopupMonth(m);
                      }}
                      onTogglePin={(m) => handleTogglePin(m, year, true)}
                      onSelectDate={(iso) => {
                        setSelectedDate(iso);
                        setLayout("month");
                      }}
                    />
                  );
                })}
              </div>
            )}

            {layout === "month" && (
              <MonthLayout
                year={year}
                monthIndex={monthIndex}
                selectedDate={selectedDate}
                todayIso={todayIso}
                holidayMap={holidayMap}
                onSelectDate={setSelectedDate}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-muted-foreground">
        <span>
          uc-c (UnderCode Calendar). Sumber data libur tahun {year}:{" "}
          <span className="font-mono">{activeData?.source ?? "memuat"}</span>.
        </span>
        <div className="flex flex-wrap items-center gap-4">
          <a
            href="https://kalenderku.id/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Inpired by https://kalenderku.id/
          </a>
          <a
            href="https://github.com/Undercode-Unlimited-Lab"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Undercode Unlimited Lab (GitHub)
          </a>
        </div>
      </footer>

      {/* Popup Detail Bulan (Lazy-loaded) */}
      {popupMonth !== null && (
        <MonthPopupDialog
          open={popupMonth !== null}
          year={year}
          monthIndex={popupMonth}
          holidayMap={holidayMap}
          todayIso={todayIso}
          isPinned={pinnedMonths.some(
            (item) => item.year === year && item.monthIndex === popupMonth
          )}
          popoutError={popoutError}
          onOpenChange={(open) => {
            if (!open) {
              setPopupMonth(null);
              clearPopoutError();
            }
          }}
          onTogglePin={(m) => handleTogglePin(m, year)}
          onPopout={(m) => openPopout(year, m)}
        />
      )}

      {/* Pinned Floating Window (Lazy-loaded) */}
      {pinnedMonths.length > 0 && (
        <PinnedMonthWindow
          pinnedMonths={pinnedMonths}
          holidayMapByYear={holidayMapByYear}
          todayIso={todayIso}
          onUnpin={(y, m) => handleTogglePin(m, y)}
          onPopout={(y, m) => openPopout(y, m)}
        />
      )}

      {/* Document & Video Picture-in-Picture Portal */}
      {pipMediaNodes}
      {pipPortal}
    </div>
  );
}
