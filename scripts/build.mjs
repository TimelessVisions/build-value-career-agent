import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";

rmSync("dist", { recursive: true, force: true });
mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/client", { recursive: true });
cpSync("src/worker.js", "dist/server/index.js");
cpSync("src/index.html", "dist/client/index.html");
cpSync("src/styles.css", "dist/client/styles.css");
cpSync("public/og.png", "dist/client/og.png");

for (const file of ["dist/server/index.js", "dist/client/index.html", "dist/client/styles.css", "dist/client/og.png"]) {
  if (!existsSync(file)) throw new Error(`Missing build output: ${file}`);
}
