const globalState = globalThis as unknown as { fvcSchedulersStarted?: boolean };

function building(): boolean {
  return (
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.npm_lifecycle_event === "build"
  );
}

async function tick(): Promise<void> {
  const { maybeRefreshIfStale } = await import("./refresh-board");
  const { maybeRunWeeklyDigest } = await import("./digest");
  await maybeRefreshIfStale();
  await maybeRunWeeklyDigest();
}

export function startSchedulers(): void {
  if (globalState.fvcSchedulersStarted || building()) return;
  globalState.fvcSchedulersStarted = true;
  void tick().catch(() => undefined);
  setInterval(() => {
    void tick().catch(() => undefined);
  }, 60 * 60 * 1000);
}
