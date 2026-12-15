import test from "node:test";
import assert from "node:assert/strict";
import {
  addMonthsIso,
  buildMonthGrid,
  getTodayIso,
  WEEKDAY_LABELS,
} from "./calendar.ts";
import { buildHolidayMap } from "./calendar-api.ts";
import { getHolidaysForYearFallback } from "../data/holidays-id.ts";

test("weekday labels start on Monday and keep Saturday & Sunday on the right", () => {
  assert.deepEqual([...WEEKDAY_LABELS], ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]);
});

test("buildMonthGrid places Jan 1 2026 (Thursday) and Feb 1 2026 (Sunday) in right-weekend layout", () => {
  const holidays2026 = buildHolidayMap(getHolidaysForYearFallback(2026));

  const jan = buildMonthGrid(2026, 0, holidays2026);
  assert.equal(jan.length, 42);
  assert.equal(jan[0]?.day, 29);
  assert.equal(jan[0]?.inMonth, false);
  assert.equal(jan[3]?.day, 1);
  assert.equal(jan[3]?.inMonth, true);
  assert.equal(jan[3]?.holiday?.name, "Tahun Baru 2026 Masehi");
  assert.equal(jan[5]?.isSaturday, true);
  assert.equal(jan[6]?.isSunday, true);

  const feb = buildMonthGrid(2026, 1, holidays2026);
  assert.equal(feb[6]?.day, 1);
  assert.equal(feb[6]?.inMonth, true);
  assert.equal(feb[6]?.isSunday, true);
});

test("2026 holidays distinguish national holidays and cuti bersama", () => {
  const marchHolidays = getHolidaysForYearFallback(2026).filter((h) =>
    h.date.startsWith("2026-03-")
  );
  assert.equal(marchHolidays.length, 7);
  assert.equal(marchHolidays[0]?.type, "cuti");
  assert.equal(marchHolidays[1]?.type, "national");
});

test("getTodayIso formats Asia/Jakarta date and addMonthsIso clamps month end", () => {
  const instant = new Date("2026-03-20T16:30:00.000Z");
  assert.equal(getTodayIso(instant), "2026-03-20");
  assert.equal(addMonthsIso("2026-01-31", 1), "2026-02-28");
});
