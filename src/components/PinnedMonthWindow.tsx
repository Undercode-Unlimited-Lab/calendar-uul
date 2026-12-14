"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { GripHorizontal, PictureInPicture2, X } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getHolidayMapForYear } from "@/data/holidays-id";
import { MONTH_NAMES, type IndonesiaZoneId } from "@/lib/calendar";
import { renderMonthCardToCanvas } from "@/lib/pip-canvas";
import { MonthCard } from "./MonthCard";

export interface PinnedMonthItem {
  year: number;
  monthIndex: number;
}

interface PinnedMonthWindowProps {
  pinnedMonths: PinnedMonthItem[];
  todayIso: string;
  onUnpin: (year: number, monthIndex: number) => void;
  onPopout: (year: number, monthIndex: number) => void;
}

export function PinnedMonthWindow({
  pinnedMonths,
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
            const holidayMap = getHolidayMapForYear(item.year);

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
                whileDrag={{ boxShadow: "0 0 0 2px #60a5fa, 0 20px 40px rgba(0,0,0,0.7)" }}
                transition={{ type: "spring", stiffness: 360, damping: 28 }}
                className="pointer-events-auto w-80 rounded-xl border border-white/15 bg-[#080c14]/95 shadow-2xl shadow-black/80"
              >
                <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-slate-300">
                    <GripHorizontal aria-hidden="true" className="size-3.5 text-slate-400" />
                    <span>Pin: {monthLabel}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onPopout(item.year, item.monthIndex)}
                      aria-label={`Floating PiP ${monthLabel}`}
                      title="Buka floating always-on-top (lintas tab & aplikasi)"
                      className="inline-flex size-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#60a5fa]"
                    >
                      <PictureInPicture2 aria-hidden="true" className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUnpin(item.year, item.monthIndex)}
                      aria-label={`Tutup pin ${monthLabel}`}
                      title="Lepas pin"
                      className="inline-flex size-7 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-[#60a5fa]"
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
        className="fixed inset-x-0 bottom-0 z-40 max-h-[46dvh] overflow-y-auto border-t border-white/15 bg-[#070a10]/95 p-3 backdrop-blur-md sm:hidden"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-200">
            Bulan Tersemat ({pinnedMonths.length})
          </span>
        </div>
        <div className="flex flex-col gap-3">
          {pinnedMonths.map((item) => {
            const key = `${item.year}-${item.monthIndex}`;
            const monthLabel = `${MONTH_NAMES[item.monthIndex]} ${item.year}`;
            const holidayMap = getHolidayMapForYear(item.year);

            return (
              <div key={key} className="rounded-xl border border-white/10 bg-[#0a0e16] p-2">
                <div className="mb-1.5 flex items-center justify-between px-1">
                  <span className="text-xs font-medium text-slate-300">{monthLabel}</span>
                  <button
                    type="button"
                    onClick={() => onUnpin(item.year, item.monthIndex)}
                    aria-label={`Lepas pin ${monthLabel}`}
                    className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white"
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

export function usePopoutMonth(todayIso: string, zoneId: IndonesiaZoneId) {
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

  // Redraw active video PiP canvas whenever todayIso updates (e.g. timezone switch)
  useEffect(() => {
    const target = activeVideoTargetRef.current;
    const canvas = canvasRef.current;
    if (!target || !canvas || !document.pictureInPictureElement) return;
    renderMonthCardToCanvas(
      canvas,
      target.year,
      target.monthIndex,
      getHolidayMapForYear(target.year),
      todayIso
    );
  }, [todayIso]);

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
          pipWindow.document.documentElement.className = "dark";
          pipWindow.document.title = `${MONTH_NAMES[monthIndex]} ${year} | uc-c`;

          for (const sheet of Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))) {
            pipWindow.document.head.appendChild(sheet.cloneNode(true));
          }

          pipWindow.document.body.className =
            "bg-uc-checkerboard min-h-full p-3 text-slate-100 antialiased";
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
            getHolidayMapForYear(year),
            todayIso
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
      const url = `/?popout=${year}-${String(monthIndex + 1).padStart(2, "0")}&tz=${zoneId}`;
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
    [stopVideoStream, todayIso, zoneId]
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
            holidayMap={getHolidayMapForYear(pipState.year)}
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
