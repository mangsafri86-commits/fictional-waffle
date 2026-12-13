#!/usr/bin/env node
/* Render proyek "hikmah minimalis" (teks Arab kinetik + simbol) menjadi video MP4 vertikal.
 *
 * Pemakaian:
 *   node render.js <folder-proyek> [opsi]
 *
 * Opsi:
 *   --preview          540x960, 15 fps (cepat, untuk cek alur)
 *   --cek              lembar kontak (hasil/cek.jpg): 1 gambar per adegan, tanpa video
 *   --gambar <detik>   simpan satu frame JPG pada detik tertentu
 *   --rekaman          tulis naskah-rekaman.md (panduan rekam / ElevenLabs) lalu selesai
 *   --fps <n>          frame per detik (default 30)
 *   --dari <id> --sampai <id>   render sebagian adegan saja
 *   --out <file>       nama file keluaran
 *
 * Suara : <proyek>/suara/<id>.(wav|mp3|m4a|ogg|aac|flac|opus|webm), atau field "audio".
 * Waktu kata (opsional, paling presisi): <proyek>/suara/<id>.json —
 *   format ElevenLabs "with-timestamps" ({alignment:{characters,character_start_times_seconds,...}})
 *   atau [{"kata":"...","mulai":0.1,"selesai":0.5}, ...].
 * Tanpa file waktu, kata dibagi rata menurut panjang huruf sepanjang rekaman (atau perkiraan).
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
const HURUF_PER_DETIK = 10.5;   // tempo baca Fusha yang tenang (tanpa harakat)
const HARAKAT = /[ً-ٰٟۖ-ۭـ]/g;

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
const JEDA = SPEC.jeda ?? 0.5;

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
const kataNarasi = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
const bobot = (w) => w.replace(HARAKAT, '').replace(/[^\p{L}\p{N}]/gu, '').length + 1.5 + (/[،,.؟?!:؛]$/.test(w) ? 3 : 0);
function perkiraanUcap(narasi) {
  const k = kataNarasi(narasi);
  if (!k.length) return 0;
  return Math.max(1.4, k.reduce((s, w) => s + bobot(w), 0) / HURUF_PER_DETIK);
}
/* waktu mulai tiap kata narasi, dalam detik relatif adegan */
function waktuKata(sc, ucap) {
  const k = kataNarasi(sc.narasi);
  if (!k.length) return [];
  const jf = path.join(DIR, 'suara', `${sc.id}.json`);
  if (fs.existsSync(jf)) {
    try {
      const j = JSON.parse(fs.readFileSync(jf, 'utf8'));
      if (Array.isArray(j)) return j.map((x) => ({ m: x.mulai, s: x.selesai }));
      const al = j.alignment || j.normalized_alignment || j;
      if (al.characters) {
        const out = []; let cur = null;
        al.characters.forEach((c, i) => {
          if (/\s/.test(c)) { if (cur) { out.push(cur); cur = null; } return; }
          if (!cur) cur = { m: al.character_start_times_seconds[i], s: al.character_end_times_seconds[i] };
          else cur.s = al.character_end_times_seconds[i];
        });
        if (cur) out.push(cur);
        if (out.length !== k.length) console.warn(`⚠ ${sc.id}: ${out.length} kata di file waktu vs ${k.length} kata narasi`);
        return out;
      }
    } catch (e) { console.warn(`⚠ ${jf} tidak bisa dibaca: ${e.message}`); }
  }
  const b = k.map(bobot), tot = b.reduce((s, x) => s + x, 0);
  const awal = 0.08, rentang = Math.max(0.3, ucap - 0.15);
  let acc = 0;
  return b.map((x) => { const m = awal + (acc / tot) * rentang; acc += x; return { m, s: awal + (acc / tot) * rentang }; });
}

/* ---------- linimasa ---------- */
let idxs = SPEC.adegan.map((_, i) => i);
const dari = opt('dari', null), sampai = opt('sampai', null);
const ids = new Set();
SPEC.adegan.forEach((s, i) => { if (!s.id) s.id = 's' + String(i + 1).padStart(2, '0'); if (ids.has(s.id)) console.warn('⚠ id ganda: ' + s.id); ids.add(s.id); });
if (dari || sampai) {
  const a = dari ? SPEC.adegan.findIndex((s) => s.id === dari) : 0;
  const b = sampai ? SPEC.adegan.findIndex((s) => s.id === sampai) : SPEC.adegan.length - 1;
  if (a < 0 || b < 0) { console.error('id adegan --dari/--sampai tidak ditemukan'); process.exit(1); }
  idxs = idxs.slice(a, b + 1);
}

let t = 0, adaSuara = 0;
const TL = idxs.map((i) => {
  const sc = SPEC.adegan[i];
  const audio = cariAudio(sc);
  const ad = audio ? ffprobeDur(audio) : null;
  if (audio) adaSuara++;
  const ucap = ad ?? perkiraanUcap(sc.narasi);
  let dur = sc.durasi ?? (ucap + (sc.jeda ?? JEDA));
  if (sc.durasi_min) dur = Math.max(dur, sc.durasi_min);
  const it = { i, id: sc.id, mulai: t, dur, ucap: Math.min(ucap, dur), audio, kata: waktuKata(sc, ucap) };
  t += dur;
  return it;
});
const TOTAL = t;

/* ---------- naskah rekaman ---------- */
if (REKAMAN) {
  let md = `# Naskah Rekaman — ${SPEC.judul || path.basename(DIR)}\n\n`;
  md += `Total perkiraan: **${TOTAL.toFixed(0)} detik** (${TL.length} adegan, ${TL.filter((x) => kataNarasi(SPEC.adegan[x.i].narasi).length).length} bersuara)\n\n`;
  md += `## Cara A: rekam sendiri\n\n`;
  md += `Simpan **satu file per adegan** sebagai \`suara/<ID>.m4a\` (atau .wav/.mp3), misalnya \`suara/s03.m4a\`. Baca dengan tempo tenang dan berwibawa, berhenti sejenak di tanda koma.\n\n`;
  md += `## Cara B: ElevenLabs (lewat situsnya)\n\n`;
  md += `1. Buka Text to Speech, pilih model **Eleven Multilingual v2**, suara pria Arab yang tenang.\n`;
  md += `2. Pengaturan saran: Stability ±55%, Similarity ±75%, Style 0–15%, Speed 0.9.\n`;
  md += `3. Tempel teks **berharakat** di bawah ini **satu adegan per generate**, unduh MP3, dan beri nama sesuai ID (\`s03.mp3\`).\n`;
  md += `4. Letakkan semua file di folder \`suara/\` proyek, lalu minta Claude merender.\n\n---\n\n`;
  md += `| ID | Teks dibaca (berharakat) | ± detik |\n|---|---|---|\n`;
  TL.forEach((it) => { const sc = SPEC.adegan[it.i]; if (!kataNarasi(sc.narasi).length) return; md += `| ${sc.id} | ${sc.narasi.replace(/\|/g, '/')} | ${it.ucap.toFixed(1)} |\n`; });
  md += `\n---\n\n## Teks polos (untuk dibaca sekaligus)\n\n`;
  TL.forEach((it) => { const n = SPEC.adegan[it.i].narasi; if (n) md += `**${it.id}** — ${n}\n\n`; });
  const out = path.join(DIR, 'naskah-rekaman.md');
  fs.writeFileSync(out, md);
  console.log('✔ ' + out);
  process.exit(0);
}

function jalankan(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 1 << 26 });
  if (r.status !== 0) { console.error(`${cmd} gagal:\n${r.stderr}`); process.exit(1); }
}

/* "k3" = saat kata ke-3, "u" = akhir ucapan, boleh "+0.2"/"-0.5" (sama seperti di engine) */
function waktuRelatif(v, it) {
  if (typeof v !== 'string') return Number(v) || 0;
  const m = v.match(/^(k(\d+)|u|akhir)([+-]\d*\.?\d+)?$/);
  if (!m) return 0;
  const dasar = m[2] != null ? (it.kata.length ? it.kata[Math.min(it.kata.length - 1, +m[2])].m : 0) : (m[1] === 'u' ? it.ucap : it.dur);
  return dasar + (m[3] ? parseFloat(m[3]) : 0);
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

  const masukan = ['-i', narasi], filter = [], label = ['[0:a]'];
  let n = 1;
  const m = SPEC.musik;
  if (m && m.file && !fs.existsSync(path.resolve(DIR, m.file))) console.warn(`⚠ musik tidak ditemukan (${m.file}) — dilewati`);
  if (m && m.file && fs.existsSync(path.resolve(DIR, m.file))) {
    masukan.push('-stream_loop', '-1', '-i', path.resolve(DIR, m.file));
    const vol = m.volume ?? 0.12;
    const fd = m.fade_akhir ?? 2.5;
    const pud = `afade=t=in:d=${m.fade_awal ?? 0.8},afade=t=out:st=${Math.max(0, TOTAL - fd).toFixed(2)}:d=${fd}`;
    if (adaSuara && m.duck !== false) {
      filter.push(`[${n}:a]volume=${vol * 2},${pud}[m0]`, `[0:a]asplit=2[n0][sc]`, `[m0][sc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[m1]`);
      label[0] = '[n0]'; label.push('[m1]');
    } else { filter.push(`[${n}:a]volume=${vol},${pud}[m1]`); label.push('[m1]'); }
    n++;
  }
  TL.forEach((it) => {
    (SPEC.adegan[it.i].sfx || []).forEach((sx) => {
      const p = path.resolve(DIR, sx.file);
      if (!fs.existsSync(p)) { console.warn('⚠ sfx tidak ada: ' + sx.file); return; }
      masukan.push('-i', p);
      const ms = Math.round((it.mulai + waktuRelatif(sx.t || 0, it)) * 1000);
      filter.push(`[${n}:a]adelay=${ms}|${ms},volume=${sx.volume ?? 0.6}[s${n}]`);
      label.push(`[s${n}]`); n++;
    });
  });
  const final = path.join(tmp, 'campur.wav');
  // loudness standar media sosial (±-14 LUFS)
  filter.push(`${label.join('')}amix=inputs=${label.length}:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]`);
  jalankan('ffmpeg', ['-v', 'error', '-y', ...masukan, '-filter_complex', filter.join(';'), '-map', '[out]', '-t', TOTAL.toFixed(3), final]);
  return final;
}

/* ---------- utama ---------- */
(async () => {
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: Math.round(W * SKALA), height: Math.round(H * SKALA) } });
  page.on('pageerror', (e) => console.error('Kesalahan engine: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') console.error('engine: ' + m.text()); });
  await page.goto('file://' + ENGINE);
  await page.evaluate(([s, tl, o]) => window.SETUP(s, tl, o), [SPEC, TL, { skala: SKALA }]);
  const ambil = async (x, q = 0.92) => { await page.evaluate((v) => window.FRAME(v), x); return Buffer.from(await page.evaluate((qq) => window.JPEG(qq), q), 'base64'); };
  const slug = (SPEC.slug || path.basename(DIR)).replace(/[^\w-]+/g, '-');
  const hasil = path.join(DIR, 'hasil');
  fs.mkdirSync(hasil, { recursive: true });

  if (GAMBAR !== null) {
    const out = path.join(hasil, `frame-${Number(GAMBAR).toFixed(2)}.jpg`);
    fs.writeFileSync(out, await ambil(Number(GAMBAR), 0.95));
    console.log('✔ ' + out); await browser.close(); return;
  }

  if (CEK) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cek-'));
    for (let k = 0; k < TL.length; k++) {
      const it = TL[k];
      fs.writeFileSync(path.join(tmp, `c${String(k).padStart(3, '0')}.jpg`), await ambil(it.mulai + it.dur * 0.85, 0.8));
    }
    const kol = Math.min(7, TL.length), bar = Math.ceil(TL.length / kol);
    const out = path.join(hasil, 'cek.jpg');
    jalankan('ffmpeg', ['-v', 'error', '-y', '-framerate', '1', '-i', path.join(tmp, 'c%03d.jpg'), '-vf', `scale=300:-1,drawtext=text='%{eif\\:n+1\\:d}':x=10:y=10:fontsize=28:fontcolor=white:box=1:boxcolor=black@0.6,tile=${kol}x${bar}`, '-frames:v', '1', out]);
    fs.rmSync(tmp, { recursive: true, force: true });
    console.log('✔ ' + out);
    TL.forEach((it, k) => console.log(`  ${String(k + 1).padStart(2)}. ${it.id}  ${it.mulai.toFixed(1)}–${(it.mulai + it.dur).toFixed(1)} dtk${it.audio ? '  🎙' : ''}`));
    console.log(`  total ${TOTAL.toFixed(1)} dtk`);
    await browser.close(); return;
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'render-'));
  const audio = buatAudio(tmp);
  const out = path.resolve(opt('out', path.join(hasil, `${slug}${PREVIEW ? '-preview' : ''}.mp4`)));
  const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-i', audio,
    '-c:v', 'libx264', '-preset', PREVIEW ? 'veryfast' : 'medium', '-crf', PREVIEW ? '26' : '18', '-pix_fmt', 'yuv420p', '-r', String(FPS),
    '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const tulis = (buf) => new Promise((res) => (ff.stdin.write(buf) ? res() : ff.stdin.once('drain', res)));

  const n = Math.ceil(TOTAL * FPS), mulai = Date.now();
  console.log(`Merender ${n} frame (${TOTAL.toFixed(1)} dtk, ${FPS} fps, ${adaSuara}/${TL.length} adegan bersuara)…`);
  for (let k = 0; k < n; k++) {
    await tulis(await ambil(k / FPS, PREVIEW ? 0.85 : 0.94));
    if (k % (FPS * 5) === 0) process.stdout.write(`\r  ${Math.round((k / n) * 100)}%  (${((Date.now() - mulai) / 1000).toFixed(0)} dtk)`);
  }
  ff.stdin.end();
  await new Promise((res) => ff.on('close', res));
  await browser.close();
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\r✔ ${out}  (${((Date.now() - mulai) / 1000).toFixed(0)} dtk)`);
})().catch((e) => { console.error(e); process.exit(1); });
