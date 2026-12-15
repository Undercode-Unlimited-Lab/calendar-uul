import test from "node:test";
import assert from "node:assert/strict";
import {
  fetchCalendarData,
  normalizeCustomHolidays,
  normalizeDayoffHolidays,
  normalizeIsoDate,
  normalizeNagerHolidays,
} from "./calendar-api.ts";

test("normalizeIsoDate pads unpadded months/days and rejects invalid dates", () => {
  assert.equal(normalizeIsoDate("2026-01-1"), "2026-01-01");
  assert.equal(normalizeIsoDate("2026-3-9"), "2026-03-09");
  assert.equal(normalizeIsoDate("2026-02-30"), null);
  assert.equal(normalizeIsoDate("invalid"), null);
});

test("holiday normalizers map Dayoff, Nager, and Custom formats with cuti labels", () => {
  const dayoff = normalizeDayoffHolidays([
    {
      tanggal: "2026-01-1",
      tanggal_display: "Kamis, 1 Januari 2026",
      keterangan: "Tahun Baru 2026 Masehi",
      is_cuti: false,
    },
    {
      tanggal: "2026-03-20",
      keterangan: "Cuti Bersama Idulfitri",
      is_cuti: true,
    },
  ]);
  assert.equal(dayoff.length, 2);
  assert.equal(dayoff[0]?.date, "2026-01-01");
  assert.equal(dayoff[0]?.type, "national");
  assert.match(dayoff[0]?.description ?? "", /^Libur Nasional:/);
  assert.equal(dayoff[1]?.type, "cuti");
  assert.match(dayoff[1]?.description ?? "", /^Cuti Bersama:/);

  const nager = normalizeNagerHolidays([
    { date: "2030-01-01", localName: "Tahun Baru Masehi", name: "New Year's Day" },
  ]);
  assert.equal(nager[0]?.date, "2030-01-01");
  assert.equal(nager[0]?.type, "national");

  const custom = normalizeCustomHolidays({
    holidays: [
      {
        date: "2026-08-17",
        name: "Hari Kemerdekaan RI",
        type: "national",
        description: "Proklamasi",
      },
    ],
  });
  assert.equal(custom[0]?.description, "Proklamasi");
});

test("fetchCalendarData handles success and surfaces server/network errors", async () => {
  const okFetch = (async () =>
    new Response(
      JSON.stringify({
        year: 2028,
        navYears: [2026, 2027, 2028, 2029, 2030],
        source: "nager",
        holidays: [],
      }),
      { status: 200 }
    )) as unknown as typeof fetch;

  const data = await fetchCalendarData(2028, okFetch);
  assert.equal(data.year, 2028);
  assert.equal(data.source, "nager");

  const failFetch = (async () =>
    new Response(JSON.stringify({ error: "Parameter year tidak valid." }), {
      status: 400,
    })) as unknown as typeof fetch;

  await assert.rejects(() => fetchCalendarData(1800, failFetch), /Parameter year tidak valid/);

  const networkFail = (async () => {
    throw new Error("Network offline");
  }) as unknown as typeof fetch;

  await assert.rejects(() => fetchCalendarData(2028, networkFail), /Network offline/);
});
