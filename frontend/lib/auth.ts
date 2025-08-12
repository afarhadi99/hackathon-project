"use server";
import { cookies } from "next/headers";

export async function getAccessTokenFromCookies(): Promise<string | null> {
  const cookieStore = await cookies();
  const t = cookieStore.get("pp_access")?.value || null;
  return t;
}

export async function authHeadersFromCookies(): Promise<HeadersInit> {
  const token = await getAccessTokenFromCookies();
  return token ? { Authorization: `Bearer ${token}` } : {};
}