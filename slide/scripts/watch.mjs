import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const slideRoot = path.resolve(scriptDir, "..");
const buildScript = path.join(scriptDir, "build.mjs");
let timer;
let running = false;
let pending = false;

function runBuild() {
  if (running) {
    pending = true;
    return;
  }
  running = true;
  const child = spawn(process.execPath, [buildScript], {
    cwd: path.resolve(slideRoot, ".."),
    stdio: "inherit",
  });
  child.on("exit", (code) => {
    running = false;
    if (pending) {
      pending = false;
      schedule();
    } else if (code !== 0) {
      console.error(`[watch] build exited with ${code}`);
    }
  });
}

function schedule() {
  clearTimeout(timer);
  timer = setTimeout(runBuild, 120);
}

for (const dir of [path.join(slideRoot, "content"), path.join(slideRoot, "assets")]) {
  if (!fs.existsSync(dir)) continue;
  fs.watch(dir, { recursive: true }, schedule);
}

console.log("[watch] watching slide/content and slide/assets");
runBuild();
