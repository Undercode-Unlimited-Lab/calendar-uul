import { getHolidaysForMonth, type IndonesianHoliday } from "@/data/holidays-id";
import { buildMonthGrid, MONTH_NAMES, WEEKDAY_LABELS } from "@/lib/calendar";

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
 * Renders a crisp 2x HiDPI month card onto an offscreen canvas for Video Picture-in-Picture fallback
 * (used when Document Picture-in-Picture is unavailable, e.g. Opera GX or non-localhost origins).
 */
export function renderMonthCardToCanvas(
  canvas: HTMLCanvasElement,
  year: number,
  monthIndex: number,
  holidayMap: Map<string, IndonesianHoliday>,
  todayIso: string
) {
  const W = 720;
  const H = 920;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  // 1. Dark obsidian checkerboard background
  ctx.fillStyle = "#05070b";
  ctx.fillRect(0, 0, W, H);
  const tile = 48;
  ctx.fillStyle = "#080c14";
  for (let row = 0; row * tile < H; row++) {
    for (let col = 0; col * tile < W; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillRect(col * tile, row * tile, tile, tile);
      }
    }
  }
  ctx.strokeStyle = "rgba(148, 163, 184, 0.06)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += tile) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, H);
    ctx.stroke();
  }
  for (let y = 0; y <= H; y += tile) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }

  // 2. Main card shell
  const pad = 28;
  const cardW = W - pad * 2;
  const cardH = H - pad * 2;
  drawRoundedRect(ctx, pad, pad, cardW, cardH, 24);
  ctx.fillStyle = "rgba(10, 14, 22, 0.96)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 3. Header: Month Name + Year + Index
  const monthName = MONTH_NAMES[monthIndex] ?? "";
  const monthNum = String(monthIndex + 1).padStart(2, "0");

  ctx.textBaseline = "middle";
  ctx.font = '700 34px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = "#f8fafc";
  ctx.fillText(monthName, pad + 28, pad + 50);

  const nameWidth = ctx.measureText(monthName).width;
  ctx.font = '500 22px ui-monospace, Consolas, monospace';
  ctx.fillStyle = "#94a3b8";
  ctx.fillText(String(year), pad + 42 + nameWidth, pad + 52);

  ctx.textAlign = "right";
  ctx.fillText(monthNum, W - pad - 28, pad + 52);
  ctx.textAlign = "left";

  // 4. Inner calendar box
  const gridX = pad + 24;
  const gridY = pad + 92;
  const gridW = cardW - 48;
  const gridH = 446;
  drawRoundedRect(ctx, gridX, gridY, gridW, gridH, 16);
  ctx.fillStyle = "#070a10";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.07)";
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const colW = (gridW - 24) / 7;
  const startX = gridX + 12;

  // Weekday headers (Sen..Min, Sab & Min on right)
  ctx.textAlign = "center";
  ctx.font = '600 20px "Segoe UI", system-ui, sans-serif';
  WEEKDAY_LABELS.forEach((label, idx) => {
    ctx.fillStyle = idx === 6 ? "#ef4444" : idx === 5 ? "#94a3b8" : "#cbd5e1";
    ctx.fillText(label, startX + colW * idx + colW / 2, gridY + 34);
  });

  // 42 cells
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

    if (holiday?.category === "national") {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = "#dc2626";
      ctx.fill();
    } else if (holiday?.category === "joint_leave") {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = "#fca5a5";
      ctx.fill();
    } else if (isToday) {
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(23, 37, 84, 0.65)";
      ctx.fill();
    }

    if (isToday) {
      ctx.beginPath();
      ctx.arc(cx, cy, holiday ? 25 : 22, 0, Math.PI * 2);
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    ctx.font =
      holiday || isToday
        ? '700 22px ui-monospace, Consolas, monospace'
        : '500 22px ui-monospace, Consolas, monospace';

    if (holiday?.category === "national") {
      ctx.fillStyle = "#ffffff";
    } else if (holiday?.category === "joint_leave") {
      ctx.fillStyle = "#1f0909";
    } else if (!cell.inMonth) {
      ctx.fillStyle = "#7889a3";
    } else if (cell.isSunday) {
      ctx.fillStyle = "#ef4444";
    } else if (cell.isSaturday) {
      ctx.fillStyle = "#94a3b8";
    } else {
      ctx.fillStyle = "#e2e8f0";
    }

    ctx.fillText(String(cell.day), cx, cy + 1);
  });

  // 5. Holiday Legend below grid
  ctx.textAlign = "left";
  const holidays = getHolidaysForMonth(year, monthIndex);
  let legendY = gridY + gridH + 34;

  if (holidays.length === 0) {
    ctx.font = '400 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#94a3b8";
    ctx.fillText("Tidak ada hari libur nasional pada bulan ini.", gridX + 4, legendY);
    return;
  }

  for (const h of holidays) {
    if (legendY > H - pad - 24) break;
    const dayNum = String(Number(h.date.slice(8, 10)));
    const isNational = h.category === "national";

    ctx.font = '700 21px ui-monospace, Consolas, monospace';
    ctx.fillStyle = "#f8fafc";
    ctx.textAlign = "right";
    ctx.fillText(dayNum, gridX + 34, legendY);

    ctx.fillStyle = isNational ? "#dc2626" : "#fca5a5";
    ctx.fillRect(gridX + 48, legendY - 10, 4, 20);

    ctx.textAlign = "left";
    ctx.font = '400 21px "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = "#cbd5e1";
    const lines = wrapText(ctx, h.name, gridW - 68);
    for (const line of lines.slice(0, 2)) {
      if (legendY > H - pad - 20) break;
      ctx.fillText(line, gridX + 64, legendY);
      legendY += 28;
    }
    legendY += 8;
  }
}
