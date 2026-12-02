import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({ message: "Hello, world!" });
}

export const dynamic = 'force-dynamic'; // V321b — /api (nadi kesehatan) tak boleh dieksekusi saat prerender build
