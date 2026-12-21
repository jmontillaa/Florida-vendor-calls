export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startSchedulers } = await import("./lib/scheduler");
    startSchedulers();
  }
}
