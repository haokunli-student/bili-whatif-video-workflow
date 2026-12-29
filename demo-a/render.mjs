import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PROJ = path.resolve(ROOT, "..");
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const FPS = 30;
const DURATION = 36.0;
const TOTAL_FRAMES = Math.round(DURATION * FPS);

const mode = process.argv.includes("--video") ? "video" : "stills";
const outDir = path.join(ROOT, "renders");
const cmpDir = path.join(ROOT, "compare");
fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(cmpDir, { recursive: true });

// Minimal static server mapping local files + node_modules vendor assets
const FILES = new Map([
  ["/", path.join(ROOT, "index.html")],
  ["/index.html", path.join(ROOT, "index.html")],
  ["/d3-array.min.js", path.join(PROJ, "node_modules", "d3-array", "dist", "d3-array.min.js")],
  ["/d3-geo.min.js", path.join(PROJ, "node_modules", "d3-geo", "dist", "d3-geo.min.js")],
  ["/topojson-client.min.js", path.join(PROJ, "node_modules", "topojson-client", "dist", "topojson-client.min.js")],
  ["/countries-50m.json", path.join(PROJ, "node_modules", "world-atlas", "countries-50m.json")]
]);

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8"
};

const server = http.createServer((req, res) => {
  const urlPath = (req.url || "/").split("?")[0];
  const filePath = FILES.get(urlPath);
  if (!filePath || !fs.existsSync(filePath)) {
    res.writeHead(404); res.end("Not found"); return;
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(filePath)] || "application/octet-stream" });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();
const url = `http://127.0.0.1:${port}/index.html`;

const browser = await puppeteer.launch({
  executablePath: EDGE,
  headless: true,
  args: [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-gpu-sandbox",
    "--font-render-hinting=none"
  ]
});

try {
  const page = await browser.newPage();
  page.on("pageerror", err => console.error("PAGEERROR:", err.message));
  page.on("console", msg => { if (msg.type() === "error") console.error("CONSOLE:", msg.text()); });
  await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
  await page.goto(url, { waitUntil: "networkidle0" });
  await page.waitForFunction(() => window.__READY__ === true, { timeout: 15000 });
  // Small pause for fonts
  await page.evaluate(() => document.fonts.ready);

  if (mode === "stills") {
    const tagArg = process.argv.find(a => a.startsWith("--tag="));
    const tag = tagArg ? tagArg.split("=")[1] : "v1";
    const shots = [
      { name: "title", t: 2.2 },
      { name: "countdown", t: 6.2 },
      { name: "void", t: 9.8 },
      { name: "waveform", t: 14.2 },
      { name: "chairs", t: 19.5 },
      { name: "badges", t: 24.5 },
      { name: "quote", t: 29.0 },
      { name: "ping", t: 33.8 }
    ];
    for (const s of shots) {
      await page.evaluate(t => window.renderFrame(t), s.t);
      const out = path.join(cmpDir, `demo-${tag}-${s.name}.jpg`);
      await page.screenshot({ path: out, type: "jpeg", quality: 90 });
    }
    await page.evaluate(() => window.renderChinaCloseup && window.renderChinaCloseup());
    await page.screenshot({ path: path.join(cmpDir, `demo-${tag}-china-closeup.jpg`), type: "jpeg", quality: 92 });
    console.log(`Captured ${shots.length + 1} stills with tag=${tag}`);
  } else {
    const rawMp4 = path.join(outDir, "video-silent.mp4");
    const outArg = process.argv.find(a => a.startsWith("--out="));
    const finalMp4 = outArg ? outArg.split("=")[1] : path.join(outDir, "demo-archetype-a-final.mp4");
    const wavPath = path.join(ROOT, "audio-norm.wav");

    const ff = spawn("ffmpeg", [
      "-y", "-hide_banner", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(FPS), "-vcodec", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "veryfast", "-crf", "18", "-pix_fmt", "yuv420p",
      "-movflags", "+faststart", rawMp4
    ], { stdio: ["pipe", "inherit", "inherit"] });

    const t0 = Date.now();
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      const t = f / FPS;
      await page.evaluate(sec => window.renderFrame(sec), t);
      const buf = await page.screenshot({ type: "jpeg", quality: 92 });
      const ok = ff.stdin.write(buf);
      if (!ok) await new Promise(r => ff.stdin.once("drain", r));
      if (f % 180 === 0 || f === TOTAL_FRAMES - 1) {
        console.log(`Frame ${f+1}/${TOTAL_FRAMES} (${((f+1)/TOTAL_FRAMES*100).toFixed(0)}%) elapsed ${((Date.now()-t0)/1000).toFixed(1)}s`);
      }
    }
    ff.stdin.end();
    await new Promise((resolve, reject) => {
      ff.on("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exit ${code}`)));
    });

    // Mux with normalized procedural audio
    if (fs.existsSync(wavPath)) {
      await new Promise((resolve, reject) => {
        const mux = spawn("ffmpeg", [
          "-y", "-hide_banner", "-loglevel", "error",
          "-i", rawMp4, "-i", wavPath,
          "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest",
          "-movflags", "+faststart", finalMp4
        ], { stdio: "inherit" });
        mux.on("close", code => code === 0 ? resolve() : reject(new Error(`mux exit ${code}`)));
      });
      console.log("Final muxed video:", finalMp4);
    } else {
      fs.copyFileSync(rawMp4, finalMp4);
      console.log("Video without audio:", finalMp4);
    }
  }
} finally {
  await browser.close();
  server.close();
}
