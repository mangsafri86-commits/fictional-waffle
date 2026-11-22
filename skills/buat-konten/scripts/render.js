#!/usr/bin/env node
/* Render proyek animasi menjadi video MP4 vertikal.
 *
 * Pemakaian:
 *   node render.js <folder-proyek> [opsi]
 *
 * Opsi:
 *   --preview          540x960, 15 fps (cepat, untuk cek alur)
 *   --cek              buat lembar kontak (cek.jpg) 1 gambar per adegan, tanpa video
 *   --gambar <detik>   simpan satu frame PNG pada detik tertentu
 *   --rekaman          tulis naskah-rekaman.md (panduan rekam suara) lalu selesai
 *   --fps <n>          frame per detik (default 30)
 *   --dari <id> --sampai <id>   render sebagian adegan saja
 *   --out <file>       nama file keluaran (default: <proyek>/hasil/<slug>.mp4)
 *
 * Suara: letakkan rekaman di <proyek>/suara/<id-adegan>.(wav|mp3|m4a|ogg|aac|flac|opus)
 * atau isi field "audio" di adegan. Adegan tanpa rekaman memakai durasi perkiraan (hening).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawn, spawnSync } = require('child_process');

let chromium;
try { ({ chromium } = require('playwright')); } catch (e) {
  try { ({ chromium } = require(path.join(process.cwd(), 'node_modules', 'playwright'))); } catch (e2) {
    console.error('Playwright belum terpasang. Jalankan:\n  npm install -g playwright && npx playwright install chromium');
    process.exit(1);
  }
}

const ENGINE = path.resolve(__dirname, '..', 'engine', 'engine.html');
const EKST = ['wav', 'mp3', 'm4a', 'ogg', 'aac', 'flac', 'opus', 'webm'];
const KATA_PER_DETIK = 2.6;

/* ---------- argumen ---------- */
const argv = process.argv.slice(2);
if (!argv.length || argv[0].startsWith('--')) { console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]); process.exit(1); }
const PROYEK = path.resolve(argv[0]);
const opt = (n, d) => { const i = argv.indexOf('--' + n); return i < 0 ? d : (argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[i + 1] : true); };
const PREVIEW = !!opt('preview', false);
const CEK = !!opt('cek', false);
const REKAMAN = !!opt('rekaman', false);
const GAMBAR = opt('gambar', null);

const specPath = fs.existsSync(path.join(PROYEK, 'adegan.json')) ? path.join(PROYEK, 'adegan.json') : PROYEK;
if (!fs.existsSync(specPath) || fs.statSync(specPath).isDirectory()) { console.error('Tidak menemukan adegan.json di ' + PROYEK); process.exit(1); }
const DIR = path.dirname(specPath);
let SPEC;
try { SPEC = JSON.parse(fs.readFileSync(specPath, 'utf8')); } catch (e) { console.error('adegan.json tidak valid: ' + e.message); process.exit(1); }
if (!Array.isArray(SPEC.adegan) || !SPEC.adegan.length) { console.error('adegan.json harus punya array "adegan".'); process.exit(1); }
const [W, H] = SPEC.ukuran || [1080, 1920];
const FPS = Number(opt('fps', PREVIEW ? 15 : (SPEC.fps || 30)));
const SKALA = PREVIEW ? 0.5 : 1;
const JEDA = SPEC.jeda ?? 0.35;

function ffprobeDur(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' });
  const d = parseFloat(r.stdout);
  return isFinite(d) ? d : null;
}
function cariAudio(sc) {
  if (sc.audio) { const p = path.resolve(DIR, sc.audio); return fs.existsSync(p) ? p : null; }
  for (const e of EKST) { const p = path.join(DIR, 'suara', `${sc.id}.${e}`); if (fs.existsSync(p)) return p; }
  return null;
}
const jumlahKata = (s) => String(s || '').replace(/\*/g, '').trim().split(/\s+/).filter(Boolean).length;

// amplitudo per frame -> gerak mulut
function amplop(file, fps) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', file, '-ac', '1', '-ar', '8000', '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  if (r.status !== 0) return null;
  const buf = r.stdout, n = buf.length / 2, per = Math.max(1, Math.floor(8000 / fps));
  const out = [];
  for (let i = 0; i < n; i += per) {
    let s = 0, c = 0;
    for (let j = i; j < Math.min(n, i + per); j++) { const v = buf.readInt16LE(j * 2) / 32768; s += v * v; c++; }
    out.push(Math.sqrt(s / Math.max(1, c)));
  }
  const sorted = [...out].sort((a, b) => a - b);
  const p95 = sorted[Math.floor(sorted.length * 0.95)] || 1;
  return out.map((v) => Math.min(1, Math.max(0, (v / p95 - 0.12) * 1.25))).map((v) => Math.round(v * 100) / 100);
}

/* ---------- linimasa ---------- */
let idxs = SPEC.adegan.map((_, i) => i);
const dari = opt('dari', null), sampai = opt('sampai', null);
if (dari || sampai) {
  const a = dari ? SPEC.adegan.findIndex((s) => s.id === dari) : 0;
  const b = sampai ? SPEC.adegan.findIndex((s) => s.id === sampai) : SPEC.adegan.length - 1;
  if (a < 0 || b < 0) { console.error('id adegan --dari/--sampai tidak ditemukan'); process.exit(1); }
  idxs = idxs.slice(a, b + 1);
}
const ids = new Set();
SPEC.adegan.forEach((s, i) => { if (!s.id) s.id = 's' + String(i + 1).padStart(2, '0'); if (ids.has(s.id)) console.warn('⚠ id ganda: ' + s.id); ids.add(s.id); });

let t = 0, adaSuara = 0;
const TL = idxs.map((i) => {
  const sc = SPEC.adegan[i];
  const audio = cariAudio(sc);
  const ad = audio ? ffprobeDur(audio) : null;
  if (audio) adaSuara++;
  const est = Math.max(1.4, jumlahKata(sc.narasi) / KATA_PER_DETIK);
  const ucap = ad ?? est;
  const dur = sc.durasi ?? (ucap + (sc.jeda ?? JEDA));
  const it = { i, id: sc.id, mulai: t, dur, ucap: Math.min(ucap, dur), audio, env: null };
  t += dur;
  return it;
});
const TOTAL = t;

/* ---------- naskah rekaman ---------- */
if (REKAMAN) {
  let md = `# Naskah Rekaman — ${SPEC.judul || path.basename(DIR)}\n\n`;
  md += `Total perkiraan: **${TOTAL.toFixed(0)} detik** (${SPEC.adegan.length} adegan)\n\n`;
  md += `## Cara merekam\n\n`;
  md += `**Pilihan A — satu file per adegan (paling rapi):** simpan sebagai \`suara/<ID>.wav\` (atau .mp3/.m4a), misalnya \`suara/s01.wav\`.\n\n`;
  md += `**Pilihan B — satu rekaman panjang:** baca semua baris berurutan, beri **jeda ±1 detik** di antara adegan, lalu minta Claude memotongnya (skrip \`potong_suara.py\`).\n\n`;
  md += `Tips: ruangan sunyi, ponsel 15–20 cm dari mulut, nada bercerita yang hidup, tekankan kata yang ditebalkan.\n\n---\n\n`;
  md += `| ID | Narasi | ± detik |\n|---|---|---|\n`;
  TL.forEach((it) => { const sc = SPEC.adegan[it.i]; md += `| ${sc.id} | ${String(sc.narasi || '—').replace(/\*(.+?)\*/g, '**$1**').replace(/\|/g, '/')} | ${it.ucap.toFixed(1)} |\n`; });
  md += `\n---\n\n## Teks polos (untuk dibaca sekaligus)\n\n`;
  TL.forEach((it) => { const n = SPEC.adegan[it.i].narasi; if (n) md += String(n).replace(/\*/g, '') + '\n\n'; });
  const out = path.join(DIR, 'naskah-rekaman.md');
  fs.writeFileSync(out, md);
  console.log('✔ ' + out);
  process.exit(0);
}

function jalankan(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) { console.error(`${cmd} gagal:\n${r.stderr}`); process.exit(1); }
}

/* ---------- audio ---------- */
function buatAudio(tmp) {
  const parts = [];
  TL.forEach((it, k) => {
    const out = path.join(tmp, `a${String(k).padStart(3, '0')}.wav`);
    if (it.audio) jalankan('ffmpeg', ['-v', 'error', '-y', '-i', it.audio, '-af', 'apad', '-t', it.dur.toFixed(3), '-ar', '48000', '-ac', '2', out]);
    else jalankan('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', it.dur.toFixed(3), out]);
    parts.push(`file '${out.replace(/'/g, "'\\''")}'`);
  });
  const list = path.join(tmp, 'daftar.txt');
  fs.writeFileSync(list, parts.join('\n'));
  const narasi = path.join(tmp, 'narasi.wav');
  jalankan('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', narasi]);

  // musik latar + efek suara (opsional)
  const masukan = ['-i', narasi], filter = [], label = ['[0:a]'];
  let n = 1;
  const m = SPEC.musik;
  if (m && m.file && !fs.existsSync(path.resolve(DIR, m.file))) console.warn(`⚠ musik tidak ditemukan (${m.file}) — dilewati`);
  if (m && m.file && fs.existsSync(path.resolve(DIR, m.file))) {
    masukan.push('-stream_loop', '-1', '-i', path.resolve(DIR, m.file));
    const vol = m.volume ?? 0.12;
    if (adaSuara && m.duck !== false) {
      filter.push(`[${n}:a]volume=${vol * 2}[m0]`, `[0:a]asplit=2[n0][sc]`, `[m0][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[m1]`);
      label[0] = '[n0]'; label.push('[m1]');
    } else { filter.push(`[${n}:a]volume=${vol}[m1]`); label.push('[m1]'); }
    n++;
  }
  TL.forEach((it) => {
    (SPEC.adegan[it.i].sfx || []).forEach((sx) => {
      const p = path.resolve(DIR, sx.file);
      if (!fs.existsSync(p)) { console.warn('⚠ sfx tidak ada: ' + sx.file); return; }
      masukan.push('-i', p);
      const ms = Math.round((it.mulai + (sx.t || 0)) * 1000);
      filter.push(`[${n}:a]adelay=${ms}|${ms},volume=${sx.volume ?? 0.6}[s${n}]`);
      label.push(`[s${n}]`); n++;
    });
  });
  if (label.length === 1) return narasi;
  const final = path.join(tmp, 'campur.wav');
  filter.push(`${label.join('')}amix=inputs=${label.length}:duration=first:normalize=0[out]`);
  jalankan('ffmpeg', ['-v', 'error', '-y', ...masukan, '-filter_complex', filter.join(';'), '-map', '[out]', '-t', TOTAL.toFixed(3), final]);
  return final;
}

/* ---------- utama ---------- */
(async () => {
  // aset gambar milik pengguna -> URL file://
  SPEC.adegan.forEach((sc) => (sc.elemen || []).forEach((e) => { if (e.tipe === 'gambar' && e.src && !/^(https?:|data:)/.test(e.src)) e._src = 'file://' + path.resolve(DIR, e.src); }));
  TL.forEach((it) => { if (it.audio && SPEC.adegan[it.i].elemen?.some((e) => e.bicara)) it.env = amplop(it.audio, FPS); });

  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: Math.round(W * SKALA / 2) * 2, height: Math.round(H * SKALA / 2) * 2 } });
  page.on('pageerror', (e) => console.error('Kesalahan engine: ' + e.message));
  await page.goto('file://' + ENGINE);
  await page.evaluate(([s, tl, o]) => window.SETUP(s, tl, o), [SPEC, TL, { fps: FPS }]);
  const slug = (SPEC.slug || path.basename(DIR)).replace(/[^\w-]+/g, '-');
  const hasil = path.join(DIR, 'hasil');
  fs.mkdirSync(hasil, { recursive: true });

  if (GAMBAR !== null) {
    await page.evaluate((x) => window.FRAME(x), Number(GAMBAR));
    const out = path.join(hasil, `frame-${Number(GAMBAR).toFixed(2)}.png`);
    await page.screenshot({ path: out });
    console.log('✔ ' + out); await browser.close(); return;
  }

  if (CEK) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cek-'));
    for (let k = 0; k < TL.length; k++) {
      const it = TL[k];
      await page.evaluate((x) => window.FRAME(x), it.mulai + it.dur * 0.6);
      await page.screenshot({ path: path.join(tmp, `c${String(k).padStart(3, '0')}.jpg`), type: 'jpeg', quality: 80 });
    }
    const kol = Math.min(6, TL.length), bar = Math.ceil(TL.length / kol);
    const out = path.join(hasil, 'cek.jpg');
    jalankan('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'c%03d.jpg'), '-vf', `scale=270:-1,drawtext=text='%{eif\\:n+1\\:d}':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6,tile=${kol}x${bar}`, '-frames:v', '1', out]);
    console.log('✔ ' + out);
    TL.forEach((it, k) => console.log(`  ${String(k + 1).padStart(2)}. ${it.id}  ${it.mulai.toFixed(1)}–${(it.mulai + it.dur).toFixed(1)} dtk${it.audio ? '  🎙' : ''}`));
    await browser.close(); return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'render-'));
  const audio = buatAudio(tmp);
  const out = path.resolve(opt('out', path.join(hasil, `${slug}${PREVIEW ? '-preview' : ''}.mp4`)));
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-c:v', 'libx264', '-preset', PREVIEW ? 'ultrafast' : 'medium', '-crf', PREVIEW ? '28' : '19', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const tulis = (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res)));

  const n = Math.ceil(TOTAL * FPS), mulai = Date.now();
  console.log(`Merender ${n} frame (${TOTAL.toFixed(1)} dtk, ${FPS} fps, ${adaSuara}/${TL.length} adegan bersuara)…`);
  for (let k = 0; k < n; k++) {
    await page.evaluate((x) => window.FRAME(x), k / FPS);
    await tulis(await page.screenshot({ type: 'jpeg', quality: PREVIEW ? 80 : 93 }));
    if (k % (FPS * 5) === 0) process.stdout.write(`\r  ${Math.round((k / n) * 100)}%  (${((Date.now() - mulai) / 1000).toFixed(0)} dtk)`);
  }
  ff.stdin.end();
  await new Promise((res) => ff.on('close', res));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\r✔ ${out}  (${((Date.now() - mulai) / 1000).toFixed(0)} dtk)`);
})().catch((e) => { console.error(e); process.exit(1); });
