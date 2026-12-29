import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(ROOT, "..");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const FPS = 24;
const DURATION = 36.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS);
const NUM_BROWSERS = 4;

const outDir = path.join(ROOT, "renders");
const framesDir = path.join(ROOT, "frames_tmp");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(framesDir, { recursive: true });

// Only collect missing frames (resume safely!)
const missing = [];
for (let f = 0; f < TOTAL_FRAMES; f++) {
  const fp = path.join(framesDir, `${String(f).padStart(4, "0")}.jpg`);
  if (!fs.existsSync(fp) || fs.statSync(fp).size < 1000) missing.push(f);
}
console.log(`Already rendered: ${TOTAL_FRAMES - missing.length}/${TOTAL_FRAMES}, remaining: ${missing.length}`);

const FILES = new Map([
  ["/", path.join(ROOT, "index.html")],
  ["/index.html", path.join(ROOT, "index.html")],
  ["/d3-array.min.js", path.join(PROJ, "node_modules", "d3-array", "dist", "d3-array.min.js")],
  ["/d3-geo.min.js", path.join(PROJ, "node_modules", "d3-geo", "dist", "d3-geo.min.js")],
  ["/topojson-client.min.js", path.join(PROJ, "node_modules", "topojson-client", "dist", "topojson-client.min.js")],
  ["/countries-50m.json", path.join(PROJ, "node_modules", "world-atlas", "countries-110m.json")]
]);
const MIME = { ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8", ".json": "application/json; charset=utf-8" };

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  if (urlPath === "/favicon.ico") { res.writeHead(204); res.end(); return; }
  const fp = FILES.get(urlPath);
  if (!fp || !fs.existsSync(fp)) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { "Content-Type": MIME[path.extname(fp)] || "application/octet-stream" });
  fs.createReadStream(fp).pipe(res);
});
await new Promise(r => server.listen(0, "127.0.0.1", r));
const url = `http://127.0.0.1:${server.address().port}/index.html`;

const t0 = Date.now();
let done = 0;
let cursor = 0;

async function runWorker(id) {
  const browser = await puppeteer.launch({
    executablePath: EDGE,
    headless: true,
    protocolTimeout: 120000,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage", "--font-render-hinting=none"]
  });
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
    await page.goto(url, { waitUntil: "networkidle0" });
    await page.waitForFunction(() => window.__READY__ === true, { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    while (true) {
      const idx = cursor++;
      if (idx >= missing.length) break;
      const f = missing[idx];
      await page.evaluate(sec => window.renderFrame(sec), f / FPS);
      const buf = await page.screenshot({ type: "jpeg", quality: 92, optimizeForSpeed: true });
      fs.writeFileSync(path.join(framesDir, `${String(f).padStart(4, "0")}.jpg`), buf);
      done++;
      if (done % 60 === 0 || done === missing.length) {
        const el = (Date.now() - t0) / 1000;
        console.log(`Progress ${done}/${missing.length} (${(done/missing.length*100).toFixed(0)}%) elapsed ${el.toFixed(1)}s (${(done/el).toFixed(2)} fps)`);
      }
    }
  } finally {
    await browser.close();
  }
}

await Promise.all(Array.from({ length: NUM_BROWSERS }, (_, i) => runWorker(i)));
server.close();

const outArg = process.argv.find(a => a.startsWith("--out="));
const wavArg = process.argv.find(a => a.startsWith("--audio="));
const finalMp4 = outArg ? path.resolve(outArg.split("=")[1]) : path.join(outDir, "demo-archetype-a-final.mp4");
const wavPath = wavArg ? path.resolve(wavArg.split("=")[1]) : path.join(ROOT, "audio-norm.wav");
await new Promise((resolve, reject) => {
  const ff = spawn("ffmpeg", [
    "-y", "-hide_banner", "-loglevel", "error",
    "-framerate", String(FPS),
    "-i", path.join(framesDir, "%04d.jpg"),
    "-i", wavPath,
    "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-shortest",
    "-movflags", "+faststart", finalMp4
  ], { stdio: "inherit" });
  ff.on("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)));
});

console.log("Final muxed video:", finalMp4, "total", ((Date.now() - t0) / 1000).toFixed(1), "s");
