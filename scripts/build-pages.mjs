import { cp, mkdir, rm } from "node:fs/promises";
import { build } from "esbuild";

const output = new URL("../dist/", import.meta.url);
const sourceAssets = new URL("../public/", import.meta.url);

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
await cp(sourceAssets, output, { recursive: true });

await build({
  entryPoints: ["src/index.js"],
  outfile: "dist/_worker.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  sourcemap: false,
  legalComments: "none"
});

console.log("Pages build ready: dist/ contains public assets and the bundled _worker.js.");
console.log("Configure Pages D1 binding DB and required secrets in Cloudflare before production use.");
