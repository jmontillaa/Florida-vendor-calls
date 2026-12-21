import { requireOwner } from "@/lib/owner";
import { latestRefresh, refreshBoard } from "@/lib/refresh-board";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const globalState = globalThis as unknown as { fvcRefreshPromise?: Promise<unknown> };

async function refreshRunning(): Promise<boolean> {
  if (globalState.fvcRefreshPromise) return true;
  const rows = await sql<{ locked_at: string | Date | null }>(
    "select locked_at from refresh_lock where id = 1",
  ).catch(() => []);
  const lockedAt = rows[0]?.locked_at;
  if (!lockedAt) return false;
  const stamp = lockedAt instanceof Date ? lockedAt.getTime() : Date.parse(String(lockedAt));
  return Number.isFinite(stamp) && Date.now() - stamp < 30 * 60 * 1000;
}

export async function POST(request: Request) {
  const owner = await requireOwner(request);
  if (owner instanceof Response) return owner;

  if (await refreshRunning()) {
    return Response.json(
      { running: true, refresh: await latestRefresh().catch(() => null) },
      { status: 202, headers: { "cache-control": "private, no-store" } },
    );
  }

  globalState.fvcRefreshPromise = refreshBoard("admin").finally(() => {
    globalState.fvcRefreshPromise = undefined;
  });

  return Response.json(
    { running: true, refresh: await latestRefresh().catch(() => null) },
    { status: 202, headers: { "cache-control": "private, no-store" } },
  );
}
