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
import type { CalendarHoliday } from "@/lib/calendar-api";
import { MONTH_NAMES } from "@/lib/calendar";
import { MonthCard } from "./MonthCard";

interface MonthPopupDialogProps {
  open: boolean;
  year: number;
  monthIndex: number | null;
  holidayMap: Map<string, CalendarHoliday>;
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
      <DialogContent className="max-w-md border-border bg-popover/95 p-5 text-popover-foreground backdrop-blur-md sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-lg font-semibold text-foreground">
            {monthName} {year}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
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
            className="rounded-lg border border-destructive/40 bg-destructive/15 px-3 py-2 text-xs text-foreground"
          >
            {popoutError}
          </p>
        )}

        <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant={isPinned ? "secondary" : "outline"}
            onClick={() => onTogglePin(monthIndex)}
            className="min-h-11 gap-2 sm:min-h-9"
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
