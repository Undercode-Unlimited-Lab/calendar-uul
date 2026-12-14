import test from "node:test";
import assert from "node:assert/strict";
import { buildMonthGrid, getTodayIsoInZone, WEEKDAY_LABELS } from "./calendar.ts";
import { getHolidayMapForYear, getHolidaysForMonth } from "../data/holidays-id.ts";

test("weekday labels start on Monday and keep Saturday & Sunday on the right", () => {
  assert.deepEqual([...WEEKDAY_LABELS], ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab", "Min"]);
});

test("buildMonthGrid places Jan 1 2026 (Thursday) and Feb 1 2026 (Sunday) in right-weekend layout", () => {
  const holidays2026 = getHolidayMapForYear(2026);

  // Jan 1, 2026 is Thursday -> index 3 (Sen=0, Sel=1, Rab=2, Kam=3)
  const jan = buildMonthGrid(2026, 0, holidays2026);
  assert.equal(jan.length, 42);
  assert.equal(jan[0]?.day, 29);
  assert.equal(jan[0]?.inMonth, false);
  assert.equal(jan[3]?.day, 1);
  assert.equal(jan[3]?.inMonth, true);
  assert.equal(jan[3]?.holiday?.name, "Tahun Baru 2026 Masehi");
  assert.equal(jan[5]?.isSaturday, true);
  assert.equal(jan[6]?.isSunday, true);

  // Feb 1, 2026 is Sunday -> index 6 (rightmost column)
  const feb = buildMonthGrid(2026, 1, holidays2026);
  assert.equal(feb[6]?.day, 1);
  assert.equal(feb[6]?.inMonth, true);
  assert.equal(feb[6]?.isSunday, true);
});

test("2026 holidays distinguish national holidays and cuti bersama", () => {
  const marchHolidays = getHolidaysForMonth(2026, 2);
  assert.equal(marchHolidays.length, 7);
  assert.equal(marchHolidays[0]?.category, "joint_leave"); // 18 Mar Cuti Nyepi
  assert.equal(marchHolidays[1]?.category, "national"); // 19 Mar Nyepi
});

test("getTodayIsoInZone handles WIB, WITA, and WIT midnight boundary", () => {
  const instant = new Date("2026-03-20T16:30:00.000Z");
  assert.equal(getTodayIsoInZone("WIB", instant), "2026-03-20"); // 23:30 WIB
  assert.equal(getTodayIsoInZone("WITA", instant), "2026-03-21"); // 00:30 WITA
  assert.equal(getTodayIsoInZone("WIT", instant), "2026-03-21"); // 01:30 WIT
});
