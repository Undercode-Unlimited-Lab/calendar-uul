export type HolidayCategory = "national" | "joint_leave";

export interface IndonesianHoliday {
  date: string; // YYYY-MM-DD
  name: string;
  category: HolidayCategory;
}

const HOLIDAYS_BY_YEAR: Record<number, IndonesianHoliday[]> = {
  2025: [
    { date: "2025-01-01", name: "Tahun Baru 2025 Masehi", category: "national" },
    { date: "2025-01-27", name: "Isra Mikraj Nabi Muhammad SAW", category: "national" },
    { date: "2025-01-28", name: "Cuti Bersama Tahun Baru Imlek 2576 Kongzili", category: "joint_leave" },
    { date: "2025-01-29", name: "Tahun Baru Imlek 2576 Kongzili", category: "national" },
    { date: "2025-03-28", name: "Cuti Bersama Hari Suci Nyepi Tahun Baru Saka 1947", category: "joint_leave" },
    { date: "2025-03-29", name: "Hari Suci Nyepi Tahun Baru Saka 1947", category: "national" },
    { date: "2025-03-31", name: "Hari Raya Idulfitri 1446 Hijriah", category: "national" },
    { date: "2025-04-01", name: "Hari Raya Idulfitri 1446 Hijriah", category: "national" },
    { date: "2025-04-02", name: "Cuti Bersama Hari Raya Idulfitri 1446 Hijriah", category: "joint_leave" },
    { date: "2025-04-03", name: "Cuti Bersama Hari Raya Idulfitri 1446 Hijriah", category: "joint_leave" },
    { date: "2025-04-04", name: "Cuti Bersama Hari Raya Idulfitri 1446 Hijriah", category: "joint_leave" },
    { date: "2025-04-07", name: "Cuti Bersama Hari Raya Idulfitri 1446 Hijriah", category: "joint_leave" },
    { date: "2025-04-18", name: "Wafat Yesus Kristus", category: "national" },
    { date: "2025-04-20", name: "Kebangkitan Yesus Kristus (Paskah)", category: "national" },
    { date: "2025-05-01", name: "Hari Buruh Internasional", category: "national" },
    { date: "2025-05-12", name: "Hari Raya Waisak 2569 BE", category: "national" },
    { date: "2025-05-13", name: "Cuti Bersama Hari Raya Waisak 2569 BE", category: "joint_leave" },
    { date: "2025-05-29", name: "Kenaikan Yesus Kristus", category: "national" },
    { date: "2025-05-30", name: "Cuti Bersama Kenaikan Yesus Kristus", category: "joint_leave" },
    { date: "2025-06-01", name: "Hari Lahir Pancasila", category: "national" },
    { date: "2025-06-06", name: "Hari Raya Iduladha 1446 Hijriah", category: "national" },
    { date: "2025-06-27", name: "1 Muharam Tahun Baru Islam 1447 Hijriah", category: "national" },
    { date: "2025-08-17", name: "Proklamasi Kemerdekaan RI", category: "national" },
    { date: "2025-08-18", name: "Cuti Bersama Proklamasi Kemerdekaan RI", category: "joint_leave" },
    { date: "2025-09-05", name: "Maulid Nabi Muhammad SAW", category: "national" },
    { date: "2025-12-25", name: "Kelahiran Yesus Kristus (Natal)", category: "national" },
    { date: "2025-12-26", name: "Cuti Bersama Kelahiran Yesus Kristus (Natal)", category: "joint_leave" },
  ],
  2026: [
    { date: "2026-01-01", name: "Tahun Baru 2026 Masehi", category: "national" },
    { date: "2026-01-16", name: "Isra Mikraj Nabi Muhammad SAW", category: "national" },
    { date: "2026-02-16", name: "Cuti Bersama Tahun Baru Imlek 2577 Kongzili", category: "joint_leave" },
    { date: "2026-02-17", name: "Tahun Baru Imlek 2577 Kongzili", category: "national" },
    { date: "2026-03-18", name: "Cuti Bersama Hari Suci Nyepi Tahun Baru Saka 1948", category: "joint_leave" },
    { date: "2026-03-19", name: "Hari Suci Nyepi Tahun Baru Saka 1948", category: "national" },
    { date: "2026-03-20", name: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", category: "joint_leave" },
    { date: "2026-03-21", name: "Hari Raya Idulfitri 1447 Hijriah", category: "national" },
    { date: "2026-03-22", name: "Hari Raya Idulfitri 1447 Hijriah", category: "national" },
    { date: "2026-03-23", name: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", category: "joint_leave" },
    { date: "2026-03-24", name: "Cuti Bersama Hari Raya Idulfitri 1447 Hijriah", category: "joint_leave" },
    { date: "2026-04-03", name: "Wafat Yesus Kristus", category: "national" },
    { date: "2026-04-05", name: "Kebangkitan Yesus Kristus (Paskah)", category: "national" },
    { date: "2026-05-01", name: "Hari Buruh Internasional", category: "national" },
    { date: "2026-05-14", name: "Kenaikan Yesus Kristus", category: "national" },
    { date: "2026-05-15", name: "Cuti Bersama Kenaikan Yesus Kristus", category: "joint_leave" },
    { date: "2026-05-27", name: "Hari Raya Iduladha 1447 Hijriah", category: "national" },
    { date: "2026-05-28", name: "Cuti Bersama Hari Raya Iduladha 1447 Hijriah", category: "joint_leave" },
    { date: "2026-05-31", name: "Hari Raya Waisak 2570 BE", category: "national" },
    { date: "2026-06-01", name: "Hari Lahir Pancasila", category: "national" },
    { date: "2026-06-16", name: "1 Muharam Tahun Baru Islam 1448 Hijriah", category: "national" },
    { date: "2026-08-17", name: "Proklamasi Kemerdekaan RI", category: "national" },
    { date: "2026-08-25", name: "Maulid Nabi Muhammad SAW", category: "national" },
    { date: "2026-12-24", name: "Cuti Bersama Kelahiran Yesus Kristus (Natal)", category: "joint_leave" },
    { date: "2026-12-25", name: "Kelahiran Yesus Kristus (Natal)", category: "national" },
  ],
};

export function hasOfficialHolidayData(year: number): boolean {
  return year in HOLIDAYS_BY_YEAR;
}

export function getHolidayMapForYear(year: number): Map<string, IndonesianHoliday> {
  const map = new Map<string, IndonesianHoliday>();
  for (const item of HOLIDAYS_BY_YEAR[year] ?? []) {
    map.set(item.date, item);
  }
  return map;
}

export function getHolidaysForMonth(year: number, monthIndex: number): IndonesianHoliday[] {
  const prefix = `${year}-${String(monthIndex + 1).padStart(2, "0")}-`;
  return (HOLIDAYS_BY_YEAR[year] ?? []).filter((h) => h.date.startsWith(prefix));
}

export function getHolidaysForYearFallback(year: number) {
  return (HOLIDAYS_BY_YEAR[year] ?? []).map((h) => ({
    date: h.date,
    name: h.name,
    type: (h.category === "joint_leave" ? "cuti" : "national") as "national" | "cuti",
    description: h.name,
  }));
}
