"use client";

import { PictureInPicture2, Pin, PinOff } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { IndonesianHoliday } from "@/data/holidays-id";
import { MONTH_NAMES } from "@/lib/calendar";
import { MonthCard } from "./MonthCard";

interface MonthPopupDialogProps {
  open: boolean;
  year: number;
  monthIndex: number | null;
  holidayMap: Map<string, IndonesianHoliday>;
  todayIso: string;
  isPinned: boolean;
  popoutError: string | null;
  onOpenChange: (open: boolean) => void;
  onTogglePin: (monthIndex: number) => void;
  onPopout: (monthIndex: number) => void;
}

export function MonthPopupDialog({
  open,
  year,
  monthIndex,
  holidayMap,
  todayIso,
  isPinned,
  popoutError,
  onOpenChange,
  onTogglePin,
  onPopout,
}: MonthPopupDialogProps) {
  if (monthIndex === null) return null;

  const monthName = MONTH_NAMES[monthIndex] ?? "";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md border-white/15 bg-[#080c14]/95 p-5 text-slate-100 backdrop-blur-md sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-white">
            {monthName} {year}
          </DialogTitle>
          <DialogDescription className="text-xs text-slate-400">
            Pin Always-on-Top agar kalender tetap melayang saat pindah tab atau aplikasi lain.
          </DialogDescription>
        </DialogHeader>

        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", stiffness: 360, damping: 30 }}
        >
          <MonthCard
            year={year}
            monthIndex={monthIndex}
            holidayMap={holidayMap}
            todayIso={todayIso}
            variant="popup"
          />
        </motion.div>

        {popoutError && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2 text-xs text-red-200"
          >
            {popoutError}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant={isPinned ? "secondary" : "outline"}
            onClick={() => onTogglePin(monthIndex)}
            className="min-h-11 gap-2 border-white/15 bg-white/5 text-slate-100 hover:bg-white/10 sm:min-h-9"
          >
            {isPinned ? (
              <>
                <PinOff aria-hidden="true" className="size-4" />
                <span>Lepas Pin Halaman</span>
              </>
            ) : (
              <>
                <Pin aria-hidden="true" className="size-4" />
                <span>Pin di Halaman</span>
              </>
            )}
          </Button>

          <Button
            type="button"
            variant="default"
            onClick={() => onPopout(monthIndex)}
            className="min-h-11 gap-2 sm:min-h-9"
          >
            <PictureInPicture2 aria-hidden="true" className="size-4" />
            <span>Pin Always-on-Top</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
