import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/client", { recursive: true });
mkdirSync("dist/.openai", { recursive: true });
cpSync("src/worker.js", "dist/server/index.js");
const clientFiles = ["index.html", "agent.html", "portfolio.html", "styles.css", "site.js", "job-core.js", "job-agent.js", "command-loader.js", "portfolio.js", "worker.js", "manifest.webmanifest", "sw.js"];
for (const file of clientFiles) cpSync(`src/${file}`, `dist/client/${file}`);
const cssPath = "dist/client/styles.css";
const minifyCss = source => {
  let output = "", quote = "", pendingSpace = false;
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (!quote && character === "/" && source[index + 1] === "*") {
      index = source.indexOf("*/", index + 2);
      if (index < 0) break;
      index += 1;
      continue;
    }
    if (quote) {
      output += character;
      if (character === "\\") output += source[++index] || "";
      else if (character === quote) quote = "";
      continue;
    }
    if (character === '"' || character === "'") {
      quote = character;
      output += character;
      continue;
    }
    if (/\s/.test(character)) {
      pendingSpace = true;
      continue;
    }
    if (pendingSpace && output && !"{}:;,>".includes(output.at(-1)) && !"{}:;,>".includes(character)) output += " ";
    pendingSpace = false;
    output += character;
  }
  return output.replace(/;}/g, "}").trim();
};
const cssSource = readFileSync(cssPath, "utf8");
const landingStart = cssSource.indexOf("/* Landing */");
const commandStart = cssSource.indexOf("/* Command center */");
if (landingStart < 0 || commandStart < 0) throw new Error("CSS build markers are missing");
writeFileSync(cssPath, minifyCss(cssSource));
writeFileSync("dist/client/agent-styles.css", minifyCss(`${cssSource.slice(0, landingStart)}\n${cssSource.slice(commandStart)}`));
const assets = ["og.png", "favicon.svg"];
for (const asset of assets) cpSync(`public/${asset}`, `dist/client/${asset}`);
cpSync(".openai/hosting.json", "dist/.openai/hosting.json");

for (const file of ["dist/server/index.js", ...clientFiles.map(file => `dist/client/${file}`), "dist/client/agent-styles.css", ...assets.map(asset => `dist/client/${asset}`), "dist/.openai/hosting.json"]) {
  if (!existsSync(file)) throw new Error(`Missing build output: ${file}`);
}
