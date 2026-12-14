import { cp, mkdir, readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { heicEnginePath, pdfEnginePath } from "../lib/engine-assets.mjs";

const require = createRequire(import.meta.url);

async function copyAssets(packageName, entry, publicPath, sources) {
  const root = dirname(require.resolve(`${packageName}/${entry}`));
  const { version } = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  if (!publicPath.endsWith(`/${packageName}-${version}`)) throw new Error(`Update the engine asset path for ${packageName} ${version}.`);
  const destination = join(process.cwd(), "public", publicPath);
  await mkdir(destination, { recursive: true });
  await Promise.all(sources.map(([source, target]) => cp(join(root, source), join(destination, target), { recursive: true })));
}

await Promise.all([
  copyAssets("libheif-js", "package.json", heicEnginePath, [
    ["libheif-wasm/libheif-bundle.mjs", "heif.mjs"],
    ["libheif-wasm/LICENSE", "LICENSE"],
  ]),
  copyAssets("pdfjs-dist", "package.json", pdfEnginePath, [
    ["build/pdf.worker.min.mjs", "pdf.worker.min.mjs"],
    ["build/pdf.renderer.min.mjs", "pdf.renderer.min.mjs"],
    ["cmaps", "cmaps"],
    ["iccs", "iccs"],
    ["standard_fonts", "standard_fonts"],
    ["wasm", "wasm"],
    ["LICENSE", "LICENSE"],
  ]),
]);
