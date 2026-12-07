// ---------------------------------------------------------------------
// Highlights: replay-buffer recorder
// ---------------------------------------------------------------------
// While "Recording" is on, one FFmpeg process captures the primary
// screen (plus, optionally, the system audio the renderer feeds in on
// stdin) and writes it as a ring of short MPEG-TS segments in a temp
// folder. Saving a clip just copies the newest segments and joins them
// into one MP4 -- no re-encoding, so it is quick and costs no quality.
//
// Encoding runs on the graphics card whenever one is available (NVIDIA
// NVENC, AMD AMF, Intel Quick Sync); the first combination that actually
// works on this PC is found once by a short test run and remembered.
// Screen capture uses Desktop Duplication (ddagrab), the same kind of
// capture OBS uses, with GDI capture as a fallback. Nothing is injected
// into the game.

const { spawn, execFile } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const SEGMENT_SECONDS = 2;

const QUALITY = {
  high:   { fps: 60, bitrate: 30 },
  medium: { fps: 60, bitrate: 16 },
  light:  { fps: 30, bitrate: 8 }
};

let ffmpegOverride = null;      // tests only
function ffmpegPath() {
  if (ffmpegOverride) return ffmpegOverride;
  let p = null;
  try { p = require('ffmpeg-static'); } catch (e) { return null; }
  if (!p) return null;
  // Inside the packaged app the binary lives outside the asar archive.
  return String(p).replace('app.asar' + path.sep, 'app.asar.unpacked' + path.sep);
}

function runFfmpeg(args, timeoutMs) {
  return new Promise((resolve) => {
    const ff = ffmpegPath();
    if (!ff) return resolve({ code: -1, stderr: 'ffmpeg not found' });
    execFile(ff, args, { windowsHide: true, timeout: timeoutMs || 15000, maxBuffer: 4 * 1024 * 1024 },
      (err, _stdout, stderr) => {
        resolve({ code: err ? (typeof err.code === 'number' ? err.code : -1) : 0, stderr: String(stderr || '') });
      });
  });
}

// ----- capture + encoder building blocks -----
// capture: 'ddagrab' (frames stay on the GPU), 'ddagrab-dl' (downloaded
// to normal memory, works with every encoder) or 'gdigrab'.
function videoInputArgs(capture, fps, bounds) {
  if (capture === 'test') {
    return ['-re', '-f', 'lavfi', '-i', 'testsrc2=size=1280x720:rate=' + fps];
  }
  if (capture === 'gdigrab') {
    const a = ['-thread_queue_size', '1024', '-f', 'gdigrab', '-framerate', String(fps), '-draw_mouse', '0'];
    if (bounds && bounds.width && bounds.height) {
      a.push('-offset_x', String(bounds.x || 0), '-offset_y', String(bounds.y || 0),
             '-video_size', bounds.width + 'x' + bounds.height);
    }
    a.push('-i', 'desktop');
    return a;
  }
  // ddagrab is a filter source; output_idx 0 = first monitor.
  return ['-thread_queue_size', '1024', '-f', 'lavfi', '-i',
          'ddagrab=output_idx=0:framerate=' + fps + ':draw_mouse=0'];
}

function videoFilterArgs(capture, encoder) {
  const sw = encoder === 'libx264' ? 'yuv420p' : 'nv12';
  if (capture === 'ddagrab') return [];                         // GPU frames straight into NVENC/AMF
  if (capture === 'ddagrab-dl') return ['-vf', 'hwdownload,format=bgra,format=' + sw];
  return ['-vf', 'format=' + sw];
}

function encoderArgs(encoder, quality) {
  const q = QUALITY[quality] || QUALITY.high;
  const fps = encoder === 'libx264' ? Math.min(q.fps, 30) : q.fps;
  const br = q.bitrate;
  const gop = String(fps * SEGMENT_SECONDS);
  const rate = ['-b:v', br + 'M', '-maxrate', Math.round(br * 1.5) + 'M', '-bufsize', (br * 2) + 'M'];
  const common = ['-g', gop, '-bf', '0', '-force_key_frames', 'expr:gte(t,n_forced*' + SEGMENT_SECONDS + ')'];
  switch (encoder) {
    case 'h264_nvenc': return ['-c:v', 'h264_nvenc', '-preset', 'p4', '-rc', 'vbr', '-forced-idr', '1'].concat(rate, common);
    case 'h264_amf':   return ['-c:v', 'h264_amf', '-quality', 'speed', '-rc', 'vbr_peak'].concat(rate, common);
    case 'h264_qsv':   return ['-c:v', 'h264_qsv', '-preset', 'veryfast'].concat(rate, common);
    default:           return ['-c:v', 'libx264', '-preset', 'ultrafast', '-tune', 'zerolatency', '-crf', '23'].concat(common);
  }
}

function fpsFor(encoder, quality) {
  const q = QUALITY[quality] || QUALITY.high;
  return encoder === 'libx264' ? Math.min(q.fps, 30) : q.fps;
}

// ----- one-time detection of what works on this PC -----
const CANDIDATES = [
  ['ddagrab', 'h264_nvenc'], ['ddagrab', 'h264_amf'],
  ['ddagrab-dl', 'h264_nvenc'], ['ddagrab-dl', 'h264_amf'], ['ddagrab-dl', 'h264_qsv'],
  ['gdigrab', 'h264_nvenc'], ['gdigrab', 'h264_amf'], ['gdigrab', 'h264_qsv'],
  ['ddagrab-dl', 'libx264'], ['gdigrab', 'libx264']
];
let detected = null;
let detecting = null;

async function detect(bounds) {
  if (detected) return detected;
  if (detecting) return detecting;
  detecting = (async () => {
    const ff = ffmpegPath();
    if (!ff || !fs.existsSync(ff)) return { ok: false, reason: 'no-ffmpeg' };
    for (const [capture, encoder] of CANDIDATES) {
      const fps = fpsFor(encoder, 'light');
      const args = ['-hide_banner', '-loglevel', 'error']
        .concat(videoInputArgs(capture === 'ddagrab-dl' ? 'ddagrab' : capture, fps, bounds))
        .concat(videoFilterArgs(capture, encoder))
        .concat(encoderArgs(encoder, 'light'))
        .concat(['-frames:v', '15', '-f', 'null', '-']);
      const r = await runFfmpeg(args, 12000);
      if (r.code === 0) {
        detected = { ok: true, capture: capture, encoder: encoder };
        return detected;
      }
    }
    return { ok: false, reason: 'no-encoder' };
  })();
  const result = await detecting;
  detecting = null;
  return result;
}

// ----- recording -----
let proc = null;
let segDir = null;
let current = null;          // { capture, encoder, audio, seconds, quality, startedAt }
let lastError = '';
let onStateChange = () => {};
let stopping = false;

function setStateListener(fn) { onStateChange = typeof fn === 'function' ? fn : () => {}; }

function state() {
  return {
    recording: !!proc,
    encoder: current ? current.encoder : (detected && detected.encoder) || null,
    capture: current ? current.capture : null,
    audio: !!(current && current.audio),
    seconds: current ? current.seconds : null,
    error: lastError || null
  };
}

function cleanDir(dir) {
  if (!dir) return;
  try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) { /* in use, try later */ }
}

async function start(opts) {
  opts = opts || {};
  if (proc) return { ok: true, already: true, state: state() };
  lastError = '';
  const quality = QUALITY[opts.quality] ? opts.quality : 'high';
  const seconds = Math.max(5, Math.min(180, parseInt(opts.seconds, 10) || 30));

  let pick;
  if (opts.testCapture) pick = { ok: true, capture: 'test', encoder: opts.testEncoder || 'libx264' };
  else pick = await detect(opts.bounds);
  if (!pick.ok) { lastError = pick.reason; onStateChange(state()); return { ok: false, reason: pick.reason }; }

  // Leftovers from a previous run that was closed abruptly.
  try {
    fs.readdirSync(os.tmpdir())
      .filter((n) => /^dbd-kovax-(replay|clip)-/.test(n))
      .forEach((n) => cleanDir(path.join(os.tmpdir(), n)));
  } catch (e) { /* ignore */ }
  segDir = path.join(os.tmpdir(), 'dbd-kovax-replay-' + process.pid + '-' + Date.now());
  fs.mkdirSync(segDir, { recursive: true });

  const fps = fpsFor(pick.encoder, quality);
  const wrap = Math.ceil(seconds / SEGMENT_SECONDS) + 4;
  const args = ['-hide_banner', '-loglevel', 'error', '-y']
    .concat(videoInputArgs(pick.capture === 'ddagrab-dl' ? 'ddagrab' : pick.capture, fps, opts.bounds));
  // Audio arrives on stdin: either live WebM/Opus from the renderer's
  // whole-PC capture, or raw 16-bit stereo PCM from the game-only capture.
  const audioIn = opts.audioInput || (opts.audio ? { format: 'webm' } : null);
  if (audioIn && audioIn.format === 'pcm') {
    args.push('-thread_queue_size', '4096', '-f', 's16le', '-ar', String(audioIn.rate || 48000), '-ac', '2', '-i', 'pipe:0');
  } else if (audioIn) {
    args.push('-thread_queue_size', '4096', '-f', 'matroska', '-i', 'pipe:0');
  }
  opts.audio = !!audioIn;
  args.push('-map', '0:v:0');
  if (opts.audio) args.push('-map', '1:a:0');
  args.push.apply(args, videoFilterArgs(pick.capture, pick.encoder));
  args.push.apply(args, encoderArgs(pick.encoder, quality));
  if (opts.audio) args.push('-c:a', 'aac', '-b:a', '160k', '-af', 'aresample=async=1000');
  args.push('-f', 'segment', '-segment_time', String(SEGMENT_SECONDS), '-segment_format', 'mpegts',
            '-segment_wrap', String(wrap), '-reset_timestamps', '0',
            path.join(segDir, 'seg%03d.ts'));

  const ff = ffmpegPath();
  let child;
  try {
    child = spawn(ff, args, { windowsHide: true, stdio: [opts.audio ? 'pipe' : 'ignore', 'ignore', 'pipe'] });
  } catch (e) {
    lastError = 'spawn-failed';
    cleanDir(segDir); segDir = null;
    onStateChange(state());
    return { ok: false, reason: 'spawn-failed' };
  }
  let errTail = '';
  child.stderr.on('data', (d) => { errTail = (errTail + d.toString()).slice(-2000); });
  if (child.stdin) child.stdin.on('error', () => {});
  proc = child;
  current = { capture: pick.capture, encoder: pick.encoder, audio: !!opts.audio, seconds: seconds, quality: quality, startedAt: Date.now() };
  const myDir = segDir;
  child.on('exit', (code) => {
    if (proc === child) {
      proc = null;
      if (!stopping && code !== 0) lastError = (errTail.trim().split('\n').pop() || 'stopped') ;
      current = null;
      onStateChange(state());
    }
    setTimeout(() => cleanDir(myDir), 1500);
  });
  onStateChange(state());
  return { ok: true, state: state() };
}

function writeAudio(chunk) {
  if (!proc || !current || !current.audio || !proc.stdin || proc.stdin.destroyed) return;
  try { proc.stdin.write(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)); } catch (e) { /* ffmpeg gone */ }
}

function stop() {
  if (!proc) return;
  stopping = true;
  const child = proc;
  try { if (child.stdin && !child.stdin.destroyed) child.stdin.end(); } catch (e) {}
  try { child.kill(); } catch (e) {}
  proc = null;
  current = null;
  stopping = false;
  onStateChange(state());
}

function listSegments(dir) {
  try {
    return fs.readdirSync(dir)
      .filter((f) => /^seg\d+\.ts$/.test(f))
      .map((f) => {
        const full = path.join(dir, f);
        const st = fs.statSync(full);
        return { full: full, mtime: st.mtimeMs, size: st.size };
      })
      .filter((s) => s.size > 0)
      .sort((a, b) => a.mtime - b.mtime);
  } catch (e) { return []; }
}

// Joins the newest segments (enough to cover `seconds`) into one MP4.
async function saveClip(destFile, seconds) {
  if (!proc || !segDir || !current) return { ok: false, reason: 'not-recording' };
  const want = Math.max(5, Math.min(current.seconds, parseInt(seconds, 10) || current.seconds));
  const count = Math.ceil(want / SEGMENT_SECONDS) + 1;
  const segs = listSegments(segDir).slice(-count);
  if (!segs.length) return { ok: false, reason: 'too-early' };

  // Copy first: the ring keeps overwriting the oldest files while we work.
  const work = path.join(os.tmpdir(), 'dbd-kovax-clip-' + Date.now());
  fs.mkdirSync(work, { recursive: true });
  const parts = [];
  segs.forEach((s, i) => {
    const dst = path.join(work, 'p' + String(i).padStart(3, '0') + '.ts');
    try { fs.copyFileSync(s.full, dst); parts.push(dst); } catch (e) { /* skip */ }
  });
  if (!parts.length) { cleanDir(work); return { ok: false, reason: 'copy-failed' }; }

  const joined = path.join(work, 'all.ts');
  try {
    const fd = fs.openSync(joined, 'w');
    parts.forEach((p) => fs.writeSync(fd, fs.readFileSync(p)));
    fs.closeSync(fd);
  } catch (e) { cleanDir(work); return { ok: false, reason: 'join-failed' }; }

  fs.mkdirSync(path.dirname(destFile), { recursive: true });
  const args = ['-hide_banner', '-loglevel', 'error', '-y', '-fflags', '+genpts+discardcorrupt',
                '-i', joined, '-map', '0:v:0?', '-map', '0:a:0?', '-c', 'copy'];
  if (current.audio) args.push('-bsf:a', 'aac_adtstoasc');
  args.push('-movflags', '+faststart', destFile);
  const r = await runFfmpeg(args, 60000);
  cleanDir(work);
  if (r.code !== 0 || !fs.existsSync(destFile)) return { ok: false, reason: 'mux-failed', detail: r.stderr.slice(-400) };
  return { ok: true, file: destFile };
}

function shutdown() {
  stop();
}

module.exports = {
  start, stop, saveClip, writeAudio, state, detect, shutdown, setStateListener,
  _setFfmpegPathForTests: (p) => { ffmpegOverride = p; },
  SEGMENT_SECONDS
};
