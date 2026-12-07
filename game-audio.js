// Game-only audio for Highlights clips.
//
// Captures just Dead by Daylight's sound (Windows 10 2004+ process loopback,
// through the application-loopback package) and feeds it to the recorder as
// a steady 48 kHz stereo 16-bit PCM stream. While the game is closed, or
// silent, the stream carries silence so the clip timeline never stalls.
'use strict';

const path = require('path');
const { execFile } = require('child_process');

const RATE = 48000;
const BYTES_PER_SEC = RATE * 4;          // s16le stereo
const TICK_MS = 20;
const MAX_QUEUE = BYTES_PER_SEC / 2;     // keep at most ~0.5 s waiting
const POLL_MS = 3000;

let lib = null;
let libError = null;
function loadLib() {
  if (lib || libError) return lib;
  try {
    lib = require('application-loopback');
    // Packaged app: the helper .exe must run from app.asar.unpacked.
    try {
      const exe = lib.getLoopbackBinaryPath && lib.getLoopbackBinaryPath();
      if (exe && exe.includes('app.asar') && !exe.includes('app.asar.unpacked') && lib.setExecutablesRoot) {
        const binRoot = path.dirname(path.dirname(exe)).replace('app.asar', 'app.asar.unpacked');
        lib.setExecutablesRoot(binRoot);
      }
    } catch (_) {}
  } catch (err) {
    libError = err;
    lib = null;
  }
  return lib;
}

function available() {
  return process.platform === 'win32' && !!loadLib();
}

// Finds the running Dead by Daylight process (Steam, Epic or Microsoft Store build).
function findGamePid() {
  return new Promise((resolve) => {
    if (process.platform !== 'win32') return resolve(null);
    execFile('tasklist', ['/FI', 'IMAGENAME eq DeadByDaylight*', '/FO', 'CSV', '/NH'],
      { windowsHide: true, timeout: 5000 }, (err, out) => {
        if (err || !out) return resolve(null);
        const m = String(out).match(/"DeadByDaylight[^"]*\.exe","(\d+)"/i);
        resolve(m ? Number(m[1]) : null);
      });
  });
}

let session = null; // { write, pid, queue, queued, startedAt, written, tick, poll }

function stopCapture() {
  if (session && session.pid && lib) {
    try { lib.stopAudioCapture(session.pid); } catch (_) {}
  }
  if (session) session.pid = null;
}

async function checkGame() {
  const s = session;
  if (!s) return;
  const pid = await findGamePid();
  if (s !== session) return;
  if (pid === s.pid) return;
  stopCapture();
  if (!pid || !loadLib()) return;
  try {
    lib.startAudioCapture(pid, {
      onData: (chunk) => {
        if (s !== session || !chunk || !chunk.length) return;
        s.queue.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        s.queued += chunk.length;
        while (s.queued > MAX_QUEUE && s.queue.length > 1) s.queued -= s.queue.shift().length;
      }
    });
    s.pid = pid;
  } catch (err) {
    console.error('[highlights] game audio capture failed:', err);
  }
}

function take(n) {
  const s = session;
  const out = Buffer.alloc(n); // zeros = silence
  let off = 0;
  while (off < n && s.queue.length) {
    const head = s.queue[0];
    const k = Math.min(head.length, n - off);
    head.copy(out, off, 0, k);
    off += k;
    if (k === head.length) s.queue.shift(); else s.queue[0] = head.subarray(k);
    s.queued -= k;
  }
  return out;
}

// write(buffer) receives PCM in real time until stop() is called.
function start(write) {
  stop();
  const s = { write: write, pid: null, queue: [], queued: 0, startedAt: Date.now(), written: 0 };
  session = s;
  s.tick = setInterval(() => {
    if (s !== session) return;
    const due = Math.floor((Date.now() - s.startedAt) * BYTES_PER_SEC / 1000);
    let n = due - s.written;
    n -= n % 4;
    if (n <= 0) return;
    s.written += n;
    try { s.write(take(n)); } catch (_) {}
  }, TICK_MS);
  s.poll = setInterval(checkGame, POLL_MS);
  checkGame();
}

function stop() {
  if (!session) return;
  clearInterval(session.tick);
  clearInterval(session.poll);
  stopCapture();
  session = null;
}

function gameAttached() { return !!(session && session.pid); }

module.exports = { available, start, stop, gameAttached, findGamePid, RATE };
