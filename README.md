# konten-animasi — Plugin Claude Code

Pabrik konten **video animasi edukasi vertikal** (TikTok / Reels / Shorts) bergaya *"Kenapa…?"*.

- **Claude**: ide konten, cerita & narasi dengan struktur viral 7 babak, storyboard, grafik kartun, render video MP4 1080×1920.
- **Kamu**: mengisi suara. Durasi adegan, subtitle kata per kata, dan gerak mulut karakter otomatis mengikuti rekamanmu.

## Pasang

Butuh: Claude Code, Node.js 18+, ffmpeg, Python 3, Playwright + Chromium.

```bash
npm install -g playwright && npx playwright install chromium
```

Dari GitHub (setelah folder ini di-push ke repo kamu):

```bash
claude plugin marketplace add <username>/<nama-repo>
claude plugin install konten-animasi@konten-animasi-market
```

Atau dari folder lokal:

```bash
claude plugin marketplace add /path/ke/konten-animasi
claude plugin install konten-animasi@konten-animasi-market
```

## Pakai

| Perintah | Fungsi |
|---|---|
| `/konten-animasi:ide pedagang kaki lima` | 5–8 ide "Kenapa…?" + skor hook |
| `/konten-animasi:naskah Kenapa tukang es puter menabur garam?` | cerita, narasi, storyboard, preview, naskah rekaman |
| `/konten-animasi:render konten/es-puter rekaman.m4a` | potong suara + render final |

Atau cukup minta dengan bahasa biasa: *"Buatkan konten animasi tentang kenapa kelapa muda dipotong miring"*. Skill `buat-konten` akan berjalan fase demi fase dan meminta persetujuanmu di tiap tahap.

### Merekam suara
1. Claude membuat `naskah-rekaman.md` berisi tabel ID adegan dan kalimatnya.
2. Rekam **per adegan** (`suara/s01.m4a`, `suara/s02.m4a`, …) **atau** satu file panjang dengan jeda ±1 detik antar kalimat. Claude yang memotongnya.
3. Minta Claude merender final.

## Struktur

```
.claude-plugin/          plugin.json, marketplace.json, icon.png
commands/                /ide, /naskah, /render
skills/buat-konten/
  SKILL.md               alur kerja 6 fase
  references/            struktur-viral.md, format-adegan.md
  engine/                mesin animasi SVG (engine.js) + font Baloo 2
  scripts/render.js      render video / preview / cek / naskah rekaman
  scripts/potong_suara.py
  contoh/es-puter/       contoh proyek 21 adegan
```

Uji cepat:

```bash
node skills/buat-konten/scripts/render.js skills/buat-konten/contoh/es-puter --cek
```

## Skill kedua: `hikmah-minimalis` (konten Arab / Timur Tengah)

Video pendek bergaya minimalis simbolik: teks Arab kinetik kanan-ke-kiri yang sinkron dengan narasi kata demi kata, stickman, lentera, dan ikon metafora. Cocok untuk maqalah kitab seperti *Nashaihul 'Ibad*.

```bash
node skills/hikmah-minimalis/scripts/render.js konten/zulumat-khams --cek        # lembar cek
python3 skills/hikmah-minimalis/scripts/suara_elevenlabs.py konten/zulumat-khams  # narasi ElevenLabs
node skills/hikmah-minimalis/scripts/render.js konten/zulumat-khams              # video final
```

Contoh: `konten/zulumat-khams/` («الظلمات خمس», ±51 dtk). Dokumentasi lengkap ada di `skills/hikmah-minimalis/SKILL.md`.

## Lisensi aset
Font **Baloo 2** © Ek Type, **Readex Pro** © The Readex Pro Project Authors, **Amiri** © The Amiri Project Authors, semuanya SIL Open Font License 1.1. Semua grafik digambar secara prosedural oleh `engine.js`.
