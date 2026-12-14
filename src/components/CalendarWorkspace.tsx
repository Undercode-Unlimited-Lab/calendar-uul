"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getHolidayMapForYear, hasOfficialHolidayData } from "@/data/holidays-id";
import {
  getTodayIsoInZone,
  INDONESIA_ZONES,
  type IndonesiaZoneId,
} from "@/lib/calendar";
import { MonthCard } from "./MonthCard";
import { MonthPopupDialog } from "./MonthPopupDialog";
import {
  PinnedMonthWindow,
  usePopoutMonth,
  type PinnedMonthItem,
} from "./PinnedMonthWindow";

const PIN_STORAGE_KEY = "uc-c:pinned-months";
const ZONE_STORAGE_KEY = "uc-c:indonesia-zone";
const STORAGE_EVENT = "uc-c:storage";
const EMPTY_PINS: PinnedMonthItem[] = [];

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

function getZoneSnapshot(fallback: IndonesiaZoneId): IndonesiaZoneId {
  try {
    const saved = window.localStorage.getItem(ZONE_STORAGE_KEY) as IndonesiaZoneId | null;
    return saved && saved in INDONESIA_ZONES ? saved : fallback;
  } catch {
    return fallback;
  }
}

interface CalendarWorkspaceProps {
  initialYear: number;
  initialZone?: IndonesiaZoneId;
  initialTodayIso: string;
  popoutTarget?: PinnedMonthItem | null;
}

export function CalendarWorkspace({
  initialYear,
  initialZone = "WIB",
  initialTodayIso,
  popoutTarget = null,
}: CalendarWorkspaceProps) {
  const [year, setYear] = useState(initialYear);
  const [popupMonth, setPopupMonth] = useState<number | null>(null);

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

  const storedZone = useSyncExternalStore(
    subscribeStorage,
    () => getZoneSnapshot(initialZone),
    () => initialZone
  );

  const zoneId = popoutTarget ? initialZone : storedZone;
  const todayIso = isClient ? getTodayIsoInZone(zoneId) : initialTodayIso;

  const holidayMap = useMemo(() => getHolidayMapForYear(year), [year]);
  const hasOfficialData = hasOfficialHolidayData(year);

  const { openPopout, pipPortal, pipMediaNodes, popoutError, clearPopoutError } =
    usePopoutMonth(todayIso, zoneId);

  // Standalone view when opened via fallback window.open(?popout=YYYY-MM)
  if (popoutTarget) {
    const popoutMap = getHolidayMapForYear(popoutTarget.year);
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

  function handleZoneChange(nextZone: IndonesiaZoneId) {
    try {
      window.localStorage.setItem(ZONE_STORAGE_KEY, nextZone);
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors
    }
  }

  function handleTogglePin(monthIndex: number, targetYear: number = year, launchFloating: boolean = false) {
    const exists = pinnedMonths.some(
      (item) => item.year === targetYear && item.monthIndex === monthIndex
    );
    const nextPins = exists
      ? pinnedMonths.filter(
          (item) => !(item.year === targetYear && item.monthIndex === monthIndex)
        )
      : [...pinnedMonths, { year: targetYear, monthIndex }];

    try {
      window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(nextPins));
      window.dispatchEvent(new Event(STORAGE_EVENT));
    } catch {
      // Ignore storage write errors
    }

    if (!exists && launchFloating) {
      void openPopout(targetYear, monthIndex);
    }
  }

  function handleJumpToday() {
    const currentYear = Number(getTodayIsoInZone(zoneId).slice(0, 4));
    if (!Number.isNaN(currentYear)) {
      setYear(currentYear);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-6 lg:px-8">
      {/* Header Utama */}
      <header className="mb-6 flex flex-col gap-4 border-b border-white/10 pb-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3.5">
          <div className="relative shrink-0 overflow-hidden rounded-xl border border-white/15 bg-[#05070b] shadow-[0_0_24px_rgba(59,130,246,0.22)]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/logo.jpg"
              alt="Logo UnderCode Calendar"
              width={44}
              height={44}
              fetchPriority="high"
              className="size-11 object-cover"
            />
          </div>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-white sm:text-xl">
              uc-c <span className="font-normal text-slate-400">UnderCode Calendar</span>
            </h1>
            <p className="text-xs text-slate-400">
              Kalender Indonesia Senin-Minggu, penandaan tanggal merah nasional &amp; cuti bersama
            </p>
          </div>
        </div>

        <nav aria-label="Kontrol kalender" className="flex flex-wrap items-center gap-2.5">
          {/* Pemilih Tahun */}
          <div className="flex items-center rounded-lg border border-white/12 bg-[#0a0e16] p-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setYear((y) => y - 1)}
              aria-label={`Tahun sebelumnya (${year - 1})`}
              className="size-11 text-slate-300 hover:bg-white/10 hover:text-white sm:size-9"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Button>
            <span
              className="min-w-16 text-center font-mono text-sm font-semibold text-white tabular-nums"
              aria-live="polite"
            >
              {year}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setYear((y) => y + 1)}
              aria-label={`Tahun berikutnya (${year + 1})`}
              className="size-11 text-slate-300 hover:bg-white/10 hover:text-white sm:size-9"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </div>

          {/* Tombol Hari Ini */}
          <Button
            type="button"
            variant="outline"
            onClick={handleJumpToday}
            className="min-h-11 gap-2 border-white/12 bg-[#0a0e16] px-3 text-slate-200 hover:bg-white/10 hover:text-white sm:min-h-9"
          >
            <CalendarDays aria-hidden="true" className="size-4 text-[#60a5fa]" />
            <span>Hari Ini</span>
          </Button>

          {/* Pemilih Zona Waktu Wilayah Indonesia */}
          <div className="flex items-center gap-2">
            <label htmlFor="zone-select" className="sr-only">
              Zona waktu wilayah Indonesia
            </label>
            <Select
              value={zoneId}
              onValueChange={(val) => {
                if (val) handleZoneChange(val as IndonesiaZoneId);
              }}
            >
              <SelectTrigger
                id="zone-select"
                aria-label="Pilih zona waktu Indonesia"
                className="min-h-11 border-white/12 bg-[#0a0e16] text-slate-200 sm:min-h-9"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border-white/15 bg-[#0c111b] text-slate-100">
                <SelectItem value="WIB">WIB (Jakarta / Jawa / Sumatera)</SelectItem>
                <SelectItem value="WITA">WITA (Bali / Kalimantan / Sulawesi)</SelectItem>
                <SelectItem value="WIT">WIT (Maluku / Papua)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </nav>
      </header>

      {/* Legenda Warna & Info Tahun */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-full bg-[#dc2626]" />
            <span>Tanggal Merah (Libur Nasional)</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="size-3 rounded-full bg-[#fca5a5]" />
            <span>Cuti Bersama</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className="size-3 rounded-full border-2 border-[#60a5fa] bg-[#172554]/60"
            />
            <span>
              Hari Ini ({zoneId}: {todayIso})
            </span>
          </span>
        </div>

        <p className="text-slate-400">
          Klik nama bulan untuk popup atau klik ikon pin untuk menyematkan di window.
        </p>
      </div>

      {!hasOfficialData && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-amber-500/30 bg-amber-950/30 px-4 py-3 text-xs text-amber-200"
        >
          Data hari libur nasional SKB 3 Menteri untuk tahun {year} belum dimuat. Hari Minggu tetap
          ditandai merah pada kolom kanan.
        </div>
      )}

      {/* Grid 12 Bulan */}
      <main className="flex-1 pb-24 sm:pb-8">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={year}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {Array.from({ length: 12 }, (_, monthIndex) => {
              const isPinned = pinnedMonths.some(
                (item) => item.year === year && item.monthIndex === monthIndex
              );
              return (
                <MonthCard
                  key={`${year}-${monthIndex}`}
                  year={year}
                  monthIndex={monthIndex}
                  holidayMap={holidayMap}
                  todayIso={todayIso}
                  isPinned={isPinned}
                  onOpenPopup={(m) => {
                    clearPopoutError();
                    setPopupMonth(m);
                  }}
                  onTogglePin={(m) => handleTogglePin(m, year, true)}
                />
              );
            })}
          </motion.div>
        </AnimatePresence>
      </main>

      <footer className="mt-4 border-t border-white/8 pt-4 text-xs text-slate-400">
        uc-c (UnderCode Calendar). Dataset libur resmi 2025-2026 mengacu SKB 3 Menteri RI.
      </footer>

      {/* Popup Detail Bulan */}
      <MonthPopupDialog
        open={popupMonth !== null}
        year={year}
        monthIndex={popupMonth}
        holidayMap={holidayMap}
        todayIso={todayIso}
        isPinned={
          popupMonth !== null &&
          pinnedMonths.some((item) => item.year === year && item.monthIndex === popupMonth)
        }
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

      {/* Pinned Floating Window (In-App + Mobile Dock) */}
      <PinnedMonthWindow
        pinnedMonths={pinnedMonths}
        todayIso={todayIso}
        onUnpin={(y, m) => handleTogglePin(m, y)}
        onPopout={(y, m) => openPopout(y, m)}
      />

      {/* Document & Video Picture-in-Picture Portal */}
      {pipMediaNodes}
      {pipPortal}
    </div>
  );
}
