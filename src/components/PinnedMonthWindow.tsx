"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GripHorizontal, PictureInPicture2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getHolidaysForYearFallback } from "@/data/holidays-id";
import { buildHolidayMap, type CalendarHoliday } from "@/lib/calendar-api";
import { MONTH_NAMES } from "@/lib/calendar";
import { readPipPaletteFromDocument, renderMonthCardToCanvas } from "@/lib/pip-canvas";
import { MonthCard } from "./MonthCard";

export interface PinnedMonthItem {
  year: number;
  monthIndex: number;
}

interface PinnedMonthWindowProps {
  pinnedMonths: PinnedMonthItem[];
  holidayMapByYear?: Record<number, Map<string, CalendarHoliday>>;
  todayIso: string;
  onUnpin: (year: number, monthIndex: number) => void;
  onPopout: (year: number, monthIndex: number) => void;
}

function getFallbackMap(
  year: number,
  holidayMapByYear?: Record<number, Map<string, CalendarHoliday>>
) {
  return holidayMapByYear?.[year] ?? buildHolidayMap(getHolidaysForYearFallback(year));
}

export function PinnedMonthWindow({
  pinnedMonths,
  holidayMapByYear,
  todayIso,
  onUnpin,
  onPopout,
}: PinnedMonthWindowProps) {
  const constraintsRef = useRef<HTMLDivElement>(null);

  if (pinnedMonths.length === 0) return null;

  return (
    <>
      {/* Desktop: floating draggable windows */}
      <div
        ref={constraintsRef}
        className="pointer-events-none fixed inset-4 z-40 hidden sm:flex sm:flex-col-reverse sm:items-end sm:gap-3"
      >
        <AnimatePresence>
          {pinnedMonths.map((item) => {
            const key = `${item.year}-${item.monthIndex}`;
            const monthLabel = `${MONTH_NAMES[item.monthIndex]} ${item.year}`;
            const holidayMap = getFallbackMap(item.year, holidayMapByYear);

            return (
              <motion.section
                key={key}
                aria-label={`Window pin ${monthLabel}`}
                drag
                dragConstraints={constraintsRef}
                dragMomentum={false}
                initial={{ opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 12, scale: 0.95 }}
                whileDrag={{ boxShadow: "0 0 0 2px var(--ring), 0 20px 40px rgba(0,0,0,0.45)" }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="pointer-events-auto w-80 rounded-xl border border-border bg-popover/95 shadow-2xl"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-popover-foreground">
                    <GripHorizontal aria-hidden="true" className="size-3.5 text-muted-foreground" />
                    <span>Pin: {monthLabel}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPopout(item.year, item.monthIndex)}
                      aria-label={`Floating PiP ${monthLabel}`}
                      title="Buka floating always-on-top (lintas tab & aplikasi)"
                      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <PictureInPicture2 aria-hidden="true" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUnpin(item.year, item.monthIndex)}
                      aria-label={`Tutup pin ${monthLabel}`}
                      title="Lepas pin"
                      className="inline-flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      <X aria-hidden="true" className="size-3.5" />
                    </button>
                  </div>
                </div>
                <div className="p-2">
                  <MonthCard
                    year={item.year}
                    monthIndex={item.monthIndex}
                    holidayMap={holidayMap}
                    todayIso={todayIso}
                    variant="pinned"
                  />
                </div>
              </motion.section>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Mobile: compact docked bottom tray so calendar remains unobstructed */}
      <aside
        aria-label="Bulan tersemat"
        className="fixed inset-x-0 bottom-0 z-40 max-h-[46dvh] overflow-y-auto border-t border-border bg-popover/95 p-3 backdrop-blur-md sm:hidden"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-foreground">
            Bulan Tersemat ({pinnedMonths.length})
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {pinnedMonths.map((item) => {
            const key = `${item.year}-${item.monthIndex}`;
            const monthLabel = `${MONTH_NAMES[item.monthIndex]} ${item.year}`;
            const holidayMap = getFallbackMap(item.year, holidayMapByYear);

            return (
              <div key={key} className="rounded-xl border border-border bg-card p-2">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="text-xs font-medium text-card-foreground">{monthLabel}</span>
                  <button
                    type="button"
                    onClick={() => onUnpin(item.year, item.monthIndex)}
                    aria-label={`Lepas pin ${monthLabel}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground"
                  >
                    <X aria-hidden="true" className="size-4" />
                  </button>
                </div>
                <MonthCard
                  year={item.year}
                  monthIndex={item.monthIndex}
                  holidayMap={holidayMap}
                  todayIso={todayIso}
                  variant="pinned"
                />
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
}

interface DocumentPiPState {
  win: Window;
  container: HTMLElement;
  year: number;
  monthIndex: number;
}

export function usePopoutMonth(
  todayIso: string,
  theme: "dark" | "light" | "vice",
  holidayMapByYear?: Record<number, Map<string, CalendarHoliday>>
) {
  const [pipState, setPipState] = useState<DocumentPiPState | null>(null);
  const [popoutError, setPopoutError] = useState<string | null>(null);
  const pipRef = useRef<Window | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const activeVideoTargetRef = useRef<{ year: number; monthIndex: number } | null>(null);

  const stopVideoStream = useCallback(() => {
    activeVideoTargetRef.current = null;
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const closePopout = useCallback(async () => {
    pipRef.current?.close();
    pipRef.current = null;
    setPipState(null);
    if (document.pictureInPictureElement) {
      try {
        await document.exitPictureInPicture();
      } catch {
        // Ignore if already exited
      }
    }
    stopVideoStream();
  }, [stopVideoStream]);

  // Redraw active video PiP canvas and sync Document PiP theme whenever todayIso or theme updates
  useEffect(() => {
    if (pipRef.current && !pipRef.current.closed) {
      pipRef.current.document.documentElement.dataset.theme = theme;
      pipRef.current.document.documentElement.className = theme === "light" ? "" : "dark";
    }

    const target = activeVideoTargetRef.current;
    const canvas = canvasRef.current;
    if (!target || !canvas || !document.pictureInPictureElement) return;
    renderMonthCardToCanvas(
      canvas,
      target.year,
      target.monthIndex,
      getFallbackMap(target.year, holidayMapByYear),
      todayIso,
      readPipPaletteFromDocument()
    );
  }, [holidayMapByYear, theme, todayIso]);

  useEffect(() => {
    const video = videoRef.current;
    video?.addEventListener("leavepictureinpicture", stopVideoStream);
    return () => {
      video?.removeEventListener("leavepictureinpicture", stopVideoStream);
      pipRef.current?.close();
      stopVideoStream();
    };
  }, [stopVideoStream]);

  const openPopout = useCallback(
    async (year: number, monthIndex: number) => {
      setPopoutError(null);

      // 1. Prefer Document Picture-in-Picture (Chrome / Edge 116+ on localhost/HTTPS)
      const pipApi = (
        window as unknown as {
          documentPictureInPicture?: {
            requestWindow: (opts: { width: number; height: number }) => Promise<Window>;
          };
        }
      ).documentPictureInPicture;

      if (pipApi) {
        try {
          pipRef.current?.close();
          const pipWindow = await pipApi.requestWindow({ width: 370, height: 480 });
          pipRef.current = pipWindow;

          pipWindow.document.documentElement.lang = "id";
          pipWindow.document.documentElement.dataset.theme = theme;
          pipWindow.document.documentElement.className = theme === "light" ? "" : "dark";
          pipWindow.document.title = `${MONTH_NAMES[monthIndex]} ${year} | uc-c`;

          for (const sheet of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) {
            pipWindow.document.head.appendChild(sheet.cloneNode(true));
          }

          pipWindow.document.body.className =
            "bg-uc-checkerboard min-h-full p-3 text-foreground antialiased";
          const mount = pipWindow.document.createElement("div");
          pipWindow.document.body.appendChild(mount);

          pipWindow.addEventListener("pagehide", () => {
            pipRef.current = null;
            setPipState(null);
          });

          setPipState({ win: pipWindow, container: mount, year, monthIndex });
          return;
        } catch {
          // Fall through to Video PiP
        }
      }

      // 2. Video Picture-in-Picture fallback (works always-on-top in Opera GX & across tabs/apps)
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (
        canvas &&
        video &&
        document.pictureInPictureEnabled &&
        typeof canvas.captureStream === "function" &&
        typeof video.requestPictureInPicture === "function"
      ) {
        try {
          stopVideoStream();
          renderMonthCardToCanvas(
            canvas,
            year,
            monthIndex,
            getFallbackMap(year, holidayMapByYear),
            todayIso,
            readPipPaletteFromDocument()
          );
          const stream = canvas.captureStream(1);
          streamRef.current = stream;
          activeVideoTargetRef.current = { year, monthIndex };
          video.srcObject = stream;
          await video.play();
          await video.requestPictureInPicture();
          return;
        } catch {
          stopVideoStream();
          // Fall through to window.open popup
        }
      }

      // 3. Final fallback: standalone popup window
      const url = `/?popout=${year}-${String(monthIndex + 1).padStart(2, "0")}`;
      const popup = window.open(
        url,
        `ucc_popout_${year}_${monthIndex}`,
        "popup=yes,width=390,height=520"
      );

      if (!popup) {
        setPopoutError(
          "Browser memblokir floating window. Izinkan pop-up/Picture-in-Picture untuk situs ini."
        );
      }
    },
    [holidayMapByYear, stopVideoStream, theme, todayIso]
  );

  const pipMediaNodes = (
    <>
      <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
      <video
        ref={videoRef}
        muted
        playsInline
        aria-hidden="true"
        className="pointer-events-none fixed -top-px -left-px size-px opacity-0"
      />
    </>
  );

  const pipPortal = pipState
    ? createPortal(
        <TooltipProvider delay={200}>
          <MonthCard
            year={pipState.year}
            monthIndex={pipState.monthIndex}
            holidayMap={getFallbackMap(pipState.year, holidayMapByYear)}
            todayIso={todayIso}
            variant="popout"
          />
        </TooltipProvider>,
        pipState.container
      )
    : null;

  return {
    openPopout,
    closePopout,
    pipPortal,
    pipMediaNodes,
    popoutError,
    clearPopoutError: () => setPopoutError(null),
  };
}
