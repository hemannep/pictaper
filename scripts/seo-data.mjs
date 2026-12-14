import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { importVendor, trendsReport } from "./seo/imports.mjs";
import { keywordPlanner, pageSpeed, searchConsole } from "./seo/sources.mjs";

async function exportText(path) {
  if (!path) throw new Error("Provide an export file path.");
  const data = await readFile(path);
  return data.toString(data[0] === 255 && data[1] === 254 ? "utf16le" : "utf8");
}

async function main() {
  const [command, ...args] = process.argv.slice(2);
  let snapshot;
  if (command === "trends" && args.length === 2) {
    snapshot = trendsReport(await exportText(args[0]), args[1]);
  } else if (command === "import" && args.length === 4) {
    snapshot = importVendor(args[0], await exportText(args[1]), args[2], args[3]);
  } else if (command === "planner" && !args.length) {
    snapshot = await keywordPlanner();
  } else if (command === "search-console" && [0, 2].includes(args.length)) {
    snapshot = await searchConsole(process.env, { start: args[0], end: args[1] });
  } else if (command === "pagespeed") {
    snapshot = await pageSpeed(process.env, args.length ? args : ["/"]);
  } else {
    throw new Error("Use trends FILE MARKET, import PROVIDER FILE MARKET REPORTING_PERIOD, planner, search-console [START END], or pagespeed [/PATH ...].");
  }
  const capturedAt = new Date().toISOString();
  const slug = snapshot.source.toLowerCase().replaceAll(" ", "-");
  const destination = join(".seo-data", `${slug}-${capturedAt.replaceAll(":", "-")}.json`);
  await mkdir(".seo-data", { recursive: true, mode: 0o700 });
  await writeFile(destination, JSON.stringify({ capturedAt, ...snapshot }, null, 2) + "\n", { flag: "wx", mode: 0o600 });
  process.stdout.write(`${destination}\n`);
}

main().catch((failure) => {
  process.stderr.write(`${failure.message}\n`);
  process.exitCode = 1;
});
