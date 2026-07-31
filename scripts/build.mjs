import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/client", { recursive: true });
mkdirSync("dist/.openai", { recursive: true });
cpSync("src/worker.js", "dist/server/index.js");
const clientFiles = ["index.html", "agent.html", "portfolio.html", "styles.css", "site.js", "job-core.js", "job-agent.js", "portfolio.js", "worker.js"];
for (const file of clientFiles) cpSync(`src/${file}`, `dist/client/${file}`);
const assets = ["og.png", "favicon.svg"];
for (const asset of assets) cpSync(`public/${asset}`, `dist/client/${asset}`);
cpSync(".openai/hosting.json", "dist/.openai/hosting.json");

for (const file of ["dist/server/index.js", ...clientFiles.map(file => `dist/client/${file}`), ...assets.map(asset => `dist/client/${asset}`), "dist/.openai/hosting.json"]) {
  if (!existsSync(file)) throw new Error(`Missing build output: ${file}`);
}
