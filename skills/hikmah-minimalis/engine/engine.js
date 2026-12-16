/* Mesin Hikmah Minimalis — animasi vertikal bergaya simbolik (stickman, lentera, ikon),
 * teks kinetik Arab kanan-ke-kiri yang muncul kata demi kata mengikuti narasi.
 * Digambar di <canvas> 2D. Dipanggil oleh scripts/render.js lewat window.SETUP / FRAME / JPEG.
 */
'use strict';

const KANVAS = document.getElementById('kanvas');
const X = KANVAS.getContext('2d');
let SPEC, TL, W = 1080, H = 1920, SK = 1, TEMA;

const TEMA_BAWAAN = {
  malam: '#121a26',   // latar "kegelapan"
  malam2: '#1a2433',  // latar malam yang sedikit lebih terang
  fajar: '#f2ead9',   // latar terang (krem)
  tinta: '#1d1a16',   // garis/teks di latar terang
  terang: '#f4ecdc',  // garis/teks di latar gelap
  aksen: '#f0a93b',   // cahaya lentera / kata kunci
  redup: '#6d7d93',   // kata "kegelapan" / elemen samar
  merah: '#c4573a',
  emas: '#b89a56',
};

/* ---------------- util ---------------- */
const lerp = (a, b, p) => a + (b - a) * p;
const klem = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const EASE = {
  linear: (p) => p,
  keluar: (p) => 1 - Math.pow(1 - p, 3),
  masuk: (p) => p * p * p,
  halus: (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2),
  pantul: (p) => { const n = 7.5625, d = 2.75; if (p < 1 / d) return n * p * p; if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75; if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375; return n * (p -= 2.625 / d) * p + 0.984375; },
  pegas: (p) => (p === 0 || p === 1 ? p : Math.pow(2, -10 * p) * Math.sin((p * 10 - 0.75) * (2 * Math.PI / 3)) + 1),
};
function warna(w, cadangan) {
  if (w == null) return cadangan;
  return TEMA[w] || w;
}
function hexRgb(h) {
  h = String(h).replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
function campur(a, b, p) {
  const A = hexRgb(a), B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], p)).toString(16).padStart(2, '0')).join('');
}
function terangKah(h) { const [r, g, b] = hexRgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) > 140; }
function acak(seed) { let s = seed * 9301 + 49297; return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
const ANGKA_AR = '٠١٢٣٤٥٦٧٨٩';
const ar = (n) => String(n).replace(/\d/g, (d) => ANGKA_AR[d]);

/* nilai properti, dengan animasi opsional: anim: { x: [dari, ke, mulai, durasi, ease] } */
function nilai(e, k, lt, bawaan) {
  const a = e.anim && e.anim[k];
  if (a) {
    const [d, ke, m = 0, dur = 1, ez = 'halus'] = a;
    const p = klem((lt - m) / Math.max(0.001, dur));
    return lerp(d, ke, (EASE[ez] || EASE.halus)(p));
  }
  return e[k] ?? bawaan;
}
/* nyala lentera (0..1) dengan waktu menyala opsional */
function nyalaNilai(o, lt) {
  if (!o) return 0;
  const target = o.nyala ?? 1;
  if (o.nyala_mulai == null) return target;
  const p = klem((lt - o.nyala_mulai) / (o.nyala_durasi ?? 0.7));
  return lerp(o.nyala_awal ?? 0, target, EASE.keluar(p));
}

/* ---------------- latar ---------------- */
function gambarLatar(sc, lt, dur) {
  let c = warna(sc.latar, TEMA.malam);
  if (sc.latar_ke) {
    const [m, d] = sc.latar_waktu || [0, 0.8];
    c = campur(c, warna(sc.latar_ke), EASE.halus(klem((lt - m) / d)));
  }
  X.fillStyle = c; X.fillRect(0, 0, W, H);
  // vinyet halus
  const g = X.createRadialGradient(W / 2, H * 0.45, H * 0.2, W / 2, H * 0.5, H * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, terangKah(c) ? 'rgba(60,40,10,0.10)' : 'rgba(0,0,0,0.35)');
  X.fillStyle = g; X.fillRect(0, 0, W, H);
  return c;
}
function gambarDebu(sc, t, bg) {
  if (!sc.debu) return;
  const r = acak(7), n = sc.debu === true ? 40 : sc.debu;
  const w = terangKah(bg) ? TEMA.tinta : TEMA.terang;
  for (let i = 0; i < n; i++) {
    const x0 = r() * W, y0 = r() * H, sp = 8 + r() * 22, ph = r() * 6;
    const y = ((y0 - t * sp) % H + H) % H;
    const x = x0 + Math.sin(t * 0.6 + ph) * 14;
    X.fillStyle = rgba(w, 0.05 + 0.08 * (0.5 + 0.5 * Math.sin(t * 1.3 + ph)));
    X.beginPath(); X.arc(x, y, 1.5 + r() * 2.5, 0, Math.PI * 2); X.fill();
  }
}

/* ---------------- cahaya ---------------- */
function cahaya(x, y, r, w, kuat) {
  if (kuat <= 0.001) return;
  const g = X.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, rgba(w, 0.55 * kuat));
  g.addColorStop(0.35, rgba(w, 0.22 * kuat));
  g.addColorStop(1, rgba(w, 0));
  X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, Math.PI * 2); X.fill();
}

/* ---------------- lentera ----------------
 * (x, y) = titik gantungan (atas). Tinggi total ±150*sk. */
function lentera(x, y, sk, nyala, t, garis, sudut = 0) {
  X.save(); X.translate(x, y); X.rotate(sudut); X.scale(sk, sk);
  const f = nyala * (1 + 0.05 * Math.sin(t * 13) + 0.035 * Math.sin(t * 7.3 + 1));
  if (nyala > 0) {
    X.save();
    if (terangKah(garis)) { X.globalCompositeOperation = 'lighter'; cahaya(0, 82, 330, TEMA.aksen, f * 0.9); }
    else cahaya(0, 82, 190, TEMA.aksen, f * 0.45);
    X.restore();
  }
  X.lineWidth = 7; X.lineJoin = 'round'; X.lineCap = 'round'; X.strokeStyle = garis;
  // cincin gantungan
  X.beginPath(); X.arc(0, 10, 10, 0, Math.PI * 2); X.stroke();
  // tutup
  X.fillStyle = garis;
  X.beginPath(); X.moveTo(-16, 20); X.lineTo(16, 20); X.lineTo(34, 44); X.lineTo(-34, 44); X.closePath(); X.fill();
  // kaca
  const kaca = nyala > 0 ? campur('#2a2218', '#ffd27a', klem(f)) : rgba('#000000', 0.25);
  X.fillStyle = kaca;
  X.beginPath(); X.roundRect(-28, 46, 56, 84, 10); X.fill(); X.stroke();
  // api
  if (nyala > 0) {
    X.save(); X.globalAlpha = klem(f);
    const fl = 1 + 0.08 * Math.sin(t * 17);
    X.fillStyle = '#fff6dc';
    X.beginPath(); X.moveTo(0, 74 - 26 * fl); X.quadraticCurveTo(14, 98, 0, 108); X.quadraticCurveTo(-14, 98, 0, 74 - 26 * fl); X.fill();
    X.restore();
  }
  // jeruji
  X.lineWidth = 4;
  X.beginPath(); X.moveTo(-10, 48); X.lineTo(-10, 128); X.moveTo(10, 48); X.lineTo(10, 128); X.stroke();
  // alas
  X.fillStyle = garis;
  X.beginPath(); X.roundRect(-36, 130, 72, 16, 6); X.fill();
  X.restore();
}

/* ---------------- tokoh (stickman) ----------------
 * Sudut dalam derajat. Lengan & kaki: 0 = lurus ke bawah, positif = ke depan (arah hadap).
 * badan: condong dari tegak (positif = ke depan). kepala: tunduk (positif) / tengadah (negatif). */
const POSE = {
  berdiri: { badan: 0, kepala: 0, tD: [10, 6], tB: [-8, -4], kD: [5, 1], kB: [-5, -1] },
  tunduk: { badan: 9, kepala: 30, tD: [5, 2], tB: [-3, -1], kD: [3, 0], kB: [-3, 0] },
  bawa: { badan: 0, kepala: 6, tD: [24, 82], tB: [-8, -4], kD: [5, 1], kB: [-5, -1] },
  angkat: { badan: -2, kepala: -14, tD: [100, 128], tB: [-10, -6], kD: [5, 1], kB: [-5, -1] },
  raih: { badan: 10, kepala: -28, tD: [145, 160], tB: [128, 140], kD: [6, 1], kB: [-14, -8] },
  pikul: { badan: 40, kepala: 22, tD: [22, 8], tB: [12, 2], kD: [26, -6], kB: [-6, -26] },
  berdoa: { badan: 0, kepala: -14, tD: [42, 150], tB: [36, 144], kD: [5, 1], kB: [-5, -1] },
  duduk: { badan: 16, kepala: 14, tD: [24, 40], tB: [18, 34], kD: [120, 60], kB: [112, 68], duduk: 1 },
  takut: { badan: -12, kepala: 14, tD: [-18, -6], tB: [-30, -18], kD: [12, 2], kB: [-16, -6] },
  jalan: { badan: 4, kepala: 2, tD: [10, 6], tB: [-8, -4], kD: [5, 1], kB: [-5, -1] },
  bisik: { badan: 16, kepala: 12, tD: [38, 168], tB: [-6, -2], kD: [5, 1], kB: [-5, -1] },
  dengar: { badan: -4, kepala: -8, tD: [6, 2], tB: [-6, -2], kD: [5, 1], kB: [-5, -1] },
  marah: { badan: 6, kepala: -4, tD: [28, -20], tB: [24, -24], kD: [12, 2], kB: [-12, -2] },
};
const PJ = { badan: 165, leher: 10, kepala: 36, lengan1: 78, lengan2: 72, paha: 92, betis: 90 };

function campurPose(a, b, p) {
  const o = {};
  for (const k of ['badan', 'kepala']) o[k] = lerp(a[k] || 0, b[k] || 0, p);
  for (const k of ['tD', 'tB', 'kD', 'kB']) o[k] = [lerp(a[k][0], b[k][0], p), lerp(a[k][1], b[k][1], p)];
  o.duduk = lerp(a.duduk || 0, b.duduk || 0, p);
  return o;
}
function poseTokoh(e, lt) {
  const a = POSE[e.pose] || POSE.berdiri;
  let ps = a;
  if (e.pose_ke) {
    const p = klem((lt - (e.pose_mulai ?? 0)) / (e.pose_durasi ?? 0.6));
    ps = campurPose(a, POSE[e.pose_ke] || POSE.berdiri, EASE.halus(p));
  } else ps = campurPose(a, a, 0);
  // napas
  ps.badan += Math.sin(lt * 2.2) * 0.8;
  ps.kepala += Math.sin(lt * 2.2 + 0.6) * 1.2;
  if (e.jalan) {
    const kec = e.jalan === true ? 7.5 : e.jalan;
    const f = lt * kec, s = Math.sin(f);
    ps.kD = [ps.kD[0] + 24 * s, ps.kD[1] + 24 * s - 30 * Math.max(0, -Math.cos(f))];
    ps.kB = [ps.kB[0] - 24 * s, ps.kB[1] - 24 * s - 30 * Math.max(0, Math.cos(f))];
    if (!e.lentera) ps.tD = [ps.tD[0] - 16 * s, ps.tD[1] - 10 * s];
    ps.tB = [ps.tB[0] + 16 * s, ps.tB[1] + 12 * s];
  }
  return ps;
}
function tokoh(e, lt, t, bg) {
  const sk = nilai(e, 'skala', lt, 1), arah = e.arah ?? -1;
  let x = nilai(e, 'x', lt, 540);
  const tanah = nilai(e, 'y', lt, 1250);
  if (e.getar) x += Math.sin(lt * 46) * e.getar;
  const ps = poseTokoh(e, lt);
  const R = (deg) => (deg * Math.PI) / 180;
  const vec = (deg, len) => [Math.sin(R(deg)) * arah * len, Math.cos(R(deg)) * len];
  // tinggi pinggul: kaki terendah menyentuh tanah, atau duduk
  const kaki = (k) => { const a = vec(k[0], PJ.paha), b = vec(k[1], PJ.betis); return [a, [a[0] + b[0], a[1] + b[1]]]; };
  const KD = kaki(ps.kD), KB = kaki(ps.kB);
  const tinggiBerdiri = Math.max(KD[1][1], KB[1][1]);
  const pinggulY = lerp(-tinggiBerdiri, -Math.max(16, tinggiBerdiri), ps.duduk || 0);
  const garis = warna(e.warna, terangKah(bg) ? TEMA.tinta : TEMA.terang);
  const belakang = campur(garis, bg, 0.45);
  const tebal = e.tebal ?? 17;

  X.save(); X.translate(x, tanah); X.scale(sk, sk);
  const hip = [0, pinggulY];
  const bd = [Math.sin(R(ps.badan)) * arah * PJ.badan, -Math.cos(R(ps.badan)) * PJ.badan];
  const bahu = [hip[0] + bd[0], hip[1] + bd[1]];
  const leher = PJ.leher + PJ.kepala;
  const kp = [bahu[0] + Math.sin(R(ps.badan + ps.kepala)) * arah * leher, bahu[1] - Math.cos(R(ps.badan + ps.kepala)) * leher];
  const lengan = (k) => { const a = vec(k[0], PJ.lengan1), b = vec(k[1], PJ.lengan2); const s = [bahu[0] + a[0], bahu[1] + a[1]]; return [s, [s[0] + b[0], s[1] + b[1]]]; };
  const TD = lengan(ps.tD), TB = lengan(ps.tB);
  const garisKe = (titik, w) => { X.strokeStyle = w; X.beginPath(); X.moveTo(titik[0][0], titik[0][1]); for (let i = 1; i < titik.length; i++) X.lineTo(titik[i][0], titik[i][1]); X.stroke(); };
  X.lineCap = 'round'; X.lineJoin = 'round'; X.lineWidth = tebal;

  // bayangan di tanah
  X.fillStyle = rgba(terangKah(bg) ? '#000000' : '#000000', terangKah(bg) ? 0.08 : 0.25);
  X.beginPath(); X.ellipse(bd[0] * 0.2, 4, 70, 9, 0, 0, Math.PI * 2); X.fill();

  // beban (dosa) di punggung
  let posBeban = null;
  if (e.beban) {
    const r = e.beban.r ?? 64;
    const t1 = [hip[0] + bd[0] * 0.72, hip[1] + bd[1] * 0.72];
    const nx = -Math.cos(R(ps.badan)) * arah, ny = -Math.sin(R(ps.badan));
    posBeban = [t1[0] + nx * (r + tebal * 0.6), t1[1] + ny * (r + tebal * 0.6)];
    if (e.beban.lepas != null && lt > e.beban.lepas) {
      const p = lt - e.beban.lepas;
      const jatuh = EASE.pantul(klem(p / 0.7));
      const awalY = posBeban[1];
      posBeban = [posBeban[0] - arah * 520 * p, lerp(awalY, -r, jatuh)];
    }
  }
  if (posBeban) {
    const rot = e.beban.lepas != null && lt > e.beban.lepas ? -(lt - e.beban.lepas) * 6 * arah : 0;
    const al = e.beban.lepas != null ? klem(1 - (lt - e.beban.lepas - 0.9) / 0.6) : 1;
    X.save(); X.globalAlpha *= al; bola(posBeban[0], posBeban[1], e.beban.r ?? 64, rot, t); X.restore();
  }

  garisKe([bahu, TB[0], TB[1]], belakang);
  garisKe([hip, [hip[0] + KB[0][0], hip[1] + KB[0][1]], [hip[0] + KB[1][0], hip[1] + KB[1][1]]], belakang);
  garisKe([hip, bahu], garis);
  garisKe([hip, [hip[0] + KD[0][0], hip[1] + KD[0][1]], [hip[0] + KD[1][0], hip[1] + KD[1][1]]], garis);
  X.fillStyle = garis; X.beginPath(); X.arc(kp[0], kp[1], PJ.kepala, 0, Math.PI * 2); X.fill();
  if (e.marah) {
    // tanda marah: garis zigzag yang berkedip di atas kepala
    X.save(); X.strokeStyle = TEMA.merah; X.lineWidth = 7; X.globalAlpha *= 0.6 + 0.4 * Math.abs(Math.sin(lt * 9));
    [-0.9, 0, 0.9].forEach((s, i) => {
      const a = -Math.PI / 2 + s * 0.55, r0 = PJ.kepala + 16 + Math.sin(lt * 11 + i) * 4;
      const bx = kp[0] + Math.cos(a) * r0, by = kp[1] + Math.sin(a) * r0, ux = Math.cos(a), uy = Math.sin(a), px = -uy, py = ux;
      X.beginPath(); X.moveTo(bx, by); X.lineTo(bx + ux * 14 + px * 8, by + uy * 14 + py * 8); X.lineTo(bx + ux * 28 - px * 8, by + uy * 28 - py * 8); X.stroke();
    });
    X.restore();
  }
  garisKe([bahu, TD[0], TD[1]], garis);

  // lentera di tangan depan
  if (e.lentera) {
    const n = nyalaNilai(e.lentera, lt);
    const ayun = Math.sin(t * 2.4) * 0.06 + (e.jalan ? Math.sin(lt * 7.5) * 0.08 : 0);
    X.restore();
    const hx = x + TD[1][0] * sk, hy = tanah + TD[1][1] * sk;
    lentera(hx, hy - 6 * sk, (e.lentera.skala ?? 0.72) * sk, n, t, garis, ayun);
    return;
  }
  X.restore();
}

/* bola dosa: gelap dengan pusaran */
function bola(x, y, r, rot, t) {
  X.save(); X.translate(x, y); X.rotate(rot);
  X.fillStyle = '#3a1f22'; X.beginPath(); X.arc(0, 0, r, 0, Math.PI * 2); X.fill();
  X.strokeStyle = rgba(TEMA.merah, 0.85); X.lineWidth = 5; X.lineCap = 'round';
  X.beginPath();
  for (let a = 0; a < Math.PI * 7; a += 0.15) { const rr = (a / (Math.PI * 7)) * r * 0.78; const px = Math.cos(a) * rr, py = Math.sin(a) * rr; a === 0 ? X.moveTo(px, py) : X.lineTo(px, py); }
  X.stroke();
  X.restore();
}

/* ---------------- teks kinetik ---------------- */
function uraiTeks(s) {
  const baris = String(s || '').split('\n');
  return baris.map((b) => {
    const out = []; let gaya = null;
    b.trim().split(/\s+/).filter(Boolean).forEach((raw) => {
      let w = raw;
      if (!gaya && '*~_'.includes(w[0])) { gaya = w[0]; w = w.slice(1); }
      const g = gaya;
      if (gaya) {
        const k = w.lastIndexOf(gaya);
        if (k >= 0 && /^[\p{P}]*$/u.test(w.slice(k + 1))) { w = w.slice(0, k) + w.slice(k + 1); gaya = null; }
      }
      out.push({ w, g });
    });
    return out;
  });
}
function warnaGaya(g, dasar) {
  if (g === '*') return TEMA.aksen;
  if (g === '~') return TEMA.redup;
  if (g === '_') return TEMA.merah;
  return dasar;
}
function teks(e, lt, it, bg, alfaE) {
  const uk = e.ukuran ?? 96, berat = e.berat ?? 700, font = e.font || 'Readex';
  const lebar = e.lebar ?? 990, jarakBaris = (e.baris ?? 1.3) * uk;
  const cx = e.x ?? W / 2, y0 = nilai(e, 'y', lt, 560);
  const dasar = warna(e.warna, terangKah(bg) ? TEMA.tinta : TEMA.terang);
  X.font = `${berat} ${uk}px ${font}`;
  X.direction = 'rtl'; X.textAlign = 'right'; X.textBaseline = 'alphabetic';
  const spasi = X.measureText(' ').width * 1.15;
  // susun baris (bungkus otomatis)
  const kata = [];
  const baris = [];
  uraiTeks(e.isi).forEach((b) => {
    let cur = [], lw = 0;
    b.forEach((k) => {
      k.lebar = X.measureText(k.w).width; k.i = kata.length; kata.push(k);
      if (cur.length && lw + spasi + k.lebar > lebar) { baris.push(cur); cur = []; lw = 0; }
      lw += (cur.length ? spasi : 0) + k.lebar; cur.push(k);
    });
    if (cur.length) baris.push(cur);
  });
  // waktu muncul tiap kata
  const KT = (it && it.kata) || [];
  const waktu = (i) => {
    if (e.kata !== false && KT.length) { const j = Math.min(KT.length - 1, (e.dari_kata ?? 0) + i); return KT[j].m; }
    return (e.mulai ?? 0) + i * (e.jeda_kata ?? 0.08);
  };
  const tinggi = (baris.length - 1) * jarakBaris;
  const ya = e.jangkar === 'atas' ? y0 : y0 - tinggi / 2;
  baris.forEach((b, bi) => {
    const total = b.reduce((s, k, i) => s + k.lebar + (i ? spasi : 0), 0);
    let xk = e.rata === 'kanan' ? cx + lebar / 2 : cx + total / 2;
    const y = ya + bi * jarakBaris;
    b.forEach((k) => {
      const m = waktu(k.i);
      const p = klem((lt - m) / 0.3);
      if (p > 0) {
        const ez = EASE.keluar(p);
        X.save();
        X.globalAlpha = alfaE * ez;
        const sc = k.g === '*' ? lerp(1.18, 1, EASE.pegas(p)) : 1;
        const tx = xk - k.lebar / 2, ty = y + (1 - ez) * 26;
        X.translate(tx, ty); X.scale(sc, sc);
        X.fillStyle = warnaGaya(k.g, dasar);
        if (k.g === '*' && !terangKah(bg)) { X.shadowColor = rgba(TEMA.aksen, 0.55); X.shadowBlur = 28; }
        X.textAlign = 'center';
        X.fillText(k.w, 0, 0);
        X.restore();
      }
      xk -= k.lebar + spasi;
    });
  });
}

/* ---------------- ikon & elemen lain ---------------- */
function penghitung(e, lt, bg, a) {
  X.save(); X.globalAlpha = a;
  X.font = `300 ${e.ukuran ?? 40}px Readex`; X.direction = 'ltr'; X.textAlign = 'center';
  X.fillStyle = warna(e.warna, TEMA.redup);
  X.fillText(`${ar(e.dari ?? 5)}/${ar(e.n ?? 1)}`, e.x ?? W / 2, e.y ?? 330);
  X.restore();
}
function garisTanah(e, lt, bg, a) {
  const y = nilai(e, 'y', lt, 1250), x1 = e.x1 ?? 160, x2 = e.x2 ?? 920;
  const w = warna(e.warna, terangKah(bg) ? TEMA.tinta : TEMA.terang);
  X.save(); X.globalAlpha = a * (e.alfa ?? 0.7);
  X.strokeStyle = w; X.lineWidth = 4; X.lineCap = 'round';
  X.beginPath(); X.moveTo(x1, y); X.lineTo(x2, y); X.stroke();
  if (e.putus !== false) {
    X.globalAlpha = a * 0.25; X.setLineDash([26, 22]); X.lineWidth = 3;
    X.beginPath(); X.moveTo(x1 + 30, y + 30); X.lineTo(x2 - 30, y + 30); X.stroke();
    X.setLineDash([14, 34]); X.beginPath(); X.moveTo(x1 + 70, y + 56); X.lineTo(x2 - 70, y + 56); X.stroke();
  }
  X.restore();
}
function deretLentera(e, lt, t, bg, a) {
  const n = e.jumlah ?? 5, jarak = e.jarak ?? 120, sk = e.skala ?? 0.42, y = e.y ?? 1440;
  const garis = terangKah(bg) ? TEMA.tinta : campur(TEMA.terang, bg, 0.35);
  X.save(); X.globalAlpha = a;
  for (let i = 0; i < n; i++) {
    const x = W / 2 + ((n - 1) / 2 - i) * jarak; // kanan ke kiri
    let ny = i < (e.nyala ?? 0) ? 1 : 0;
    if (i === (e.nyala ?? 0) && e.nyala_baru != null) ny = nyalaNilai({ nyala_mulai: e.nyala_baru }, lt);
    if (e.sorot === i + 1 && ny === 0) {
      X.save(); X.strokeStyle = rgba(TEMA.aksen, 0.5 + 0.3 * Math.sin(t * 5)); X.lineWidth = 3;
      X.beginPath(); X.arc(x, y + 70 * sk * 1.1, 58, 0, Math.PI * 2); X.stroke(); X.restore();
    }
    lentera(x, y, sk, ny, t + i, garis, Math.sin(t * 2 + i) * 0.04);
  }
  X.restore();
}
function koin(e, lt, t, bg, a) {
  const n = e.jumlah ?? 7, cx = nilai(e, 'x', lt, 540), cy = nilai(e, 'y', lt, 820), r = acak(3);
  let pergi = 0;
  if (e.pergi_mulai != null) pergi = EASE.masuk(klem((lt - e.pergi_mulai) / (e.pergi_durasi ?? 1.2)));
  for (let i = 0; i < n; i++) {
    const ox = (r() - 0.5) * 360, oy = (r() - 0.5) * 220, ph = r() * 6, rr = 26 + r() * 16;
    const x = cx + ox + Math.sin(t * 1.3 + ph) * 10 + (r() - 0.5) * 300 * pergi;
    const y = cy + oy + Math.cos(t * 1.1 + ph) * 12 - 700 * pergi * (0.6 + r() * 0.6);
    X.save(); X.globalAlpha = a * (1 - pergi);
    X.fillStyle = warna(e.warna, TEMA.emas);
    X.beginPath(); X.arc(x, y, rr, 0, Math.PI * 2); X.fill();
    X.strokeStyle = rgba('#000000', 0.25); X.lineWidth = 4;
    X.beginPath(); X.arc(x, y, rr * 0.62, 0, Math.PI * 2); X.stroke();
    X.restore();
  }
}
function kubur(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 1250, l = e.lebar ?? 440;
  const tanah = warna(e.warna, '#0c1119');
  const terang = e.terang_mulai != null ? EASE.keluar(klem((lt - e.terang_mulai) / 0.9)) * (e.terang ?? 1) : (e.terang ?? 0);
  X.save(); X.globalAlpha = a;
  // penampang tanah
  X.fillStyle = tanah; X.fillRect(0, y, W, H - y);
  // liang lahad
  X.fillStyle = '#05070b';
  X.beginPath(); X.roundRect(x - l * 0.42, y + 130, l * 0.84, 170, 60); X.fill();
  X.strokeStyle = rgba(TEMA.terang, 0.18); X.lineWidth = 3; X.stroke();
  if (terang > 0) {
    X.save();
    X.beginPath(); X.roundRect(x - l * 0.42, y + 130, l * 0.84, 170, 60); X.clip();
    X.fillStyle = rgba(TEMA.aksen, 0.35 * terang); X.fillRect(x - l, y, l * 2, 400);
    X.globalCompositeOperation = 'lighter'; cahaya(x, y + 215, 300, TEMA.aksen, terang);
    X.restore();
  }
  // gundukan
  X.fillStyle = campur(tanah, TEMA.terang, 0.2);
  X.beginPath(); X.ellipse(x, y, l / 2, 78, 0, Math.PI, 0); X.fill();
  X.strokeStyle = rgba(TEMA.terang, 0.35); X.lineWidth = 4; X.stroke();
  // nisan
  const nisan = campur(tanah, TEMA.terang, 0.55);
  X.fillStyle = nisan;
  [-1, 1].forEach((s) => { X.beginPath(); X.roundRect(x + s * (l / 2 - 40) - 18, y - 120, 36, 120, [18, 18, 4, 4]); X.fill(); });
  // garis tanah
  X.strokeStyle = rgba(TEMA.terang, 0.25); X.lineWidth = 3;
  X.beginPath(); X.moveTo(0, y); X.lineTo(W, y); X.stroke();
  X.restore();
}
function timbangan(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 1250, sk = e.skala ?? 1;
  const miring = (nilai(e, 'miring', lt, 0) + Math.sin(t * 1.7) * (e.ayun ?? 1.5)) * Math.PI / 180;
  const garis = warna(e.warna, terangKah(bg) ? TEMA.tinta : TEMA.terang);
  X.save(); X.globalAlpha = a; X.translate(x, y); X.scale(sk, sk);
  X.strokeStyle = garis; X.fillStyle = garis; X.lineCap = 'round'; X.lineJoin = 'round';
  // tiang & alas
  X.lineWidth = 14; X.beginPath(); X.moveTo(0, 0); X.lineTo(0, -380); X.stroke();
  X.beginPath(); X.roundRect(-90, -14, 180, 18, 8); X.fill();
  X.beginPath(); X.arc(0, -392, 16, 0, Math.PI * 2); X.fill();
  // lengan
  const L = 230;
  const ujung = (s) => [Math.cos(miring) * L * s, -380 + Math.sin(miring) * L * s];
  const kiri = ujung(-1), kanan = ujung(1);
  X.lineWidth = 10; X.beginPath(); X.moveTo(kiri[0], kiri[1]); X.lineTo(kanan[0], kanan[1]); X.stroke();
  const piring = (p, isi, jenis) => {
    const py = p[1] + 170;
    X.lineWidth = 3; X.globalAlpha = a * 0.8;
    X.beginPath(); X.moveTo(p[0], p[1]); X.lineTo(p[0] - 80, py); X.moveTo(p[0], p[1]); X.lineTo(p[0] + 80, py); X.stroke();
    X.globalAlpha = a; X.lineWidth = 8;
    X.beginPath(); X.moveTo(p[0] - 92, py); X.quadraticCurveTo(p[0], py + 60, p[0] + 92, py); X.closePath(); X.fill();
    // isi
    for (let i = 0; i < isi.n; i++) {
      const muncul = isi.mulai != null ? klem((lt - (isi.mulai + i * (isi.jeda ?? 0.3))) / 0.45) : 1;
      if (muncul <= 0) continue;
      const kol = i % 3, bar = Math.floor(i / 3);
      const ox = (kol - 1) * 40 + (bar % 2) * 20, oy = py - 18 - bar * 34;
      const jy = lerp(-420, 0, EASE.pantul(muncul));
      if (jenis === 'baik') {
        X.save(); X.globalCompositeOperation = 'lighter'; cahaya(p[0] + ox, oy + jy, 90, TEMA.aksen, 0.6 * muncul); X.restore();
        X.fillStyle = TEMA.aksen;
      } else X.fillStyle = '#3a1f22';
      X.beginPath(); X.arc(p[0] + ox, oy + jy, 18, 0, Math.PI * 2); X.fill();
      X.fillStyle = garis;
    }
  };
  piring(kiri, e.kiri || { n: 0 }, e.kiri?.jenis || 'buruk');
  piring(kanan, e.kanan || { n: 0 }, e.kanan?.jenis || 'baik');
  X.restore();
}
function jembatan(e, lt, t, bg, a) {
  const y = e.y ?? 1180, x1 = e.x1 ?? 250, x2 = e.x2 ?? 830;
  const terang = e.terang_mulai != null ? EASE.keluar(klem((lt - e.terang_mulai) / 0.9)) * (e.terang ?? 1) : (e.terang ?? 0);
  const tebing = warna(e.warna, '#0b0f16');
  X.save(); X.globalAlpha = a;
  // jurang
  const g = X.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, rgba('#000000', 0)); g.addColorStop(1, rgba('#000000', 0.7));
  X.fillStyle = g; X.fillRect(x1, y, x2 - x1, H - y);
  // tebing
  X.fillStyle = tebing;
  X.beginPath(); X.moveTo(0, y); X.lineTo(x1, y); X.lineTo(x1 - 30, y + 160); X.lineTo(x1 - 10, y + 330); X.lineTo(x1 - 60, H); X.lineTo(0, H); X.closePath(); X.fill();
  X.beginPath(); X.moveTo(W, y); X.lineTo(x2, y); X.lineTo(x2 + 40, y + 140); X.lineTo(x2 + 15, y + 300); X.lineTo(x2 + 70, H); X.lineTo(W, H); X.closePath(); X.fill();
  X.strokeStyle = rgba(TEMA.terang, 0.35); X.lineWidth = 3;
  X.beginPath(); X.moveTo(0, y); X.lineTo(x1, y); X.moveTo(x2, y); X.lineTo(W, y); X.stroke();
  // titian (sangat tipis)
  X.strokeStyle = terang > 0 ? campur(TEMA.redup, TEMA.aksen, terang) : campur(TEMA.redup, TEMA.terang, 0.3);
  X.lineWidth = 4 + terang * 2;
  if (terang > 0) { X.shadowColor = rgba(TEMA.aksen, 0.9); X.shadowBlur = 24 * terang; }
  X.beginPath(); X.moveTo(x1, y); X.quadraticCurveTo((x1 + x2) / 2, y + 10, x2, y); X.stroke();
  X.restore();
}
function daftar(e, lt, t, bg, a) {
  const y0 = e.y ?? 700, jarak = e.jarak ?? 150, uk = e.ukuran ?? 58;
  const dasar = terangKah(bg) ? TEMA.tinta : TEMA.terang;
  (e.baris || []).forEach(([gelap, terang], i) => {
    const m = (e.mulai ?? 0) + i * (e.jeda ?? 0.35);
    const p = EASE.keluar(klem((lt - m) / 0.4));
    if (p <= 0) return;
    const y = y0 + i * jarak + (1 - p) * 24;
    X.save(); X.globalAlpha = a * p;
    X.font = `300 ${uk}px Readex`; X.direction = 'rtl'; X.textAlign = 'center'; X.textBaseline = 'middle';
    X.fillStyle = campur(dasar, bg, 0.35); X.fillText(gelap, 810, y);
    X.font = `700 ${uk}px Readex`; X.fillStyle = TEMA.aksen;
    if (!terangKah(bg)) { X.shadowColor = rgba(TEMA.aksen, 0.5); X.shadowBlur = 20; }
    X.fillText(terang, 270, y);
    X.restore();
    X.save(); X.globalAlpha = a * p;
    if (e.ikon === 'panah') {
      X.save(); X.strokeStyle = campur(terangKah(bg) ? TEMA.tinta : TEMA.terang, bg, 0.4); X.lineWidth = 5; X.lineCap = 'round'; X.lineJoin = 'round';
      X.beginPath(); X.moveTo(580, y); X.lineTo(500, y); X.moveTo(522, y - 18); X.lineTo(500, y); X.lineTo(522, y + 18); X.stroke(); X.restore();
    } else if (e.ikon === 'permata') permata(540, y, 0.42, (e.warna_ikon || [])[i] || TEMA.aksen, 0, t + i, bg);
    else lentera(540, y - 36, 0.34, 1, t + i, terangKah(bg) ? TEMA.tinta : TEMA.terang, 0);
    X.restore();
  });
}

/* ---------------- permata ----------------
 * (x, y) = pusat. pecah: 0 utuh … 1 pecah & padam. */
const WARNA_PERMATA = ['#5aa9e6', '#3fb37f', '#e58fb0', '#f0a93b'];
function permata(x, y, sk, w, pecah, t, bg, kedip = 0) {
  X.save(); X.translate(x, y); X.scale(sk, sk);
  const gelap = !terangKah(bg);
  const mati = EASE.halus(klem((pecah - 0.15) / 0.85));
  const isi = campur(w, '#3a4250', mati);
  // cahaya
  if (mati < 1) {
    X.save(); if (gelap) X.globalCompositeOperation = 'lighter';
    cahaya(0, 0, 260, w, (1 - mati) * (gelap ? 0.75 : 0.35) * (1 + 0.06 * Math.sin(t * 3)));
    X.restore();
  }
  // kilat saat pecah
  if (pecah > 0 && pecah < 0.35) {
    X.save(); X.globalCompositeOperation = gelap ? 'lighter' : 'source-over';
    cahaya(0, 0, 320, '#ffffff', Math.sin((pecah / 0.35) * Math.PI) * 0.8); X.restore();
  }
  const geser = EASE.keluar(klem(pecah / 0.5)) * 14;
  const bentuk = () => { X.beginPath(); X.moveTo(-64, -26); X.lineTo(-36, -56); X.lineTo(36, -56); X.lineTo(64, -26); X.lineTo(0, 66); X.closePath(); };
  const sisi = (s) => {
    X.save();
    if (pecah > 0) { X.translate(s * geser, geser * 0.4); X.rotate(s * geser * 0.012); X.beginPath(); X.rect(s < 0 ? -200 : 4 * 0, -200, 200, 400); if (s < 0) { X.beginPath(); X.moveTo(-200, -200); X.lineTo(6, -200); X.lineTo(-8, -20); X.lineTo(10, 10); X.lineTo(-4, 200); X.lineTo(-200, 200); } else { X.beginPath(); X.moveTo(200, -200); X.lineTo(6, -200); X.lineTo(-8, -20); X.lineTo(10, 10); X.lineTo(-4, 200); X.lineTo(200, 200); } X.clip(); }
    const g = X.createLinearGradient(-60, -56, 50, 66);
    g.addColorStop(0, campur(isi, '#ffffff', 0.55)); g.addColorStop(0.45, isi); g.addColorStop(1, campur(isi, '#000000', 0.45));
    bentuk(); X.fillStyle = g; X.fill();
    X.strokeStyle = rgba('#ffffff', 0.45 * (1 - mati) + 0.12); X.lineWidth = 3; X.lineJoin = 'round';
    X.beginPath(); X.moveTo(-64, -26); X.lineTo(64, -26);
    X.moveTo(-36, -56); X.lineTo(-22, -26); X.lineTo(0, 66); X.moveTo(36, -56); X.lineTo(22, -26); X.lineTo(0, 66);
    X.moveTo(0, -56); X.lineTo(-22, -26); X.moveTo(0, -56); X.lineTo(22, -26);
    X.moveTo(-64, -26); X.lineTo(0, 66); X.moveTo(64, -26); X.lineTo(0, 66); X.stroke();
    bentuk(); X.strokeStyle = gelap ? rgba(TEMA.terang, 0.55) : rgba(TEMA.tinta, 0.8); X.lineWidth = 5; X.stroke();
    X.restore();
  };
  if (pecah > 0) { sisi(-1); sisi(1); } else sisi(0);
  // retakan
  if (pecah > 0) {
    X.strokeStyle = gelap ? rgba('#0b0f16', 0.9) : rgba(TEMA.tinta, 0.9); X.lineWidth = 4;
    X.beginPath(); X.moveTo(6, -56); X.lineTo(-8, -20); X.lineTo(10, 10); X.lineTo(-4, 66); X.stroke();
    // serpihan
    const r = acak(11), q = EASE.keluar(klem(pecah / 0.9));
    X.fillStyle = w; X.globalAlpha *= 1 - klem(pecah * 1.1);
    for (let i = 0; i < 9; i++) {
      const a = r() * Math.PI * 2, d = (60 + r() * 120) * q, sz = 6 + r() * 8;
      X.save(); X.translate(Math.cos(a) * d, Math.sin(a) * d + q * q * 60); X.rotate(a + q * 4);
      X.beginPath(); X.moveTo(0, -sz); X.lineTo(sz * 0.7, sz); X.lineTo(-sz * 0.7, sz); X.closePath(); X.fill(); X.restore();
    }
  }
  // kilau kecil saat utuh
  if (!pecah && kedip) {
    const k = Math.max(0, Math.sin(t * 2.3 + kedip)); X.fillStyle = rgba('#ffffff', 0.9 * k * k * k);
    X.save(); X.translate(-30, -38); X.rotate(Math.PI / 4); X.fillRect(-2, -12, 4, 24); X.fillRect(-12, -2, 24, 4); X.restore();
  }
  X.restore();
}
function nilaiPecah(o, lt) { return o.pecah_mulai != null ? klem((lt - o.pecah_mulai) / (o.pecah_durasi ?? 0.9)) : (o.pecah ?? 0); }
function deretPermata(e, lt, t, bg, a) {
  const n = e.jumlah ?? 4, jarak = e.jarak ?? 200, sk = e.skala ?? 0.5, y = e.y ?? 1460;
  const W8 = e.warna_permata || WARNA_PERMATA, lab = e.label || [];
  for (let i = 0; i < n; i++) {
    const x = W / 2 + ((n - 1) / 2 - i) * jarak;
    let p = i < (e.hilang ?? 0) ? 1 : 0;
    if (i === (e.hilang ?? 0) && e.hilang_baru != null) p = nilaiPecah({ pecah_mulai: e.hilang_baru }, lt);
    const gy = y + Math.sin(t * 1.6 + i) * 4;
    if (e.sorot === i + 1 && p === 0) {
      X.save(); X.strokeStyle = rgba(W8[i], 0.5 + 0.3 * Math.sin(t * 5)); X.lineWidth = 3;
      X.beginPath(); X.arc(x, gy, 62, 0, Math.PI * 2); X.stroke(); X.restore();
    }
    permata(x, gy, sk, W8[i], p, t, bg, i + 1);
    if (lab[i]) {
      X.save(); X.font = '300 30px Readex'; X.direction = 'rtl'; X.textAlign = 'center';
      X.fillStyle = p >= 1 ? rgba(TEMA.redup, 0.6) : campur(W8[i], TEMA.terang, 0.35);
      X.fillText(lab[i], x, y + 82); X.restore();
    }
  }
}
function kitab(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 1000, sk = nilai(e, 'skala', lt, 1);
  const garis = terangKah(bg) ? TEMA.tinta : TEMA.terang;
  const buka = EASE.keluar(klem((lt - (e.buka_mulai ?? 0)) / 0.9));
  X.save(); X.translate(x, y); X.scale(sk, sk);
  if (e.cahaya !== false) { X.save(); if (!terangKah(bg)) X.globalCompositeOperation = 'lighter'; cahaya(0, -60, 420, TEMA.aksen, 0.45 * buka); X.restore(); }
  X.lineWidth = 7; X.lineJoin = 'round'; X.lineCap = 'round'; X.strokeStyle = garis;
  X.fillStyle = terangKah(bg) ? '#fffaf0' : campur(bg, TEMA.terang, 0.12);
  [-1, 1].forEach((s) => {
    const ang = lerp(1.25, 0, buka) * s; // halaman terbuka dari posisi tertutup
    X.save(); X.rotate(ang * 0.0);
    X.beginPath();
    X.moveTo(0, 0); X.quadraticCurveTo(s * 90 * lerp(0.2, 1, buka), -30, s * 200 * lerp(0.12, 1, buka), -10);
    X.lineTo(s * 200 * lerp(0.12, 1, buka), -190); X.quadraticCurveTo(s * 90 * lerp(0.2, 1, buka), -210, 0, -180); X.closePath();
    X.fill(); X.stroke();
    // baris tulisan
    X.save(); X.globalAlpha *= buka * 0.55; X.lineWidth = 5;
    for (let i = 0; i < 5; i++) { const yy = -150 + i * 26; X.beginPath(); X.moveTo(s * 34, yy + 4); X.lineTo(s * (170 - (i === 4 ? 60 : 0)), yy); X.stroke(); }
    X.restore();
    X.restore();
  });
  X.beginPath(); X.moveTo(0, -180); X.lineTo(0, 0); X.stroke();
  X.restore();
}

/* ---------------- matahari, bisikan, benda dunia vs akhirat ---------------- */
function matahari(e, lt, t, bg, a) {
  const x = nilai(e, 'x', lt, 540), y = nilai(e, 'y', lt, 1250), r = e.r ?? 110, cak = e.cakrawala ?? 1250;
  X.save(); X.beginPath(); X.rect(0, 0, W, cak); X.clip();
  X.globalCompositeOperation = terangKah(bg) ? 'source-over' : 'lighter';
  cahaya(x, y, r * 6, warna(e.warna, TEMA.aksen), 0.6);
  X.globalCompositeOperation = 'source-over';
  X.fillStyle = campur(warna(e.warna, TEMA.aksen), '#fff3d6', 0.35);
  X.beginPath(); X.arc(x, y, r, 0, Math.PI * 2); X.fill();
  X.restore();
}
function bisikan(e, lt, t, bg, a) {
  let x = nilai(e, 'x', lt, 700), y = nilai(e, 'y', lt, 900), sk = nilai(e, 'skala', lt, 1);
  let pergi = 0;
  if (e.pergi_mulai != null) pergi = EASE.masuk(klem((lt - e.pergi_mulai) / (e.pergi_durasi ?? 1.1)));
  x += pergi * 520 * (e.arah_pergi ?? 1); y -= pergi * 160; sk *= 1 - pergi * 0.6;
  X.save(); X.globalAlpha *= 1 - pergi; X.translate(x, y); X.scale(sk, sk);
  const r = acak(5);
  for (let i = 0; i < 9; i++) {
    const ox = (r() - 0.5) * 150, oy = (r() - 0.5) * 110, rr = 40 + r() * 38, ph = r() * 6;
    X.fillStyle = rgba('#03050a', 0.55);
    X.beginPath(); X.arc(ox + Math.sin(t * 1.7 + ph) * 12, oy + Math.cos(t * 1.3 + ph) * 10, rr, 0, Math.PI * 2); X.fill();
  }
  // pusaran merah redup di tengah
  X.strokeStyle = rgba(TEMA.merah, 0.55); X.lineWidth = 4; X.lineCap = 'round';
  X.save(); X.rotate(t * 0.8); X.beginPath();
  for (let q = 0; q < Math.PI * 6; q += 0.15) { const rr = (q / (Math.PI * 6)) * 46; const px = Math.cos(q) * rr, py = Math.sin(q) * rr; q === 0 ? X.moveTo(px, py) : X.lineTo(px, py); }
  X.stroke(); X.restore();
  // tanda tanya yang melayang keluar
  if (e.tanya !== false) {
    X.font = '700 64px Readex'; X.textAlign = 'center'; X.direction = 'rtl';
    for (let i = 0; i < 3; i++) {
      const f = ((t * 0.55 + i / 3) % 1);
      X.fillStyle = rgba(TEMA.merah, 0.8 * Math.sin(f * Math.PI));
      X.fillText('؟', (e.tanya_arah ?? -1) * (60 + f * 170) + Math.sin(t * 2 + i) * 14, -40 - f * 120);
    }
  }
  X.restore();
}
function makanan(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 900, sk = nilai(e, 'skala', lt, 1);
  X.save(); X.translate(x, y); X.scale(sk, sk);
  const r = acak(9);
  for (let i = 0; i < 26; i++) {
    const bar = Math.floor(Math.sqrt(i * 1.7)), ox = (r() - 0.5) * (230 - bar * 40), oy = -20 - bar * 34 - r() * 10;
    X.fillStyle = campur(TEMA.emas, i % 3 ? '#e8c77a' : '#8a6a32', r() * 0.6);
    X.beginPath(); X.arc(ox, oy, 26 + r() * 8, 0, Math.PI * 2); X.fill();
  }
  X.fillStyle = TEMA.terang; X.beginPath(); X.ellipse(0, 0, 200, 34, 0, 0, Math.PI * 2); X.fill();
  X.fillStyle = campur(TEMA.terang, '#000000', 0.15); X.beginPath(); X.ellipse(0, 4, 150, 18, 0, 0, Math.PI * 2); X.fill();
  // uap
  X.strokeStyle = rgba(TEMA.terang, 0.35); X.lineWidth = 5; X.lineCap = 'round';
  [-60, 0, 60].forEach((ox, i) => { X.beginPath(); for (let k = 0; k <= 20; k++) { const yy = -190 - k * 7, xx = ox + Math.sin(k * 0.5 + t * 3 + i) * 10; k ? X.lineTo(xx, yy) : X.moveTo(xx, yy); } X.stroke(); });
  X.restore();
}
function jamPasir(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 900, sk = nilai(e, 'skala', lt, 1);
  const p = klem((lt - (e.mulai ?? 0)) / (e.durasi_pasir ?? 3));
  const garis = terangKah(bg) ? TEMA.tinta : TEMA.terang;
  X.save(); X.translate(x, y); X.scale(sk, sk);
  X.lineWidth = 8; X.strokeStyle = garis; X.lineJoin = 'round'; X.lineCap = 'round';
  // pasir atas (berkurang) & bawah (bertambah)
  const atas = 1 - p * 0.85;
  X.fillStyle = TEMA.emas;
  X.beginPath(); X.moveTo(-90 * atas, -12 - 120 * atas + 2); X.lineTo(90 * atas, -12 - 120 * atas + 2); X.lineTo(0, -12); X.closePath(); X.fill();
  const bawah = 0.15 + p * 0.85;
  X.beginPath(); X.moveTo(-110, 130); X.lineTo(110, 130); X.lineTo(110 * (1 - bawah * 0.55), 130 - 70 * bawah); X.quadraticCurveTo(0, 130 - 110 * bawah, -110 * (1 - bawah * 0.55), 130 - 70 * bawah); X.closePath(); X.fill();
  if (p < 1) { X.strokeStyle = TEMA.emas; X.lineWidth = 4; X.setLineDash([6, 8]); X.lineDashOffset = -t * 60; X.beginPath(); X.moveTo(0, -12); X.lineTo(0, 120); X.stroke(); X.setLineDash([]); }
  // kaca
  X.strokeStyle = garis; X.lineWidth = 8;
  X.beginPath(); X.moveTo(-110, -140); X.lineTo(110, -140); X.lineTo(14, -12); X.lineTo(110, 130); X.lineTo(-110, 130); X.lineTo(-14, -12); X.closePath(); X.stroke();
  X.lineWidth = 16; X.beginPath(); X.moveTo(-140, -150); X.lineTo(140, -150); X.moveTo(-140, 140); X.lineTo(140, 140); X.stroke();
  X.restore();
}
function baju(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 860, sk = nilai(e, 'skala', lt, 1), w = warna(e.warna, TEMA.emas);
  const garis = terangKah(bg) ? TEMA.tinta : TEMA.terang;
  X.save(); X.translate(x, y + Math.sin(t * 1.4) * 6); X.rotate(Math.sin(t * 1.1) * 0.03); X.scale(sk, sk);
  X.strokeStyle = garis; X.lineWidth = 6; X.lineCap = 'round'; X.lineJoin = 'round';
  // gantungan
  X.beginPath(); X.moveTo(0, -200); X.quadraticCurveTo(18, -222, 0, -236); X.moveTo(0, -200); X.lineTo(-120, -150); X.lineTo(120, -150); X.closePath(); X.stroke();
  // jubah
  const g = X.createLinearGradient(-120, -150, 120, 200); g.addColorStop(0, campur(w, '#ffffff', 0.3)); g.addColorStop(1, campur(w, '#000000', 0.25));
  X.fillStyle = g;
  X.beginPath(); X.moveTo(-60, -158); X.lineTo(-150, -110); X.lineTo(-200, 40); X.lineTo(-150, 52); X.lineTo(-118, -30); X.lineTo(-130, 230); X.lineTo(130, 230); X.lineTo(118, -30); X.lineTo(150, 52); X.lineTo(200, 40); X.lineTo(150, -110); X.lineTo(60, -158); X.quadraticCurveTo(0, -120, -60, -158); X.closePath(); X.fill();
  // bordir
  X.strokeStyle = rgba('#fff4cf', 0.75); X.lineWidth = 4;
  X.beginPath(); X.moveTo(-60, -158); X.quadraticCurveTo(0, -120, 60, -158); X.moveTo(0, -130); X.lineTo(0, 60); X.stroke();
  for (let i = 0; i < 6; i++) { X.beginPath(); X.arc(0, -110 + i * 30, 5, 0, Math.PI * 2); X.fillStyle = '#fff4cf'; X.fill(); }
  X.strokeStyle = rgba('#fff4cf', 0.5); X.beginPath(); X.moveTo(-130, 205); X.lineTo(130, 205); X.stroke();
  if (!terangKah(bg)) { X.save(); X.globalCompositeOperation = 'lighter'; X.rotate(0.6); X.fillStyle = rgba('#ffffff', 0.9 * Math.max(0, Math.sin(t * 2.5)) ** 4); X.fillRect(-60, -60, 6, 40); X.fillRect(-77, -43, 40, 6); X.restore(); }
  X.restore();
}
function kafan(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 1000, sk = nilai(e, 'skala', lt, 1);
  X.save(); X.translate(x, y); X.scale(sk, sk);
  X.save(); if (!terangKah(bg)) X.globalCompositeOperation = 'lighter'; cahaya(0, 0, 380, '#ffffff', 0.18); X.restore();
  X.fillStyle = '#efe9dc';
  X.beginPath(); X.roundRect(-240, -62, 480, 124, 62); X.fill();
  X.fillStyle = '#e0d8c6'; X.beginPath(); X.ellipse(-178, -6, 52, 50, 0, 0, Math.PI * 2); X.fill();
  X.strokeStyle = '#b9ae96'; X.lineWidth = 6; X.lineCap = 'round';
  [-120, 20, 160].forEach((ox) => { X.beginPath(); X.moveTo(ox, -60); X.quadraticCurveTo(ox + 10, 0, ox, 60); X.stroke(); });
  [-240, 240].forEach((ox) => { X.beginPath(); X.moveTo(ox + (ox < 0 ? 14 : -14), -20); X.lineTo(ox + (ox < 0 ? -18 : 18), -40); X.moveTo(ox + (ox < 0 ? 14 : -14), 20); X.lineTo(ox + (ox < 0 ? -18 : 18), 40); X.stroke(); });
  X.restore();
}
function rumah(e, lt, t, bg, a) {
  const x = e.x ?? 540, y = e.y ?? 1250, sk = nilai(e, 'skala', lt, 1);
  const w = campur(TEMA.terang, bg, 0.15);
  X.save(); X.translate(x, y); X.scale(sk, sk);
  X.fillStyle = w;
  X.beginPath(); X.rect(-230, -260, 460, 260); X.fill();
  X.beginPath(); X.moveTo(-110, -260); X.quadraticCurveTo(-110, -420, 0, -460); X.quadraticCurveTo(110, -420, 110, -260); X.closePath(); X.fill();
  X.fillRect(-4, -500, 8, 44);
  [-1, 1].forEach((s) => { X.fillRect(s * 270 - 26, -400, 52, 400); X.beginPath(); X.moveTo(s * 270 - 34, -400); X.lineTo(s * 270, -460); X.lineTo(s * 270 + 34, -400); X.closePath(); X.fill(); });
  // jendela menyala
  X.fillStyle = TEMA.aksen;
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    const wx = -180 + c * 105, wy = -220 + r * 100;
    X.globalAlpha = a * (0.75 + 0.25 * Math.sin(t * 2 + r * 2 + c));
    X.beginPath(); X.moveTo(wx, wy + 60); X.lineTo(wx, wy + 18); X.quadraticCurveTo(wx + 25, wy - 10, wx + 50, wy + 18); X.lineTo(wx + 50, wy + 60); X.closePath(); X.fill();
  }
  X.globalAlpha = a;
  X.save(); X.globalCompositeOperation = terangKah(bg) ? 'source-over' : 'lighter'; cahaya(0, -160, 520, TEMA.aksen, 0.35); X.restore();
  X.restore();
}

/* ---------------- adegan ---------------- */
function alfaElemen(e, lt, dur) {
  const m = e.mulai ?? 0, d = e.masuk_durasi ?? 0.35;
  if (lt < m) return 0;
  let a = e.masuk === 'tidak' ? 1 : klem((lt - m) / d);
  if (e.selesai != null) a *= klem((e.selesai - lt) / 0.25);
  return EASE.keluar(a) * (e.alfa ?? 1);
}
function gambarAdegan(it, lt, t) {
  const sc = SPEC.adegan[it.i];
  const bg = gambarLatar(sc, lt, it.dur);
  X.save();
  if (sc.kamera) {
    const [z0, z1] = sc.kamera.zoom || [1, 1];
    const z = lerp(z0, z1, EASE.halus(klem(lt / it.dur)));
    const [fx, fy] = sc.kamera.fokus || [W / 2, H / 2];
    X.translate(fx, fy); X.scale(z, z); X.translate(-fx, -fy);
  }
  gambarDebu(sc, t, bg);
  (sc.elemen || []).forEach((e) => {
    const a = alfaElemen(e, lt, it.dur);
    if (a <= 0) return;
    X.save();
    if (e.masuk === 'naik') X.translate(0, (1 - klem((lt - (e.mulai ?? 0)) / (e.masuk_durasi ?? 0.35))) * 40);
    X.globalAlpha = a;
    switch (e.tipe) {
      case 'teks': teks(e, lt, it, bg, a); break;
      case 'penghitung': penghitung(e, lt, bg, a); break;
      case 'garis': garisTanah(e, lt, bg, a); break;
      case 'tokoh': tokoh(e, lt, t, bg); break;
      case 'lentera': lentera(nilai(e, 'x', lt, 540), nilai(e, 'y', lt, 900), nilai(e, 'skala', lt, 1), nyalaNilai(e, lt), t, warna(e.warna, terangKah(bg) ? TEMA.tinta : TEMA.terang), Math.sin(t * 2.2) * (e.ayun ?? 0.05)); break;
      case 'deret_lentera': deretLentera(e, lt, t, bg, a); break;
      case 'koin': koin(e, lt, t, bg, a); break;
      case 'kubur': kubur(e, lt, t, bg, a); break;
      case 'timbangan': timbangan(e, lt, t, bg, a); break;
      case 'jembatan': jembatan(e, lt, t, bg, a); break;
      case 'daftar': daftar(e, lt, t, bg, a); break;
      case 'permata': permata(nilai(e, 'x', lt, 540), nilai(e, 'y', lt, 860) + Math.sin(t * 1.5) * 8, nilai(e, 'skala', lt, 1.6), warna(e.warna, TEMA.aksen), nilaiPecah(e, lt), t, bg, 1); break;
      case 'deret_permata': deretPermata(e, lt, t, bg, a); break;
      case 'kitab': kitab(e, lt, t, bg, a); break;
      case 'matahari': matahari(e, lt, t, bg, a); break;
      case 'bisikan': bisikan(e, lt, t, bg, a); break;
      case 'makanan': makanan(e, lt, t, bg, a); break;
      case 'jam_pasir': jamPasir(e, lt, t, bg, a); break;
      case 'baju': baju(e, lt, t, bg, a); break;
      case 'kafan': kafan(e, lt, t, bg, a); break;
      case 'rumah': rumah(e, lt, t, bg, a); break;
      case 'bola': bola(nilai(e, 'x', lt, 540), nilai(e, 'y', lt, 900), e.r ?? 64, nilai(e, 'putar', lt, 0), t); break;
      case 'cahaya': {
        const k = e.nyala_mulai != null ? nyalaNilai(e, lt) : (e.kuat ?? 1);
        X.globalCompositeOperation = terangKah(bg) ? 'source-over' : 'lighter';
        cahaya(nilai(e, 'x', lt, 540), nilai(e, 'y', lt, 900), nilai(e, 'r', lt, 400), warna(e.warna, TEMA.aksen), k * a);
        break;
      }
      default:
        X.fillStyle = 'red'; X.font = '40px sans-serif'; X.fillText('tipe? ' + e.tipe, 540, 900);
    }
    X.restore();
  });
  X.restore();
  // tanda air
  if (SPEC.tanda_air) {
    X.save(); X.font = '300 30px Readex'; X.textAlign = 'center'; X.direction = 'ltr';
    X.fillStyle = rgba(terangKah(bg) ? TEMA.tinta : TEMA.terang, 0.35);
    X.fillText(SPEC.tanda_air, W / 2, H - 150); X.restore();
  }
}

function frame(t) {
  X.setTransform(SK, 0, 0, SK, 0, 0);
  let k = TL.findIndex((it) => t < it.mulai + it.dur);
  if (k < 0) k = TL.length - 1;
  const it = TL[k], lt = t - it.mulai;
  const sc = SPEC.adegan[it.i];
  const tr = sc.transisi ?? SPEC.transisi;
  const trd = 0.4;
  if (tr && k > 0 && lt < trd) {
    const prev = TL[k - 1];
    gambarAdegan(prev, prev.dur - 0.001 + lt, t);
    const p = EASE.halus(lt / trd);
    X.save();
    if (tr === 'geser') { X.beginPath(); X.rect(W * (1 - p), 0, W * p, H); X.clip(); }
    else X.globalAlpha = p;
    gambarAdegan(it, lt, t);
    X.restore();
    if (tr === 'geser') { X.fillStyle = TEMA.aksen; X.fillRect(W * (1 - p) - 6, 0, 6, H); }
  } else gambarAdegan(it, lt, t);
}

/* Waktu berbasis narasi: "k3" = saat kata ke-3 (mulai 0) diucapkan, "u" = akhir ucapan,
 * "akhir" = akhir adegan; boleh diberi selisih: "k3+0.2", "u-0.5". */
const LEWATI = new Set(['isi', 'narasi', 'tipe', 'pose', 'pose_ke', 'id', 'font', 'warna', 'latar', 'latar_ke', 'masuk', 'transisi']);
function selesaikanWaktu(sc, it) {
  const re = /^(k(\d+)|u|akhir)([+-]\d*\.?\d+)?$/;
  const f = (v) => {
    if (typeof v !== 'string') return v;
    const m = v.match(re); if (!m) return v;
    let dasar;
    if (m[2] != null) { const K = it.kata || []; dasar = K.length ? K[Math.min(K.length - 1, +m[2])].m : 0; }
    else dasar = m[1] === 'u' ? it.ucap : it.dur;
    return dasar + (m[3] ? parseFloat(m[3]) : 0);
  };
  const jalan = (o) => {
    if (Array.isArray(o)) o.forEach((v, i) => { if (v && typeof v === 'object') jalan(v); else o[i] = f(v); });
    else if (o && typeof o === 'object') Object.keys(o).forEach((k) => { if (LEWATI.has(k) || k === 'baris') return; const v = o[k]; if (v && typeof v === 'object') jalan(v); else o[k] = f(v); });
  };
  jalan(sc);
}

window.SETUP = async (spec, tl, opsi) => {
  SPEC = spec; TL = tl;
  TL.forEach((it) => selesaikanWaktu(SPEC.adegan[it.i], it));
  [W, H] = spec.ukuran || [1080, 1920];
  SK = (opsi && opsi.skala) || 1;
  TEMA = { ...TEMA_BAWAAN, ...(spec.tema || {}) };
  KANVAS.width = Math.round(W * SK); KANVAS.height = Math.round(H * SK);
  await Promise.all([
    document.fonts.load('700 60px Readex', 'ابت'), document.fonts.load('300 60px Readex', 'ابت'),
    document.fonts.load('700 60px Readex', 'abc'), document.fonts.load('700 60px Amiri', 'ابت'),
  ]);
  return true;
};
window.FRAME = (t) => { frame(t); return true; };
window.JPEG = (q) => KANVAS.toDataURL('image/jpeg', q ?? 0.92).split(',')[1];
