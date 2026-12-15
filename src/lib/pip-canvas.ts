import type { CalendarHoliday } from "@/lib/calendar-api";
import { buildMonthGrid, MONTH_NAMES, WEEKDAY_LABELS } from "@/lib/calendar";

export interface PipCanvasPalette {
  background: string;
  checker: string;
  card: string;
  surfaceSubtle: string;
  foreground: string;
  mutedForeground: string;
  outsideDay: string;
  border: string;
  ring: string;
  todayBg: string;
  nationalBg: string;
  nationalFg: string;
  cutiBg: string;
  cutiFg: string;
  sundayFg: string;
  saturdayFg: string;
}

const DEFAULT_PALETTE: PipCanvasPalette = {
  background: "#05070b",
  checker: "#080c14",
  card: "#0a0e16",
  surfaceSubtle: "#070a10",
  foreground: "#f8fafc",
  mutedForeground: "#94a3b8",
  outsideDay: "#7889a3",
  border: "rgba(255, 255, 255, 0.1)",
  ring: "#60a5fa",
  todayBg: "rgba(23, 37, 84, 0.65)",
  nationalBg: "#dc2626",
  nationalFg: "#ffffff",
  cutiBg: "#fca5a5",
  cutiFg: "#1f0909",
  sundayFg: "#ef4444",
  saturdayFg: "#94a3b8",
};

export function readPipPaletteFromDocument(): PipCanvasPalette {
  if (typeof window === "undefined") return DEFAULT_PALETTE;
  const styles = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) =>
    styles.getPropertyValue(name).trim() || fallback;

  return {
    background: pick("--background", DEFAULT_PALETTE.background),
    checker: pick("--checker-a", DEFAULT_PALETTE.checker),
    card: pick("--card", DEFAULT_PALETTE.card),
    surfaceSubtle: pick("--surface-subtle", DEFAULT_PALETTE.surfaceSubtle),
    foreground: pick("--foreground", DEFAULT_PALETTE.foreground),
    mutedForeground: pick("--muted-foreground", DEFAULT_PALETTE.mutedForeground),
    outsideDay: pick("--outside-day", DEFAULT_PALETTE.outsideDay),
    border: pick("--border", DEFAULT_PALETTE.border),
    ring: pick("--ring", DEFAULT_PALETTE.ring),
    todayBg: pick("--today-bg", DEFAULT_PALETTE.todayBg),
    nationalBg: pick("--holiday-national-bg", DEFAULT_PALETTE.nationalBg),
    nationalFg: pick("--holiday-national-fg", DEFAULT_PALETTE.nationalFg),
    cutiBg: pick("--holiday-joint-bg", DEFAULT_PALETTE.cutiBg),
    cutiFg: pick("--holiday-joint-fg", DEFAULT_PALETTE.cutiFg),
    sundayFg: pick("--sunday-fg", DEFAULT_PALETTE.sundayFg),
    saturdayFg: pick("--saturday-fg", DEFAULT_PALETTE.saturdayFg),
  };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Renders a crisp 2x HiDPI month card onto an offscreen canvas for Video Picture-in-Picture fallback.
 */
export function renderMonthCardToCanvas(
  canvas: HTMLCanvasElement,
  year: number,
  monthIndex: number,
  holidayMap: Map<string, CalendarHoliday>,
  todayIso: string,
  palette: PipCanvasPalette = DEFAULT_PALETTE
) {
  const W = 720;
  const H = 920;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = palette.background;
  ctx.fillRect(0, 0, W, H);
  const tile = 48;
  ctx.fillStyle = palette.checker;
  for (let y = 0; y < H; y += tile) {
    for (let x = 0; x < W; x += tile) {
      if (((x / tile) + (y / tile)) % 2 === 0) {
        ctx.fillRect(x, y, tile, tile);
      }
    }
  }

  const pad = 28;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 24);
  ctx.fillStyle = palette.card;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 2;
  ctx.stroke();

  const monthName = MONTH_NAMES[monthIndex] ?? "";
  const monthNumber = String(monthIndex + 1).padStart(2, "0");

  ctx.fillStyle = palette.foreground;
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillText(monthName, pad + 28, pad + 44);

  const nameWidth = ctx.measureText(monthName).width;
  ctx.fillStyle = palette.mutedForeground;
  ctx.font = '500 22px ui-monospace, Consolas, monospace';
  ctx.fillText(String(year), pad + 42 + nameWidth, pad + 46);

  ctx.textAlign = "right";
  ctx.fillText(monthNumber, pad + cardW - 28, pad + 44);

  const gridX = pad + 24;
  const gridY = pad + 84;
  const gridW = cardW - 48;
  const gridH = 440;
  drawRoundedRect(ctx, gridX, gridY, gridW, gridH, 16);
  ctx.fillStyle = palette.surfaceSubtle;
  ctx.fill();
  ctx.strokeStyle = palette.border;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (gridW - 24) / 7;
  const startX = gridX + 12;
  const headerY = gridY + 30;
  ctx.textAlign = "center";
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';

  WEEKDAY_LABELS.forEach((label, idx) => {
    ctx.fillStyle =
      idx === 6
        ? palette.sundayFg
        : idx === 5
          ? palette.saturdayFg
          : palette.foreground;
    ctx.fillText(label, startX + colW * idx + colW / 2, headerY);
  });

  const cells = buildMonthGrid(year, monthIndex, holidayMap);
  const rowStartY = gridY + 84;
  const rowStep = 60;

  cells.forEach((cell, idx) => {
    const row = Math.floor(idx / 7);
    const col = idx % 7;
    const cx = startX + col * colW + colW / 2;
    const cy = rowStartY + row * rowStep;
    const holiday = cell.inMonth ? cell.holiday : null;
    const isToday = cell.isoDate === todayIso;

    if (holiday?.type === "national") {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = palette.nationalBg;
      ctx.fill();
    } else if (holiday?.type === "cuti") {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = palette.cutiBg;
      ctx.fill();
    } else if (isToday) {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = palette.todayBg;
      ctx.fill();
    }

    if (isToday) {
      ctx.beginPath();
      ctx.arc(cx, cy, holiday ? 25 : 22, 0, Math.PI * 2);
      ctx.strokeStyle = palette.ring;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.font =
      holiday || isToday
        ? '700 22px ui-monospace, Consolas, monospace'
        : '500 22px ui-monospace, Consolas, monospace';

    if (holiday?.type === "national") {
      ctx.fillStyle = palette.nationalFg;
    } else if (holiday?.type === "cuti") {
      ctx.fillStyle = palette.cutiFg;
    } else if (!cell.inMonth) {
      ctx.fillStyle = palette.outsideDay;
    } else if (cell.isSunday) {
      ctx.fillStyle = palette.sundayFg;
    } else if (cell.isSaturday) {
      ctx.fillStyle = palette.saturdayFg;
    } else {
      ctx.fillStyle = palette.foreground;
    }

    ctx.fillText(String(cell.day), cx, cy + 1);
  });

  ctx.textAlign = "left";
  const prefix = `${year}-${monthNumber}-`;
  const holidays = Array.from(holidayMap.values())
    .filter((h) => h.date.startsWith(prefix))
    .sort((a, b) => a.date.localeCompare(b.date));
  let legendY = gridY + gridH + 34;

  if (holidays.length === 0) {
    ctx.font = '400 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = palette.mutedForeground;
    ctx.fillText("Tidak ada hari libur nasional pada bulan ini.", gridX + 4, legendY);
    return;
  }

  for (const h of holidays) {
    if (legendY > H - pad - 24) break;
    const dayNum = String(Number(h.date.slice(8, 10)));
    const isNational = h.type === "national";

    ctx.font = '700 21px ui-monospace, Consolas, monospace';
    ctx.fillStyle = palette.foreground;
    ctx.textAlign = "right";
    ctx.fillText(dayNum, gridX + 34, legendY);

    ctx.fillStyle = isNational ? palette.nationalBg : palette.cutiBg;
    ctx.fillRect(gridX + 48, legendY - 10, 4, 20);

    ctx.textAlign = "left";
    ctx.font = '400 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = palette.mutedForeground;
    const label = isNational ? h.name : `${h.name} (Cuti)`;
    const lines = wrapText(ctx, label, gridW - 68);
    for (const line of lines.slice(0, 2)) {
      if (legendY > H - pad - 20) break;
      ctx.fillText(line, gridX + 64, legendY);
      legendY += 28;
    }
    legendY += 8;
  }
}
