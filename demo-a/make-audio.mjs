import fs from "node:fs";
import path from "node:path";

const SAMPLE_RATE = 44100;
const DURATION = 36.0;
const TOTAL = Math.floor(SAMPLE_RATE * DURATION);

const L = new Float32Array(TOTAL);
const R = new Float32Array(TOTAL);

function addSample(i, vl, vr = vl) {
  if (i >= 0 && i < TOTAL) { L[i] += vl; R[i] += vr; }
}

// Low dark cinematic ambient drone (D1 + A1 + F2 subtle beating)
for (let i = 0; i < TOTAL; i++) {
  const t = i / SAMPLE_RATE;
  // Fade in/out envelope + swell after twist
  const env = Math.min(1, t / 1.5) * Math.min(1, (DURATION - t) / 1.2);
  const tension = t >= 8.0 && t < 31.5 ? 1.0 : t >= 31.5 ? 1.22 : 0.72;
  const f1 = 55.0; // A1
  const f2 = 82.41; // E2
  const f3 = 110.0 + Math.sin(t * 0.25) * 0.6;
  const pad = (
    Math.sin(2 * Math.PI * f1 * t) * 0.16 +
    Math.sin(2 * Math.PI * f2 * t + 0.4) * 0.08 +
    Math.sin(2 * Math.PI * f3 * t + 1.1) * 0.045
  ) * env * tension;
  // Subtle pulse rhythm (1 Hz heartbeat feel)
  const pulse = Math.pow(Math.max(0, Math.sin(Math.PI * t * (t >= 31.5 ? 1.3 : 1.0))), 10) * 0.08 * env;
  addSample(i, pad + pulse * 0.9, pad + pulse * 1.0);
}

// Countdown clock ticks (4, 5, 6, 7s) + twist ticks (31.5, 32.5, 33.5s)
function addTick(tSec, gain = 0.25) {
  const start = Math.floor(tSec * SAMPLE_RATE);
  const len = Math.floor(0.055 * SAMPLE_RATE);
  for (let k = 0; k < len; k++) {
    const dt = k / SAMPLE_RATE;
    const e = Math.exp(-dt * 75);
    const s = (Math.sin(2 * Math.PI * 1680 * dt) * 0.6 + Math.sin(2 * Math.PI * 3360 * dt) * 0.3) * e * gain;
    addSample(start + k, s, s);
  }
}
[4.2, 5.0, 6.0, 7.0, 31.6, 32.8].forEach(t => addTick(t, 0.22));

// Sub-bass shockwave boom at 8.0s (disappearance impact)
function addBoom(tSec, gain = 0.52) {
  const start = Math.floor(tSec * SAMPLE_RATE);
  const len = Math.floor(2.6 * SAMPLE_RATE);
  for (let k = 0; k < len; k++) {
    const dt = k / SAMPLE_RATE;
    const freq = 115 * Math.exp(-dt * 3.1) + 32;
    const e = Math.exp(-dt * 1.55);
    const sub = Math.sin(2 * Math.PI * freq * dt) * e * gain;
    const air = (Math.random() * 2 - 1) * Math.exp(-dt * 7.5) * gain * 0.2;
    addSample(start + k, sub + air, sub - air * 0.5);
  }
}
addBoom(8.0, 0.52);
addBoom(27.1, 0.28);

// Subtle hotline ring / disconnect tone (12.4s, 14.2s)
function addRing(tSec, freq = 440, dur = 0.7, gain = 0.08) {
  const start = Math.floor(tSec * SAMPLE_RATE);
  const len = Math.floor(dur * SAMPLE_RATE);
  for (let k = 0; k < len; k++) {
    const dt = k / SAMPLE_RATE;
    const e = Math.min(1, dt * 40) * Math.min(1, (dur - dt) * 40);
    const s = (Math.sin(2 * Math.PI * freq * dt) + Math.sin(2 * Math.PI * (freq * 1.09) * dt)) * 0.5 * e * gain;
    addSample(start + k, s * 0.85, s);
  }
}
addRing(12.4, 420, 0.65, 0.07);
addRing(14.0, 420, 0.65, 0.07);
addRing(15.6, 360, 0.22, 0.09);

// Radar sonar ping for twist (31.8, 33.3, 34.8s)
function addPing(tSec, gain = 0.22) {
  const start = Math.floor(tSec * SAMPLE_RATE);
  const len = Math.floor(1.4 * SAMPLE_RATE);
  for (let k = 0; k < len; k++) {
    const dt = k / SAMPLE_RATE;
    const e = Math.exp(-dt * 3.8);
    const s = (Math.sin(2 * Math.PI * 1046 * dt) * 0.7 + Math.sin(2 * Math.PI * 2093 * dt) * 0.18) * e * gain;
    addSample(start + k, s * 0.9, s);
  }
}
addPing(31.8, 0.22);
addPing(33.3, 0.20);
addPing(34.8, 0.24);

// Subtle chime transitions
function addChime(tSec, f = 587, gain = 0.08) {
  const start = Math.floor(tSec * SAMPLE_RATE);
  const len = Math.floor(0.8 * SAMPLE_RATE);
  for (let k = 0; k < len; k++) {
    const dt = k / SAMPLE_RATE;
    const e = Math.exp(-dt * 4.5);
    const s = Math.sin(2 * Math.PI * f * dt) * e * gain;
    addSample(start + k, s, s * 0.9);
  }
}
addChime(17.3, 523.25, 0.09);
addChime(22.2, 659.25, 0.08);

// Soft limiter + 16-bit PCM WAV writer
const outPath = path.resolve(process.argv[2] || "demo-a/audio-raw.wav");
const numBytes = TOTAL * 4;
const buf = Buffer.alloc(44 + numBytes);
buf.write("RIFF", 0);
buf.writeUInt32LE(36 + numBytes, 4);
buf.write("WAVE", 8);
buf.write("fmt ", 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20); // PCM
buf.writeUInt16LE(2, 22); // stereo
buf.writeUInt32LE(SAMPLE_RATE, 24);
buf.writeUInt32LE(SAMPLE_RATE * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write("data", 36);
buf.writeUInt32LE(numBytes, 40);

for (let i = 0; i < TOTAL; i++) {
  const lv = Math.tanh(L[i]) * 32000;
  const rv = Math.tanh(R[i]) * 32000;
  buf.writeInt16LE(Math.round(lv), 44 + i * 4);
  buf.writeInt16LE(Math.round(rv), 44 + i * 4 + 2);
}
fs.writeFileSync(outPath, buf);
console.log("Wrote audio:", outPath, (buf.length / 1024 / 1024).toFixed(2), "MB");
