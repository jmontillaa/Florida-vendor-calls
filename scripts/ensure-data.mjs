import { access } from "node:fs/promises";
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const dataPath = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "listings.json");

try {
  await access(dataPath);
} catch {
  const child = spawn(process.execPath, ["scripts/refresh-events.mjs"], {
    stdio: "inherit",
    cwd: join(dirname(fileURLToPath(import.meta.url)), ".."),
  });
  const code = await new Promise((resolve) => child.on("exit", resolve));
  if (code !== 0) process.exit(code ?? 1);
}
