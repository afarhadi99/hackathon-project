import { NextRequest } from "next/server";
import { authHeadersFromCookies } from "@/lib/auth";

const API_URL = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ projectId: string }> }
) {
  const { projectId } = await params;
  const authHeaders = await authHeadersFromCookies();
  const headers = new Headers({ ...authHeaders });

  const backendRes = await fetch(`${API_URL}/api/v1/projects/${projectId}/events`, {
    headers,
    cache: "no-store",
  });

  if (!backendRes.ok || !backendRes.body) {
    return new Response("Failed to connect SSE", { status: 502 });
  }
  return new Response(backendRes.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
