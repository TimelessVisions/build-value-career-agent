import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/client", { recursive: true });
mkdirSync("dist/.openai", { recursive: true });
cpSync("src/worker.js", "dist/server/index.js");
cpSync("src/index.html", "dist/client/index.html");
cpSync("src/styles.css", "dist/client/styles.css");
cpSync("src/direction-engine.js", "dist/client/direction-engine.js");
const assets = ["og.jpg", "visual-1.jpg", "visual-2.jpg", "visual-3.jpg", "visual-4.jpg", "visual-5.jpg", "visual-6.jpg"];
for (const asset of assets) cpSync(`public/${asset}`, `dist/client/${asset}`);
cpSync(".openai/hosting.json", "dist/.openai/hosting.json");

for (const file of ["dist/server/index.js", "dist/client/index.html", "dist/client/styles.css", "dist/client/direction-engine.js", ...assets.map(asset => `dist/client/${asset}`), "dist/.openai/hosting.json"]) {
  if (!existsSync(file)) throw new Error(`Missing build output: ${file}`);
}
