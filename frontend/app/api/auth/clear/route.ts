import { NextResponse } from "next/server";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("pp_access", "", { httpOnly: true, path: "/", maxAge: 0 });
  res.cookies.set("pp_refresh", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}