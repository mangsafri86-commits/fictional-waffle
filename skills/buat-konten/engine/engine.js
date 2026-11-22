/* Mesin animasi kartun edukasi — render SVG deterministik per waktu t.
 * API untuk render.js:
 *   SETUP(spec, timeline, opsi)  -> siapkan proyek
 *   FRAME(t)                     -> gambar frame pada detik t
 * Semua koordinat elemen di adegan.json memakai pecahan layar (0..1).
 */
(function () {
  'use strict';

  let W = 1080, H = 1920;
  const OUT = '#2b1b14';
  let SPEC = null, TL = [], OPS = {};

  /* ---------- utilitas ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const rnd = (s) => { const x = Math.sin(s * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); };
  const easeIO = (p) => (p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2);
  const easeOutBack = (p) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2); };
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const isAnim = (v) => Array.isArray(v) && v.length === 2 && typeof v[0] === 'number' && typeof v[1] === 'number';
  // nilai statis atau animasi [dari, ke]
  const val = (v, p, d) => (v === undefined || v === null ? d : isAnim(v) ? v[0] + (v[1] - v[0]) * easeIO(clamp(p, 0, 1)) : v);
  const f = (n) => Math.round(n * 10) / 10;

  function shade(hex, amt) {
    let h = String(hex).replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, k = Math.abs(amt);
    r = Math.round((t - r) * k + r); g = Math.round((t - g) * k + g); b = Math.round((t - b) * k + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  /* ---------- defs global ---------- */
  const DEFS = `
  <defs>
    <linearGradient id="kayu" x1="0" x2="1"><stop offset="0" stop-color="#7d461d"/><stop offset=".45" stop-color="#b9763b"/><stop offset="1" stop-color="#7d461d"/></linearGradient>
    <linearGradient id="logam" x1="0" x2="1"><stop offset="0" stop-color="#9aa2aa"/><stop offset=".35" stop-color="#eef1f4"/><stop offset=".6" stop-color="#c3c9cf"/><stop offset="1" stop-color="#8d959d"/></linearGradient>
    <linearGradient id="langit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7cc6ea"/><stop offset="1" stop-color="#d9f1fa"/></linearGradient>
    <linearGradient id="sains" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfeefa"/><stop offset="1" stop-color="#8fcbe8"/></linearGradient>
    <radialGradient id="vignet" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".28"/></radialGradient>
    <filter id="kabur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="kaburHalus"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>`;

  /* =========================================================
   * LATAR
   * ========================================================= */
  function latar(l, lt) {
    const o = typeof l === 'string' ? { nama: l } : (l || { nama: 'polos' });
    const n = o.nama || 'polos';
    let s = '';
    if (n === 'sekolah' || n === 'jalan') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="url(#langit)"/>`;
      s += `<ellipse cx="200" cy="820" rx="520" ry="230" fill="#5aa648"/><ellipse cx="900" cy="860" rx="560" ry="260" fill="#4b9a3d"/>`;
      if (n === 'sekolah') {
        // gedung sekolah
        s += `<rect x="-20" y="640" width="${W + 40}" height="700" fill="#f1e0c0" stroke="${OUT}" stroke-width="8"/>`;
        s += `<path d="M -60 660 L 120 520 L ${W - 120} 520 L ${W + 60} 660 Z" fill="#c4583a" stroke="${OUT}" stroke-width="8"/>`;
        for (let i = 0; i < 4; i++) {
          const x = 60 + i * 260;
          s += `<rect x="${x}" y="760" width="180" height="220" rx="8" fill="#8ccbe6" stroke="${OUT}" stroke-width="8"/>`;
          s += `<line x1="${x + 90}" y1="760" x2="${x + 90}" y2="980" stroke="${OUT}" stroke-width="6"/>`;
          s += `<line x1="${x}" y1="870" x2="${x + 180}" y2="870" stroke="${OUT}" stroke-width="6"/>`;
        }
        s += `<rect x="-20" y="1180" width="${W + 40}" height="160" fill="#b9573a" stroke="${OUT}" stroke-width="8"/>`;
        for (let i = 0; i < 12; i++) s += `<line x1="${i * 95}" y1="1180" x2="${i * 95}" y2="1340" stroke="#8e3f27" stroke-width="5"/>`;
      } else {
        for (let i = 0; i < 3; i++) {
          const x = -40 + i * 400;
          s += `<rect x="${x}" y="${720 + i * 30}" width="340" height="${620 - i * 30}" fill="${['#f0d9b5', '#e8c49a', '#f4e6c9'][i]}" stroke="${OUT}" stroke-width="8"/>`;
          s += `<rect x="${x + 70}" y="${860 + i * 30}" width="200" height="180" fill="#8ccbe6" stroke="${OUT}" stroke-width="7"/>`;
        }
      }
      s += `<rect x="${-W}" y="1340" width="${W * 3}" height="${H * 2}" fill="#d8b685"/>`;
      s += `<rect x="${-W}" y="1340" width="${W * 3}" height="30" fill="#c19c6a"/>`;
      if (o.pagar !== false && n === 'sekolah') {
        // pagar hijau di depan
        s += `<rect x="${-W}" y="1420" width="${W * 3}" height="34" fill="#2e8a4e" stroke="${OUT}" stroke-width="7"/>`;
        s += `<rect x="${-W}" y="1700" width="${W * 3}" height="34" fill="#2e8a4e" stroke="${OUT}" stroke-width="7"/>`;
        for (let x = 20 - 900; x < W + 900; x += 90) s += `<rect x="${x}" y="1420" width="22" height="${H}" fill="#2e8a4e" stroke="${OUT}" stroke-width="6"/>`;
      }
    } else if (n === 'warung') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="#c9673e"/>`;
      for (let y = 0; y < H; y += 70) for (let x = (y / 70) % 2 ? -60 : 0; x < W; x += 120) s += `<rect x="${x}" y="${y}" width="114" height="64" fill="#d27548" stroke="#a9512d" stroke-width="4"/>`;
      for (let i = 0; i < 9; i++) s += `<path d="M ${i * 130 - 20} 380 L ${i * 130 + 110} 380 L ${i * 130 + 110} 520 Q ${i * 130 + 45} 580 ${i * 130 - 20} 520 Z" fill="${i % 2 ? '#fff' : '#d8302f'}" stroke="${OUT}" stroke-width="6"/>`;
      s += `<rect x="${-W}" y="1360" width="${W * 3}" height="${H * 2}" fill="#8a5a33"/>`;
    } else if (n === 'dekat' || n === 'meja') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="#8a5631"/>`;
      for (let i = -14; i < 28; i++) s += `<rect x="${-W}" y="${i * 150}" width="${W * 3}" height="146" fill="${i % 2 ? '#93603a' : '#87552f'}"/><path d="M ${-W} ${i * 150 + 70} Q 300 ${i * 150 + 40} 600 ${i * 150 + 80} T ${W * 2} ${i * 150 + 60}" stroke="#6f4122" stroke-width="4" fill="none" opacity=".5"/>`;
    } else if (n === 'sains') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="url(#sains)"/>`;
      for (let x = 0; x <= W; x += 90) s += `<line x1="${x}" y1="0" x2="${x}" y2="${H}" stroke="#ffffff" stroke-opacity=".35" stroke-width="3"/>`;
      for (let y = 0; y <= H; y += 90) s += `<line x1="0" y1="${y}" x2="${W}" y2="${y}" stroke="#ffffff" stroke-opacity=".35" stroke-width="3"/>`;
    } else if (n === 'rumah') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="#f2e3c6"/>`;
      s += `<rect x="560" y="420" width="380" height="460" rx="12" fill="#a8dcf0" stroke="${OUT}" stroke-width="10"/><line x1="750" y1="420" x2="750" y2="880" stroke="${OUT}" stroke-width="8"/>`;
      s += `<rect x="${-W}" y="1300" width="${W * 3}" height="${H * 2}" fill="#c99a63"/>`;
      for (let x = 0; x < W; x += 180) s += `<line x1="${x}" y1="1300" x2="${x - 120}" y2="${H}" stroke="#a87b48" stroke-width="5"/>`;
    } else {
      // polos / warna bebas
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="${o.warna || (n.startsWith('#') ? n : '#f6e7c8')}"/>`;
    }
    return s;
  }

  /* =========================================================
   * KARAKTER
   * ========================================================= */
  const EKSPRESI = {
    netral:  { mata: 'titik',  alis: 'datar',    mulut: 'datar' },
    senyum:  { mata: 'titik',  alis: 'datar',    mulut: 'senyum' },
    senang:  { mata: 'senang', alis: 'naik',     mulut: 'tertawa' },
    kaget:   { mata: 'bulat',  alis: 'naik',     mulut: 'o' },
    heran:   { mata: 'bulat',  alis: 'miring',   mulut: 'datar' },
    bingung: { mata: 'titik',  alis: 'miring',   mulut: 'gelombang', keringat: true },
    sombong: { mata: 'sipit',  alis: 'marah',    mulut: 'seringai' },
    yakin:   { mata: 'sipit',  alis: 'datar',    mulut: 'senyum' },
    panik:   { mata: 'pejam',  alis: 'khawatir', mulut: 'gigi', keringat: true },
    pegal:   { mata: 'pejam',  alis: 'khawatir', mulut: 'gigi', keringat: true },
    sedih:   { mata: 'titik',  alis: 'khawatir', mulut: 'cemberut' },
    marah:   { mata: 'titik',  alis: 'marah',    mulut: 'cemberut' },
    mikir:   { mata: 'titik',  alis: 'miring',   mulut: 'seringai' },
  };

  function mata(tipe, x, kedip, sisi) {
    const y = -655;
    if (kedip && (tipe === 'titik' || tipe === 'bulat' || tipe === 'sipit'))
      return `<path d="M ${x - 26} ${y} L ${x + 26} ${y}" stroke="${OUT}" stroke-width="11" stroke-linecap="round"/>`;
    switch (tipe) {
      case 'bulat':
        return `<circle cx="${x}" cy="${y}" r="50" fill="#fff" stroke="${OUT}" stroke-width="8"/><circle cx="${x}" cy="${y + 6}" r="18" fill="${OUT}"/>`;
      case 'senang':
        return `<path d="M ${x - 32} ${y + 10} Q ${x} ${y - 40} ${x + 32} ${y + 10}" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round"/>`;
      case 'sipit':
        return `<path d="M ${x - 36} ${y - 6} L ${x + 36} ${y - 6}" stroke="${OUT}" stroke-width="11" stroke-linecap="round"/><path d="M ${x - 18} ${y - 4} A 18 16 0 0 0 ${x + 18} ${y - 4} Z" fill="${OUT}"/>`;
      case 'pejam':
        return sisi < 0
          ? `<path d="M ${x - 30} ${y - 26} L ${x + 22} ${y} L ${x - 30} ${y + 26}" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
          : `<path d="M ${x + 30} ${y - 26} L ${x - 22} ${y} L ${x + 30} ${y + 26}" stroke="${OUT}" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
      default:
        return `<ellipse cx="${x}" cy="${y}" rx="17" ry="25" fill="${OUT}"/>`;
    }
  }

  function alis(tipe, x, sisi) {
    const st = `stroke="${OUT}" stroke-width="12" stroke-linecap="round" fill="none"`;
    const inX = x - sisi * 38, outX = x + sisi * 38; // sisi -1 = kiri
    switch (tipe) {
      case 'naik': return `<path d="M ${outX} -748 Q ${x} -790 ${inX} -752" ${st}/>`;
      case 'khawatir': return `<path d="M ${outX} -735 L ${inX} -765" ${st}/>`;
      case 'marah': return `<path d="M ${outX} -758 L ${inX} -728" ${st}/>`;
      case 'miring': return sisi > 0 ? `<path d="M ${outX} -752 Q ${x} -800 ${inX} -760" ${st}/>` : `<path d="M ${outX} -735 L ${inX} -735" ${st}/>`;
      case 'tidak': return '';
      default: return `<path d="M ${outX} -738 L ${inX} -738" ${st}/>`;
    }
  }

  function mulut(tipe, buka) {
    if (buka !== null && buka !== undefined) {
      const ry = 5 + 34 * buka;
      return `<ellipse cx="0" cy="-562" rx="${f(30 + 10 * buka)}" ry="${f(ry)}" fill="#6e1f2b" stroke="${OUT}" stroke-width="8"/>` +
        (buka > 0.45 ? `<ellipse cx="0" cy="${f(-562 + ry * 0.5)}" rx="18" ry="${f(ry * 0.35)}" fill="#e8737f"/>` : '');
    }
    const st = `stroke="${OUT}" stroke-width="11" stroke-linecap="round" fill="none"`;
    switch (tipe) {
      case 'senyum': return `<path d="M -55 -578 Q 0 -522 55 -578" ${st}/>`;
      case 'tertawa': return `<path d="M -72 -588 L 72 -588 Q 64 -498 0 -498 Q -64 -498 -72 -588 Z" fill="#6e1f2b" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/><ellipse cx="0" cy="-522" rx="34" ry="18" fill="#e8737f"/>`;
      case 'o': return `<ellipse cx="0" cy="-556" rx="24" ry="30" fill="#6e1f2b" stroke="${OUT}" stroke-width="8"/>`;
      case 'gelombang': return `<path d="M -56 -560 q 14 -16 28 0 t 28 0 t 28 0 t 28 0" ${st}/>`;
      case 'gigi': return `<rect x="-62" y="-594" width="124" height="58" rx="16" fill="#fff" stroke="${OUT}" stroke-width="9"/><path d="M -62 -565 L 62 -565 M -31 -594 L -31 -536 M 0 -594 L 0 -536 M 31 -594 L 31 -536" stroke="${OUT}" stroke-width="5"/>`;
      case 'cemberut': return `<path d="M -50 -540 Q 0 -592 50 -540" ${st}/>`;
      case 'seringai': return `<path d="M -48 -566 Q 15 -548 58 -594" ${st}/>`;
      default: return `<path d="M -32 -562 L 32 -562" ${st}/>`;
    }
  }

  function lengan(sx, sy, hx, hy, tekuk, baju, kulit, extra) {
    const mx = (sx + hx) / 2, my = (sy + hy) / 2;
    const dx = hx - sx, dy = hy - sy, len = Math.hypot(dx, dy) || 1;
    const cx = mx + (-dy / len) * tekuk, cy = my + (dx / len) * tekuk;
    const d = `M ${f(sx)} ${f(sy)} Q ${f(cx)} ${f(cy)} ${f(hx)} ${f(hy)}`;
    return `<path d="${d}" stroke="${OUT}" stroke-width="66" fill="none" stroke-linecap="round"/>` +
      `<path d="${d}" stroke="${baju}" stroke-width="50" fill="none" stroke-linecap="round"/>` +
      (extra || '') +
      `<circle cx="${f(hx)}" cy="${f(hy)}" r="34" fill="${kulit}" stroke="${OUT}" stroke-width="8"/>`;
  }

  function karakter(def, o, lt, env) {
    const kulit = def.kulit || '#c8875a';
    const baju = def.baju || '#e8664a';
    const rambut = def.rambut || 'pendek';
    const wr = def.warnaRambut || (rambut === 'uban' ? '#dcdcdc' : '#1f1a24');
    const ek = Object.assign({}, EKSPRESI[o.ekspresi || 'netral'] || EKSPRESI.netral);
    ['mata', 'alis', 'mulut'].forEach((k) => { if (o[k]) ek[k] = o[k]; });
    const fase = rnd((def._idx || 1) * 7.3) * 10;
    let s = '';

    // bayangan
    s += `<ellipse cx="0" cy="6" rx="230" ry="34" fill="#000" opacity=".16"/>`;

    // lengan belakang (pose angkat/tunjuk di belakang badan bila perlu)
    const pose = o.pose || 'biasa';
    const L = [], R = [];
    const tangan = (arr, ...a) => arr.push(lengan(...a));
    const SL = [-178, -372], SR = [178, -372];
    switch (pose) {
      case 'tunjuk': {
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        const jari = `<rect x="265" y="-720" width="26" height="80" rx="13" fill="${kulit}" stroke="${OUT}" stroke-width="7"/>`;
        tangan(R, ...SR, 280, -640, -40, baju, kulit, jari);
        break;
      }
      case 'angkat':
        tangan(L, ...SL, -310, -480, -30, baju, kulit);
        tangan(R, ...SR, 310, -480, 30, baju, kulit);
        break;
      case 'pinggang':
        tangan(L, ...SL, -175, -175, -90, baju, kulit);
        tangan(R, ...SR, 175, -175, 90, baju, kulit);
        break;
      case 'pegang-hp': {
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        const hp = `<rect x="10" y="-470" width="110" height="185" rx="18" fill="#263042" stroke="${OUT}" stroke-width="8"/><rect x="24" y="-452" width="82" height="140" rx="8" fill="#8fd0f0"/>`;
        tangan(R, ...SR, 70, -300, -90, baju, kulit, hp);
        break;
      }
      case 'putar': {
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        const a = lt * 7;
        tangan(R, ...SR, 265 + Math.cos(a) * 45, -210 + Math.sin(a) * 30, -20, baju, kulit);
        break;
      }
      case 'dagu':
        tangan(L, ...SL, -150, -250, -60, baju, kulit);
        tangan(R, ...SR, 70, -470, -110, baju, kulit);
        break;
      case 'lambai': {
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        const a = Math.sin(lt * 10) * 30;
        tangan(R, ...SR, 290 + a, -640, -30, baju, kulit);
        break;
      }
      case 'dada':
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        tangan(R, ...SR, -10, -300, -80, baju, kulit);
        break;
      default:
        tangan(L, ...SL, -228, -130, 30, baju, kulit);
        tangan(R, ...SR, 228, -130, -30, baju, kulit);
    }

    // badan
    s += `<path d="M -172 -405 Q -205 -380 -208 -250 L -218 0 L 218 0 L 208 -250 Q 205 -380 172 -405 Q 0 -440 -172 -405 Z" fill="${baju}" stroke="${OUT}" stroke-width="9"/>`;
    s += `<path d="M -75 -430 L -4 -355 L -12 -432 Z M 75 -430 L 4 -355 L 12 -432 Z" fill="#fff" stroke="${OUT}" stroke-width="7" stroke-linejoin="round"/>`;
    if (def.kantong !== false) s += `<rect x="-160" y="-255" width="95" height="75" rx="8" fill="${shade(baju, -0.12)}" stroke="${OUT}" stroke-width="6"/>`;
    if (def.idcard) s += `<path d="M -40 -420 L 70 -300 M 40 -420 L 70 -300" stroke="#2b3a66" stroke-width="7"/><rect x="35" y="-310" width="72" height="115" rx="10" fill="#8fd0f0" stroke="${OUT}" stroke-width="7"/>`;
    if (def.celemek) s += `<path d="M -120 -330 L 120 -330 L 140 0 L -140 0 Z" fill="${def.celemek}" stroke="${OUT}" stroke-width="7"/>`;
    s += L.join('') + R.join('');

    // kepala
    const hy = -650;
    if (rambut === 'kuncir') s += `<circle cx="-215" cy="-760" r="70" fill="${wr}" stroke="${OUT}" stroke-width="9"/><circle cx="215" cy="-760" r="70" fill="${wr}" stroke="${OUT}" stroke-width="9"/>`;
    s += `<circle cx="-233" cy="-630" r="40" fill="${kulit}" stroke="${OUT}" stroke-width="9"/><circle cx="233" cy="-630" r="40" fill="${kulit}" stroke="${OUT}" stroke-width="9"/>`;
    s += `<circle cx="0" cy="${hy}" r="236" fill="${kulit}" stroke="${OUT}" stroke-width="10"/>`;
    // rambut
    if (rambut === 'pendek' || rambut === 'kuncir')
      s += `<path d="M -240 -640 Q -252 -905 0 -910 Q 252 -905 240 -640 Q 222 -728 150 -768 Q 70 -712 -30 -775 Q -150 -735 -240 -640 Z" fill="${wr}" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>`;
    else if (rambut === 'poni' || rambut === 'panjang')
      s += `<path d="M -252 ${rambut === 'panjang' ? -380 : -520} Q -282 -910 0 -915 Q 282 -910 252 ${rambut === 'panjang' ? -380 : -520} L 206 ${rambut === 'panjang' ? -380 : -520} Q 214 -705 140 -762 Q 0 -722 -140 -762 Q -214 -705 -206 ${rambut === 'panjang' ? -380 : -520} Z" fill="${wr}" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>`;
    else if (rambut === 'uban')
      s += `<ellipse cx="-212" cy="-690" rx="42" ry="80" fill="${wr}" stroke="${OUT}" stroke-width="8"/><ellipse cx="212" cy="-690" rx="42" ry="80" fill="${wr}" stroke="${OUT}" stroke-width="8"/><path d="M -190 -800 Q 0 -905 190 -800 Q 100 -850 0 -840 Q -100 -850 -190 -800 Z" fill="${wr}" stroke="${OUT}" stroke-width="8"/>`;
    else if (rambut === 'jilbab')
      s += `<path d="M -270 -600 Q -280 -930 0 -935 Q 280 -930 270 -600 L 300 -380 L -300 -380 Z" fill="${def.warnaJilbab || '#4c7bd1'}" stroke="${OUT}" stroke-width="9"/><circle cx="0" cy="-640" r="200" fill="${kulit}" stroke="${OUT}" stroke-width="8"/>`;

    // pipi
    s += `<ellipse cx="-135" cy="-575" rx="40" ry="23" fill="#f07f86" opacity=".5"/><ellipse cx="135" cy="-575" rx="40" ry="23" fill="#f07f86" opacity=".5"/>`;

    // wajah
    const kedip = ((lt + fase) % 3.4) < 0.12;
    s += mata(ek.mata, -88, kedip, -1) + mata(ek.mata, 88, kedip, 1);
    s += alis(ek.alis, -88, -1) + alis(ek.alis, 88, 1);
    let buka = null;
    if (o.bicara) {
      if (env && env.length) buka = clamp(env[Math.min(env.length - 1, Math.floor(lt * (OPS.fps || 30)))] || 0, 0, 1);
      else buka = clamp(0.5 + 0.5 * Math.sin(lt * 17 + fase) * Math.sin(lt * 5.3), 0, 1);
    }
    if (def.kumis) s += mulut(ek.mulut, buka) + `<path d="M -118 -600 Q -60 -640 0 -608 Q 60 -640 118 -600 Q 60 -612 0 -582 Q -60 -612 -118 -600 Z" fill="${def.kumis === true ? '#f2f2f2' : def.kumis}" stroke="${OUT}" stroke-width="7"/>`;
    else s += mulut(ek.mulut, buka);
    if (def.kacamata) s += `<circle cx="-88" cy="-655" r="62" fill="none" stroke="${OUT}" stroke-width="10"/><circle cx="88" cy="-655" r="62" fill="none" stroke="${OUT}" stroke-width="10"/><path d="M -26 -660 Q 0 -676 26 -660" stroke="${OUT}" stroke-width="9" fill="none"/>`;
    if (ek.keringat || o.keringat) {
      const dy = (lt * 40) % 40;
      s += `<path d="M 190 ${-840 + dy} Q 160 ${-790 + dy} 190 ${-772 + dy} Q 220 ${-790 + dy} 190 ${-840 + dy} Z" fill="#8fd3ff" stroke="${OUT}" stroke-width="6"/>`;
    }
    // topi
    if (def.topi === 'caping') s += `<ellipse cx="0" cy="-835" rx="335" ry="72" fill="#e6cf97" stroke="${OUT}" stroke-width="9"/><path d="M -175 -845 Q 0 -1000 175 -845 Z" fill="#ecd9a6" stroke="${OUT}" stroke-width="9"/><path d="M -168 -860 Q 0 -880 168 -860" stroke="#b28c4a" stroke-width="10" fill="none"/>`;
    else if (def.topi === 'peci') s += `<path d="M -175 -810 L -160 -905 Q 0 -935 160 -905 L 175 -810 Q 0 -840 -175 -810 Z" fill="#1d1d24" stroke="${OUT}" stroke-width="9"/>`;
    else if (def.topi === 'topi') s += `<path d="M -230 -760 Q -230 -950 0 -950 Q 230 -950 230 -760 Z" fill="${def.warnaTopi || '#d8302f'}" stroke="${OUT}" stroke-width="9"/><path d="M 150 -770 L 380 -760 Q 380 -720 150 -735 Z" fill="${shade(def.warnaTopi || '#d8302f', -0.2)}" stroke="${OUT}" stroke-width="9"/>`;
    return s;
  }

  /* =========================================================
   * PROPERTI
   * ========================================================= */
  function esBatu(cx, cy, sz, rot) {
    const h = sz / 2;
    return `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})"><rect x="${-h}" y="${-h}" width="${sz}" height="${sz}" rx="${sz * 0.16}" fill="#dff3fb" stroke="#7fb4cf" stroke-width="6"/><rect x="${-h + sz * 0.14}" y="${-h + sz * 0.14}" width="${sz * 0.72}" height="${sz * 0.72}" rx="${sz * 0.12}" fill="#f4fbfe" opacity=".8"/><path d="M ${-h * 0.5} ${-h * 0.55} L ${h * 0.1} ${-h * 0.55}" stroke="#fff" stroke-width="7" stroke-linecap="round"/><circle cx="${h * 0.3}" cy="${h * 0.25}" r="${sz * 0.05}" fill="#bfe3f2"/><circle cx="${-h * 0.2}" cy="${h * 0.35}" r="${sz * 0.04}" fill="#bfe3f2"/></g>`;
  }

  function serpih(cx, cy, r) {
    let s = `<g transform="translate(${f(cx)} ${f(cy)})" stroke="#fff" stroke-width="${f(r * 0.12)}" stroke-linecap="round">`;
    for (let k = 0; k < 3; k++) {
      const a = (k * 60 * Math.PI) / 180, x = Math.cos(a) * r, y = Math.sin(a) * r;
      s += `<line x1="${f(-x)}" y1="${f(-y)}" x2="${f(x)}" y2="${f(y)}"/>`;
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * 60 * Math.PI) / 180, bx = Math.cos(a) * r * 0.6, by = Math.sin(a) * r * 0.6;
      const a1 = a + 0.6, a2 = a - 0.6;
      s += `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(bx + Math.cos(a1) * r * 0.3)}" y2="${f(by + Math.sin(a1) * r * 0.3)}"/><line x1="${f(bx)}" y1="${f(by)}" x2="${f(bx + Math.cos(a2) * r * 0.3)}" y2="${f(by + Math.sin(a2) * r * 0.3)}"/>`;
    }
    return s + '</g>';
  }

  function ember(o, lt, p) {
    let s = `<ellipse cx="0" cy="10" rx="330" ry="40" fill="#000" opacity=".18"/>`;
    s += `<path d="M -350 -420 L 350 -420 L 290 0 L -290 0 Z" fill="url(#kayu)" stroke="${OUT}" stroke-width="9" stroke-linejoin="round"/>`;
    for (let i = -4; i <= 4; i++) s += `<line x1="${i * 76}" y1="-420" x2="${i * 63}" y2="0" stroke="#5e3214" stroke-width="5" opacity=".5"/>`;
    const pita = (y1, y2) => { const w1 = 350 - (60 * (y1 + 420)) / 420, w2 = 350 - (60 * (y2 + 420)) / 420; return `<path d="M ${-w1} ${y1} L ${w1} ${y1} L ${w2} ${y2} L ${-w2} ${y2} Z" fill="#9ca5ad" stroke="${OUT}" stroke-width="6"/>`; };
    s += pita(-360, -326) + pita(-100, -66);
    s += `<ellipse cx="0" cy="-420" rx="350" ry="76" fill="#5a3214" stroke="${OUT}" stroke-width="9"/>`;
    const air = val(o.air, p, 0);
    s += `<ellipse cx="0" cy="-414" rx="322" ry="64" fill="${air ? '#9ed4ee' : '#c6e8f6'}"/>`;
    const n = o.es === undefined ? 14 : val(o.es, p, 14);
    const cubes = [];
    for (let i = 0; i < Math.round(n); i++) {
      const a = rnd(i + 3) * Math.PI * 2, r = 0.55 + rnd(i + 11) * 0.42;
      cubes.push({ x: Math.cos(a) * 300 * r, y: -425 + Math.sin(a) * 52 * r, sz: 78 + rnd(i + 5) * 40, rot: rnd(i + 9) * 50 - 25 });
    }
    const tab = o.tabung !== false;
    cubes.filter((c) => c.y < -425).forEach((c) => { s += esBatu(c.x, c.y - 12, c.sz, c.rot); });
    if (air) s += `<ellipse cx="0" cy="-414" rx="322" ry="64" fill="#8fcbe8" opacity="${0.55 * air}"/>`;
    if (tab) {
      s += `<rect x="-118" y="-650" width="236" height="232" fill="url(#logam)" stroke="${OUT}" stroke-width="8"/>`;
      const beku = val(o.beku, p, 0);
      if (beku > 0) {
        s += `<rect x="-114" y="-646" width="228" height="226" fill="#fff" opacity="${0.6 * beku}"/>`;
        for (let i = 0; i < 6; i++) s += `<g opacity="${beku}">${serpih(-70 + (i % 3) * 70, -600 + Math.floor(i / 3) * 90, 26)}</g>`;
      }
      s += `<ellipse cx="0" cy="-650" rx="118" ry="30" fill="#dfe3e7" stroke="${OUT}" stroke-width="8"/>`;
      const ang = (o.putar ? lt * val(o.putar, p, 1) * 360 : 0) % 360;
      const ax = Math.cos((ang * Math.PI) / 180) * 120, ay = Math.sin((ang * Math.PI) / 180) * 30;
      s += `<path d="M 0 -662 L ${f(ax)} ${f(-662 + ay)}" stroke="${OUT}" stroke-width="30" stroke-linecap="round"/><path d="M 0 -662 L ${f(ax)} ${f(-662 + ay)}" stroke="#3a3f46" stroke-width="18" stroke-linecap="round"/>`;
      s += `<rect x="${f(ax - 18)}" y="${f(-742 + ay)}" width="36" height="84" rx="16" fill="#9a6a3a" stroke="${OUT}" stroke-width="7"/>`;
    }
    cubes.filter((c) => c.y >= -425).forEach((c) => { s += esBatu(c.x, c.y - 12, c.sz, c.rot); });
    if (o.garam) {
      const g = val(o.garam, p, 1) === true ? 1 : val(o.garam, p, 1);
      for (let i = 0; i < 70 * g; i++) {
        const a = rnd(i + 40) * Math.PI * 2, r = 0.3 + rnd(i + 90) * 0.7;
        s += `<rect x="${f(Math.cos(a) * 310 * r)}" y="${f(-440 + Math.sin(a) * 55 * r)}" width="9" height="9" fill="#fff" stroke="#9aa" stroke-width="2" transform="rotate(${f(rnd(i) * 90)} ${f(Math.cos(a) * 310 * r)} ${f(-440 + Math.sin(a) * 55 * r)})"/>`;
      }
    }
    return s;
  }

  function adonan(o, lt, p) {
    const beku = clamp(val(o.beku, p, 0), 0, 1);
    let s = '';
    if (o.es !== false) for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + 0.3; s += esBatu(Math.cos(a) * 430, Math.sin(a) * 230 + 20, 150, rnd(i) * 40 - 20); }
    s += `<ellipse cx="0" cy="0" rx="340" ry="160" fill="url(#logam)" stroke="${OUT}" stroke-width="10"/>`;
    s += `<ellipse cx="0" cy="10" rx="300" ry="132" fill="#f1e2c0" stroke="${OUT}" stroke-width="6"/>`;
    for (let k = 0; k < 3; k++) { const q = ((lt * 0.6 + k / 3) % 1); s += `<ellipse cx="20" cy="20" rx="${f(40 + q * 200)}" ry="${f(18 + q * 90)}" fill="none" stroke="#fff" stroke-width="6" opacity="${f((1 - q) * 0.7 * (1 - beku))}"/>`; }
    if (beku > 0) {
      s += `<g opacity="${beku}"><ellipse cx="0" cy="10" rx="300" ry="132" fill="#fbf4e2"/>`;
      for (let i = 0; i < 9; i++) { const x = -200 + rnd(i + 2) * 400, y = -60 + rnd(i + 7) * 130; s += `<path d="M ${f(x - 60)} ${f(y)} q 60 -40 120 0" stroke="#e6d6b0" stroke-width="10" fill="none" stroke-linecap="round"/>`; }
      s += `<ellipse cx="0" cy="10" rx="300" ry="132" fill="none" stroke="#fff" stroke-width="22" opacity=".8"/></g>`;
    }
    if (o.sendok) s += `<g transform="rotate(-25)"><ellipse cx="60" cy="-10" rx="70" ry="40" fill="url(#logam)" stroke="${OUT}" stroke-width="8"/><rect x="120" y="-24" width="360" height="30" rx="14" fill="#a06b3a" stroke="${OUT}" stroke-width="8"/></g>`;
    return s;
  }

  function termometer(o, lt, p) {
    const mn = o.min ?? -20, mx = o.max ?? 10, v = val(o.nilai, p, 0);
    const yv = (x) => 430 - ((x - mn) / (mx - mn)) * 930;
    let s = `<rect x="-95" y="-570" width="190" height="1090" rx="95" fill="#fff" stroke="${OUT}" stroke-width="10"/>`;
    s += `<rect x="-22" y="-520" width="44" height="1000" rx="22" fill="#edf0f2"/>`;
    for (let x = mn; x <= mx; x += 2) {
      const y = yv(x), major = x % 10 === 0;
      s += `<line x1="30" y1="${f(y)}" x2="${major ? 85 : 62}" y2="${f(y)}" stroke="${x === 0 ? '#d92b2b' : OUT}" stroke-width="${major ? 8 : 5}"/>`;
      if (major) s += `<text x="-150" y="${f(y + 26)}" font-size="88" text-anchor="end" fill="${x === 0 ? '#d92b2b' : OUT}" stroke="#fff" stroke-width="14" paint-order="stroke">${x < 0 ? '−' + Math.abs(x) : x}</text>`;
    }
    s += `<rect x="-22" y="${f(yv(v))}" width="44" height="${f(560 - yv(v))}" rx="20" fill="#e0393e"/>`;
    s += `<circle cx="0" cy="560" r="110" fill="#e0393e" stroke="${OUT}" stroke-width="10"/><circle cx="-35" cy="525" r="26" fill="#fff" opacity=".5"/>`;
    if (o.label !== false) {
      const t = `${v < -0.05 ? '−' : ''}${Math.abs(Math.round(v))}°C`;
      s += `<g transform="translate(150 ${f(yv(v))})"><path d="M 0 0 L 50 -55 L 360 -55 Q 390 -55 390 -25 L 390 25 Q 390 55 360 55 L 50 55 Z" fill="${v < 0 ? '#3d8bd9' : '#e0393e'}" stroke="${OUT}" stroke-width="9"/><text x="220" y="32" font-size="92" text-anchor="middle" fill="#fff">${t}</text></g>`;
    }
    return s;
  }

  function jam(o, lt) {
    const k = o.kecepatan ?? 0.5;
    let s = `<circle cx="0" cy="0" r="250" fill="#fff" stroke="#b9262c" stroke-width="34"/><circle cx="0" cy="0" r="268" fill="none" stroke="${OUT}" stroke-width="9"/>`;
    for (let i = 1; i <= 12; i++) { const a = (i / 12) * Math.PI * 2 - Math.PI / 2; s += `<text x="${f(Math.cos(a) * 180)}" y="${f(Math.sin(a) * 180 + 26)}" text-anchor="middle" font-size="74" fill="${OUT}">${i}</text>`; }
    const m = lt * k * 360, h = 300 + m / 12;
    s += `<line x1="0" y1="0" x2="0" y2="-120" stroke="${OUT}" stroke-width="20" stroke-linecap="round" transform="rotate(${f(h)})"/>`;
    s += `<line x1="0" y1="0" x2="0" y2="-185" stroke="${OUT}" stroke-width="13" stroke-linecap="round" transform="rotate(${f(m)})"/>`;
    s += `<circle r="22" fill="#b9262c" stroke="${OUT}" stroke-width="6"/>`;
    return s;
  }

  function ponsel(o, lt, p) {
    let s = `<rect x="-210" y="-380" width="420" height="760" rx="52" fill="#1d2230" stroke="${OUT}" stroke-width="10"/><rect x="-180" y="-330" width="360" height="650" rx="22" fill="#2b3346"/>`;
    s += `<text x="0" y="-262" font-size="40" text-anchor="middle" fill="#fff" letter-spacing="2">${esc(o.judul || 'PENGELUARAN')}</text>`;
    if ((o.mode || 'daftar') === 'kalkulator') {
      const keys = ['7', '8', '9', '÷', '4', '5', '6', '×', '1', '2', '3', '−', '0', '.', '=', '+'];
      keys.forEach((k, i) => { const x = -150 + (i % 4) * 78, y = -130 + Math.floor(i / 4) * 100; const op = i % 4 === 3; s += `<rect x="${x}" y="${y}" width="66" height="80" rx="14" fill="${op ? '#f39a1d' : '#1a1f2b'}"/><text x="${x + 33}" y="${y + 56}" text-anchor="middle" font-size="44" fill="#fff">${k}</text>`; });
      s += `<text x="160" y="-170" text-anchor="end" font-size="64" fill="#fff">${esc(o.angka || '0')}</text>`;
    } else {
      (o.baris || []).forEach((b, i) => {
        const [kiri, kanan] = String(b).split('|');
        const y = -190 + i * 92;
        if (o.sorot === i || (Array.isArray(o.sorot) && o.sorot.includes(i))) s += `<rect x="-168" y="${y - 58}" width="336" height="80" rx="14" fill="#d8303f" opacity="${0.6 + 0.4 * Math.abs(Math.sin(lt * 6))}"/>`;
        const fz = Math.min(38, Math.floor(560 / Math.max(1, (kiri || '').length + (kanan || '').length + 2)));
        s += `<text x="-150" y="${y}" font-size="${fz}" fill="#fff">${esc(kiri || '')}</text><text x="150" y="${y}" font-size="${fz}" text-anchor="end" fill="#ffd84a">${esc(kanan || '')}</text>`;
      });
    }
    return s;
  }

  function gerobak(o) {
    let s = `<ellipse cx="0" cy="10" rx="400" ry="40" fill="#000" opacity=".18"/>`;
    s += `<rect x="-300" y="-740" width="600" height="300" fill="#cfeaf6" opacity=".55" stroke="${OUT}" stroke-width="9"/>`;
    s += `<rect x="-360" y="-450" width="720" height="330" rx="16" fill="${o.warna || '#2f8f5b'}" stroke="${OUT}" stroke-width="10"/>`;
    s += `<rect x="-320" y="-425" width="640" height="135" rx="12" fill="#fff" stroke="${OUT}" stroke-width="8"/>`;
    s += `<text x="0" y="-322" text-anchor="middle" font-size="104" fill="#d8302f" stroke="${OUT}" stroke-width="6" paint-order="stroke">${esc(o.tulisan || 'ES PUTER')}</text>`;
    s += `<rect x="-320" y="-260" width="640" height="18" fill="#f2c230"/>`;
    for (const x of [-230, 230]) s += `<circle cx="${x}" cy="-70" r="82" fill="#f2a51a" stroke="${OUT}" stroke-width="10"/><circle cx="${x}" cy="-70" r="26" fill="${OUT}"/>`;
    return s;
  }

  function wadah(o, jenis) {
    if (jenis === 'kotak') {
      return `<path d="M -150 -300 L 150 -300 L 150 0 L -150 0 Z" fill="${o.warna || '#eef2f7'}" stroke="${OUT}" stroke-width="9"/><path d="M -150 -300 L -100 -350 L 200 -350 L 150 -300 Z" fill="${shade(o.warna || '#eef2f7', 0.3)}" stroke="${OUT}" stroke-width="9"/><path d="M 150 -300 L 200 -350 L 200 -50 L 150 0 Z" fill="${shade(o.warna || '#eef2f7', -0.15)}" stroke="${OUT}" stroke-width="9"/><rect x="-115" y="-210" width="230" height="90" fill="#fff" stroke="#2b5bb5" stroke-width="7"/><text x="0" y="-145" text-anchor="middle" font-size="62" fill="#2b5bb5">${esc(o.tulisan || 'GULA')}</text>`;
    }
    const w = o.warna || '#c8262c';
    return `<path d="M -120 -280 Q 0 -420 120 -280" stroke="${OUT}" stroke-width="14" fill="none"/><path d="M -150 -280 L 150 -280 L 118 0 L -118 0 Z" fill="${w}" stroke="${OUT}" stroke-width="9"/><ellipse cx="0" cy="-280" rx="150" ry="28" fill="${shade(w, -0.3)}" stroke="${OUT}" stroke-width="8"/>${o.isi !== false ? '<ellipse cx="0" cy="-284" rx="128" ry="20" fill="#fafafa"/>' : ''}<rect x="-95" y="-190" width="190" height="80" rx="8" fill="#fff" stroke="${OUT}" stroke-width="6"/><text x="0" y="-131" text-anchor="middle" font-size="54" fill="${w}">${esc(o.tulisan || 'GARAM')}</text>`;
  }

  function kartu(o) {
    const baris = String(o.isi || '').split('\n');
    const fs = o.ukuran || 92, lebar = o.lebar || 900;
    const tinggi = baris.length * fs * 1.12 + (o.sub ? fs * 0.75 : 0) + 90;
    let s = `<rect x="${-lebar / 2 + 14}" y="${-tinggi / 2 + 16}" width="${lebar}" height="${tinggi}" rx="40" fill="${OUT}" opacity=".9"/>`;
    s += `<rect x="${-lebar / 2}" y="${-tinggi / 2}" width="${lebar}" height="${tinggi}" rx="40" fill="${o.warna || '#fff'}" stroke="${OUT}" stroke-width="10"/>`;
    let y = -tinggi / 2 + 45 + fs * 0.85;
    baris.forEach((b) => { s += `<text x="0" y="${f(y)}" text-anchor="middle" font-size="${fs}" fill="${o.warnaTeks || OUT}">${esc(b)}</text>`; y += fs * 1.12; });
    if (o.sub) s += `<text x="0" y="${f(y - fs * 0.25)}" text-anchor="middle" font-size="${f(fs * 0.55)}" fill="#6a5a50">${esc(o.sub)}</text>`;
    return s;
  }

  function prop(o, lt, p) {
    switch (o.nama) {
      case 'ember': case 'ember-es': return ember(o, lt, p);
      case 'adonan': return adonan(o, lt, p);
      case 'termometer': return termometer(o, lt, p);
      case 'jam': return jam(o, lt, p);
      case 'ponsel': return ponsel(o, lt, p);
      case 'gerobak': return gerobak(o, lt, p);
      case 'ember-garam': case 'wadah': return wadah(o, 'ember');
      case 'kotak': return wadah(o, 'kotak');
      case 'kartu': return kartu(o);
      case 'es-batu': return esBatu(0, 0, o.ukuran || 300, Math.sin(lt * 2) * 6);
      case 'tanya': case 'seru':
        return `<text x="0" y="0" text-anchor="middle" font-size="${o.ukuran || 420}" fill="${o.warna || '#ffd84a'}" stroke="${OUT}" stroke-width="16" paint-order="stroke" transform="rotate(${f(Math.sin(lt * 4) * 8)})">${o.nama === 'tanya' ? '?' : '!'}</text>`;
      case 'panah': {
        const pj = o.panjang || 320;
        return `<g transform="rotate(${val(o.sudut, p, 0)})"><path d="M 0 -32 L ${pj - 90} -32 L ${pj - 90} -80 L ${pj} 0 L ${pj - 90} 80 L ${pj - 90} 32 L 0 32 Z" fill="${o.warna || '#ffd84a'}" stroke="${OUT}" stroke-width="10" stroke-linejoin="round"/></g>`;
      }
      case 'uang':
        return `<rect x="-200" y="-100" width="400" height="200" rx="18" fill="#7cc46a" stroke="${OUT}" stroke-width="9"/><circle r="60" fill="#a6dd93" stroke="${OUT}" stroke-width="6"/><text y="24" text-anchor="middle" font-size="64" fill="${OUT}">${esc(o.tulisan || 'Rp')}</text>`;
      default:
        return `<text text-anchor="middle" font-size="60" fill="red">prop? ${esc(o.nama)}</text>`;
    }
  }

  /* =========================================================
   * EFEK
   * ========================================================= */
  function efek(o, lt, p) {
    const n = o.nama;
    let s = '';
    if (n === 'tabur') {
      const lebar = o.lebar || 300, tinggi = o.tinggi || 520, jml = o.jumlah || 55;
      for (let i = 0; i < jml; i++) {
        const sp = 600 + rnd(i + 1) * 500, off = rnd(i + 2) * tinggi;
        const y = (lt * sp + off) % tinggi, x = (rnd(i + 3) - 0.5) * lebar * (0.4 + y / tinggi);
        const z = 8 + rnd(i + 4) * 10;
        s += `<rect x="${f(x)}" y="${f(y)}" width="${f(z)}" height="${f(z)}" fill="${o.warna || '#fff'}" stroke="#8a9aa3" stroke-width="2" transform="rotate(${f(lt * 200 + i * 40)} ${f(x + z / 2)} ${f(y + z / 2)})"/>`;
      }
    } else if (n === 'uap') {
      const lebar = o.lebar || 500;
      for (let i = 0; i < 10; i++) {
        const q = (lt * 0.35 + rnd(i + 1)) % 1;
        s += `<circle cx="${f((rnd(i + 5) - 0.5) * lebar + Math.sin(lt + i) * 30)}" cy="${f(-q * 420)}" r="${f(60 + rnd(i + 8) * 70 + q * 60)}" fill="#fff" opacity="${f(Math.sin(q * Math.PI) * 0.45)}" filter="url(#kabur)"/>`;
      }
    } else if (n === 'salju') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="#bfe6fa" opacity=".18"/>`;
      for (let i = 0; i < (o.jumlah || 26); i++) {
        const x = rnd(i + 1) * W - o._x, y = ((rnd(i + 2) * H + lt * (40 + rnd(i + 3) * 60)) % H) - o._y;
        s += `<g opacity="${f(0.5 + rnd(i + 4) * 0.4)}" transform="rotate(${f(lt * 20 + i * 15)} ${f(x)} ${f(y)})">${serpih(x, y, 30 + rnd(i + 5) * 50)}</g>`;
      }
    } else if (n === 'kilau') {
      const lebar = o.lebar || 500;
      for (let i = 0; i < 6; i++) {
        const q = (lt * 1.3 + rnd(i)) % 1, z = Math.sin(q * Math.PI) * (30 + rnd(i + 3) * 30);
        const x = (rnd(i + 1) - 0.5) * lebar, y = (rnd(i + 2) - 0.5) * lebar * 0.7;
        s += `<path d="M ${f(x)} ${f(y - z)} Q ${f(x)} ${f(y)} ${f(x + z)} ${f(y)} Q ${f(x)} ${f(y)} ${f(x)} ${f(y + z)} Q ${f(x)} ${f(y)} ${f(x - z)} ${f(y)} Q ${f(x)} ${f(y)} ${f(x)} ${f(y - z)} Z" fill="${o.warna || '#fff6b0'}"/>`;
      }
    } else if (n === 'garis-cepat') {
      for (let i = 0; i < 36; i++) {
        const a = (i / 36) * Math.PI * 2 + rnd(i) * 0.1, r1 = 650 + rnd(i + Math.floor(lt * 12)) * 200;
        s += `<line x1="${f(Math.cos(a) * r1)}" y1="${f(Math.sin(a) * r1 * 1.6)}" x2="${f(Math.cos(a) * 1600)}" y2="${f(Math.sin(a) * 2600)}" stroke="${o.warna || OUT}" stroke-width="${f(6 + rnd(i + 2) * 10)}" opacity=".55"/>`;
      }
    } else if (n === 'tetes') {
      for (let i = 0; i < (o.jumlah || 6); i++) {
        const q = (lt * 0.9 + rnd(i)) % 1, x = (rnd(i + 1) - 0.5) * (o.lebar || 200);
        s += `<path d="M ${f(x)} ${f(q * 300 - 30)} Q ${f(x - 16)} ${f(q * 300)} ${f(x)} ${f(q * 300 + 10)} Q ${f(x + 16)} ${f(q * 300)} ${f(x)} ${f(q * 300 - 30)} Z" fill="#8fd3ff" stroke="${OUT}" stroke-width="4" opacity="${f(1 - q)}"/>`;
      }
    } else if (n === 'kilat') {
      s += `<rect x="${-W}" y="${-H}" width="${W * 3}" height="${H * 3}" fill="#fff" opacity="${f(Math.max(0, 1 - lt * 4) * 0.9)}"/>`;
    }
    return s;
  }

  /* =========================================================
   * SUBTITLE
   * ========================================================= */
  function potongSubtitle(narasi, durUcap, maxKata) {
    const kata = String(narasi || '').trim().split(/\s+/).filter(Boolean);
    if (!kata.length) return [];
    const grup = [];
    let cur = [];
    for (const k of kata) {
      cur.push(k);
      const panjang = cur.join(' ').replace(/\*/g, '').length;
      if (cur.length >= maxKata || panjang >= 13 || /[.,!?;:]$/.test(k)) { grup.push(cur); cur = []; }
    }
    if (cur.length) grup.push(cur);
    const bobot = grup.map((g) => g.join(' ').replace(/\*/g, '').length + 4 + (/[.,!?]$/.test(g[g.length - 1]) ? 4 : 0));
    const tot = bobot.reduce((a, b) => a + b, 0);
    let t = 0;
    return grup.map((g, i) => { const d = (bobot[i] / tot) * durUcap; const r = { t0: t, t1: t + d, kata: g }; t += d; return r; });
  }

  function subtitle(sc, lt) {
    const gaya = Object.assign({ y: 0.8, ukuran: 92 }, SPEC.subtitle || {});
    if (gaya.tampil === false || sc._subs === undefined) return '';
    const c = sc._subs.find((x) => lt >= x.t0 && lt < x.t1);
    if (!c) return '';
    const pop = easeOutBack(clamp((lt - c.t0) / 0.12, 0, 1));
    const sk = 0.75 + 0.25 * pop;
    const tspans = c.kata.map((k) => {
      const hl = /^\*.*\*[.,!?]*$/.test(k);
      const bersih = k.replace(/\*/g, '').replace(/[.,;:]$/, '');
      return `<tspan fill="${hl ? (gaya.warnaSorot || '#ffd84a') : (gaya.warna || '#fff')}">${esc(bersih)}</tspan>`;
    }).join(' ');
    const panjang = c.kata.join(' ').replace(/\*/g, '').length;
    const fs = Math.min(gaya.ukuran, Math.floor((W * 0.88) / (panjang * 0.56)));
    return `<g transform="translate(${W / 2} ${H * gaya.y}) scale(${f(sk * 100) / 100})"><text x="0" y="0" text-anchor="middle" font-size="${fs}" stroke="#111" stroke-width="${fs * 0.2}" stroke-linejoin="round" paint-order="stroke">${tspans}</text></g>`;
  }

  /* =========================================================
   * ELEMEN & ADEGAN
   * ========================================================= */
  function elemen(e, sc, lt, dur, idx) {
    const t0 = e.mulai || 0, t1 = e.selesai ?? dur;
    if (lt < t0 || lt > t1 + 0.0001) return '';
    const el = lt - t0, p = clamp(el / Math.max(0.01, e.durasi_gerak || ((e.selesai ?? dur) - t0)), 0, 1);
    let x = val(e.x, p, 0.5) * W, y = val(e.y, p, 0.9) * H;
    let sk = val(e.skala, p, 1), op = val(e.opasitas, p, 1), rot = val(e.putar_sudut, p, 0);
    const masuk = e.masuk, md = e.durasi_masuk || 0.35;
    if (masuk && el < md) {
      const q = el / md;
      if (masuk === 'pop') sk *= Math.max(0, easeOutBack(q));
      else if (masuk === 'kiri') x -= (1 - easeIO(q)) * W;
      else if (masuk === 'kanan') x += (1 - easeIO(q)) * W;
      else if (masuk === 'bawah') y += (1 - easeIO(q)) * H * 0.6;
      else if (masuk === 'atas') y -= (1 - easeIO(q)) * H * 0.6;
      else if (masuk === 'fade') op *= q;
    }
    if (e.keluar && t1 - lt < md && e.selesai !== undefined) {
      const q = (t1 - lt) / md;
      if (e.keluar === 'fade') op *= q; else if (e.keluar === 'pop') sk *= q;
      else if (e.keluar === 'kiri') x -= (1 - q) * W; else if (e.keluar === 'kanan') x += (1 - q) * W;
    }
    if (e.lompat) y -= Math.abs(Math.sin(el * 9)) * 40 * e.lompat;
    if (e.goyang) rot += Math.sin(el * 22) * 4 * e.goyang;
    let isi = '';
    const hadap = e.hadap === -1 || e.hadap === 'kiri' ? -1 : 1;
    if (e.tipe === 'karakter') {
      const def = Object.assign({}, (SPEC.karakter || {})[e.id] || {});
      def._idx = Object.keys(SPEC.karakter || {}).indexOf(e.id) + 1;
      y += Math.sin(el * 2.3 + def._idx) * 6;
      isi = karakter(def, e, el, e.bicara ? sc._env : null);
    } else if (e.tipe === 'prop') isi = prop(e, el, p);
    else if (e.tipe === 'efek') { e._x = x; e._y = y; isi = efek(e, el, p); }
    else if (e.tipe === 'teks') {
      const fs = e.ukuran || 110;
      isi = String(e.isi || '').split('\n').map((b, i) => `<text x="0" y="${i * fs * 1.1}" text-anchor="middle" font-size="${fs}" fill="${e.warna || '#fff'}" stroke="${e.garis || '#111'}" stroke-width="${fs * 0.2}" stroke-linejoin="round" paint-order="stroke">${esc(b)}</text>`).join('');
    } else if (e.tipe === 'gambar') {
      const w = e.lebar || 600, h = e.tinggi || w;
      isi = `<image href="${esc(e._src || e.src)}" x="${-w / 2}" y="${-h}" width="${w}" height="${h}" preserveAspectRatio="xMidYMax meet"/>`;
    }
    return `<g opacity="${f(op * 100) / 100}" transform="translate(${f(x)} ${f(y)}) rotate(${f(rot)}) scale(${f(sk * hadap * 1000) / 1000} ${f(sk * 1000) / 1000})">${isi}</g>`;
  }

  function adegan(sc, lt, dur) {
    const p = clamp(lt / dur, 0, 1);
    const k = sc.kamera || {};
    const z = val(k.zoom, p, 1), fx = val(k.fx, p, 0.5) * W, fy = val(k.fy, p, 0.5) * H;
    const g = k.goyang ? Math.sin(lt * 47) * 12 * k.goyang : 0, g2 = k.goyang ? Math.cos(lt * 39) * 10 * k.goyang : 0;
    let s = `<g transform="translate(${f(W / 2 + g)} ${f(H / 2 + g2)}) scale(${f(z * 1000) / 1000}) translate(${f(-fx)} ${f(-fy)})">`;
    s += latar(sc.latar || SPEC.latar || 'polos', lt);
    (sc.elemen || []).forEach((e, i) => { s += elemen(e, sc, lt, dur, i); });
    s += '</g>';
    if (SPEC.vignet !== false) s += `<rect width="${W}" height="${H}" fill="url(#vignet)"/>`;
    if (sc.judul_layar) {
      const fs = sc.ukuran_judul || 104;
      const tinggi = String(sc.judul_layar).split('\n').length;
      s += `<g transform="translate(${W / 2} ${H * 0.13})">` + String(sc.judul_layar).split('\n').map((b, i) =>
        `<text x="0" y="${i * fs * 1.08}" text-anchor="middle" font-size="${fs}" fill="#ffd84a" stroke="#111" stroke-width="${fs * 0.22}" stroke-linejoin="round" paint-order="stroke">${esc(b)}</text>`).join('') + '</g>';
      void tinggi;
    }
    s += subtitle(sc, lt);
    const tr = sc.transisi;
    if (tr && lt < 0.3) {
      const q = 1 - lt / 0.3;
      s += `<rect width="${W}" height="${H}" fill="${tr === 'putih' ? '#fff' : '#000'}" opacity="${f(q * 100) / 100}"/>`;
    }
    return s;
  }

  /* =========================================================
   * API
   * ========================================================= */
  window.SETUP = function (spec, timeline, opsi) {
    SPEC = spec; TL = timeline; OPS = opsi || {};
    if (spec.ukuran) { W = spec.ukuran[0]; H = spec.ukuran[1]; }
    document.getElementById('panggung').setAttribute('viewBox', `0 0 ${W} ${H}`);
    const maxKata = (spec.subtitle && spec.subtitle.kata_per_potong) || 2;
    TL.forEach((it) => {
      const sc = spec.adegan[it.i];
      sc._subs = potongSubtitle(sc.narasi, it.ucap, maxKata);
      sc._env = it.env || null;
    });
    return document.fonts ? document.fonts.ready.then(() => true) : true;
  };

  window.FRAME = function (t) {
    let it = TL[TL.length - 1];
    for (const x of TL) if (t >= x.mulai && t < x.mulai + x.dur) { it = x; break; }
    const sc = SPEC.adegan[it.i];
    document.getElementById('panggung').innerHTML = DEFS + adegan(sc, t - it.mulai, it.dur);
    return it.i;
  };
})();
