import { NextRequest, NextResponse } from "next/server";
import { buildNavYears } from "@/lib/calendar-api";
import { resolveHolidaysForYear } from "@/lib/holidays-server";

export async function GET(request: NextRequest) {
  const rawYear = request.nextUrl.searchParams.get("year");
  const parsedYear = rawYear ? Number(rawYear) : new Date().getUTCFullYear();

  if (!Number.isInteger(parsedYear) || parsedYear < 1970 || parsedYear > 2100) {
    return NextResponse.json(
      { error: "Parameter year harus berupa bilangan bulat antara 1970 dan 2100." },
      { status: 400 }
    );
  }

  const { holidays, source, warning } = await resolveHolidaysForYear(parsedYear);

  return NextResponse.json({
    year: parsedYear,
    navYears: buildNavYears(parsedYear),
    source,
    holidays,
    ...(warning ? { warning } : {}),
  });
}
