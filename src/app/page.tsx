import { Suspense } from "react";
import { io } from "next/cache";
import { CalendarWorkspace } from "@/components/CalendarWorkspace";
import { getTodayIsoInZone, INDONESIA_ZONES, type IndonesiaZoneId } from "@/lib/calendar";

interface PageProps {
  searchParams: Promise<{ popout?: string; tz?: string }>;
}

function parsePopoutParam(raw?: string) {
  if (!raw) return null;
  const match = /^(\d{4})-(\d{1,2})$/.exec(raw.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (year < 1970 || year > 2100 || month < 1 || month > 12) return null;
  return { year, monthIndex: month - 1 };
}

async function CalendarPageContent({ searchParams }: PageProps) {
  const params = await searchParams;
  await io();

  const popoutTarget = parsePopoutParam(params.popout);
  const zoneParam = params.tz as IndonesiaZoneId | undefined;
  const initialZone: IndonesiaZoneId =
    zoneParam && zoneParam in INDONESIA_ZONES ? zoneParam : "WIB";
  const initialTodayIso = getTodayIsoInZone(initialZone);
  const currentYear = Number(initialTodayIso.slice(0, 4));

  return (
    <CalendarWorkspace
      initialYear={popoutTarget?.year ?? currentYear}
      initialZone={initialZone}
      initialTodayIso={initialTodayIso}
      popoutTarget={popoutTarget}
    />
  );
}

export default function HomePage({ searchParams }: PageProps) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 items-center justify-center px-4 py-12 text-sm text-slate-400">
          Memuat kalender Indonesia...
        </div>
      }
    >
      <CalendarPageContent searchParams={searchParams} />
    </Suspense>
  );
}
