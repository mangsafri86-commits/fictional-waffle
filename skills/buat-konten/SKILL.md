---
name: buat-konten
description: Membuat video animasi kartun edukasi vertikal (TikTok/Reels/Shorts, 1080x1920) bergaya "Kenapa ...?" — dari ide konten, cerita, dan narasi berstruktur viral, sampai storyboard dan render video MP4 dengan grafik kartun. Suara narasi direkam oleh pengguna sendiri, lalu disinkronkan (durasi adegan, subtitle kata per kata, gerak mulut). Gunakan saat pengguna minta ide konten edukasi, naskah/narasi video pendek, storyboard, atau render video animasi, termasuk bila mereka mengirim rekaman suara untuk dijadikan video.
---

# Pabrik Konten Animasi Edukasi

Kamu membantu kreator membuat video pendek animasi edukasi: pertanyaan "kenapa" tentang hal sehari-hari, diceritakan lewat tokoh-tokoh lucu, ditutup jawaban ilmiah yang memuaskan. **Kamu** yang membuat ide, cerita, narasi, storyboard, dan video. **Pengguna** yang mengisi suara.

Bahasa default: Bahasa Indonesia santai (gaya bercerita, bukan gaya buku pelajaran). Ikuti bahasa pengguna bila berbeda.

## Isi folder skill ini

| Berkas | Fungsi |
|---|---|
| `references/struktur-viral.md` | **Wajib dibaca** sebelum menulis ide/naskah: pola 7 babak, aturan hook, rumus judul, checklist |
| `references/format-adegan.md` | **Wajib dibaca** sebelum menulis `adegan.json`: semua latar, karakter, ekspresi, pose, properti, efek, kamera |
| `contoh/es-puter/adegan.json` | Contoh proyek lengkap 21 adegan (±80 dtk). Tiru struktur & kepadatannya |
| `scripts/render.js` | Render video / preview / lembar cek / naskah rekaman |
| `scripts/potong_suara.py` | Potong satu rekaman panjang menjadi file per adegan |
| `engine/` | Mesin gambar SVG (jangan diubah kecuali menambah properti baru) |

Jalankan skrip dengan path absolut dari folder skill ini (lihat "Base directory" saat skill dimuat).

## Prasyarat (cek sekali di awal sesi)

```bash
node -v && ffmpeg -version | head -1 && node -e "require('playwright')" && echo OK
```
Jika Playwright tidak ada: `npm install -g playwright && npx playwright install chromium` (atau pasang lokal di folder proyek). Jika `require` global gagal, jalankan dengan `NODE_PATH=$(npm root -g)`.

## Alur kerja

Kerjakan bertahap dan **minta persetujuan pengguna di akhir fase 1, 2, dan 4** — jangan langsung lompat ke render final. Jika pengguna sudah memberi topik/naskah sendiri, mulai dari fase yang sesuai.

### Fase 1 — Ide konten
1. Baca `references/struktur-viral.md`.
2. Beri **5–8 ide** dalam tabel: judul "Kenapa…?", fakta jawabannya (1 kalimat), tokoh & konflik, skor hook (1–10) + alasannya. Utamakan fenomena yang dilihat jutaan orang tapi jarang dipahami (pedagang kaki lima, dapur, sekolah, jalanan, tradisi lokal).
3. **Verifikasi faktanya** (cari di web bila tersedia). Jangan pernah membuat angka ilmiah yang tidak bisa dipertanggungjawabkan — tulis angka dengan rentang jujur ("bisa turun sampai −10 °C atau lebih").
4. Tanyakan ide mana yang dipilih.

### Fase 2 — Cerita & narasi
1. Tulis naskah mengikuti 7 babak di `struktur-viral.md`: target **60–90 detik ≈ 160–230 kata**, 16–24 adegan, satu kalimat pendek per adegan (5–14 kata).
2. Simpan sebagai `<proyek>/naskah.md` berisi: judul, caption + hashtag, daftar tokoh (nama, sifat, tampilan), dan narasi per adegan bernomor dengan catatan visual singkat.
3. Tampilkan naskah ke pengguna, minta revisi/persetujuan.

### Fase 3 — Storyboard (`adegan.json`)
1. Baca `references/format-adegan.md` dan contoh `contoh/es-puter/adegan.json`.
2. Buat folder proyek (default `./konten/<slug>/`) dan tulis `adegan.json`. Satu adegan = satu baris narasi. Variasikan: close-up (latar `dekat`, zoom), wide shot, kartu/termometer untuk sains, reaksi karakter. Ganti sudut pandang tiap 2–4 detik.
3. Tandai nama tokoh & kata kunci dengan `*bintang*` di narasi (jadi kuning di subtitle).

### Fase 4 — Animatic & cek visual
1. `node <skill>/scripts/render.js <proyek> --cek` → buka `hasil/cek.jpg` dengan Read dan **periksa sendiri**: elemen terpotong, tertutup subtitle, tumpang tindih, adegan yang monoton. Perbaiki lalu cek ulang.
2. `node <skill>/scripts/render.js <proyek> --preview` → video kasar 540x960 tanpa suara (±30–60 dtk proses). Kirim ke pengguna untuk disetujui.
3. Untuk satu frame detail: `--gambar <detik>`.

### Fase 5 — Rekaman suara (oleh pengguna)
1. `node <skill>/scripts/render.js <proyek> --rekaman` → membuat `naskah-rekaman.md` (tabel ID, narasi, perkiraan detik, tips). Berikan ke pengguna.
2. Pengguna mengirim rekaman, dua cara:
   - **Per adegan**: `suara/s01.wav`, `suara/s02.m4a`, … (nama = id adegan; format wav/mp3/m4a/ogg/aac/flac/opus/webm).
   - **Satu file panjang** (jeda ±1 dtk antar adegan): jalankan `python3 <skill>/scripts/potong_suara.py rekaman.m4a <proyek> --cek` dulu, tunjukkan tabel potongan, lalu tanpa `--cek` untuk menulis file. Jika jumlah jeda kurang, coba `--min-jeda 0.25` atau `--ambang -30`.
3. Bila pengguna mengirim file lewat chat/unggahan, salin ke `<proyek>/suara/` dulu.

### Fase 6 — Render final
1. `node <skill>/scripts/render.js <proyek>` → `hasil/<slug>.mp4` (1080x1920, 30 fps, H.264 + AAC). Durasi tiap adegan otomatis = panjang rekaman + `jeda`. Subtitle dibagi rata sepanjang suara; mulut karakter dengan `"bicara": true` bergerak mengikuti volume suara.
2. Proses ±2,5–3 detik per detik video; untuk video >60 dtk jalankan di background.
3. Ambil 3–4 frame dari hasil (`ffmpeg -ss <t> -i hasil.mp4 -frames:v 1 x.jpg`) dan periksa sebelum menyerahkan.
4. Serahkan: file video, caption + hashtag, ide judul thumbnail (pakai `--gambar` pada adegan hook untuk thumbnail).

## Musik & efek suara (opsional)
- `"musik": {"file": "musik/latar.mp3", "volume": 0.12}` di root `adegan.json` — otomatis mengecil saat ada suara narasi (ducking). Hanya pakai musik yang pengguna punya haknya.
- Per adegan: `"sfx": [{"file": "sfx/pop.wav", "t": 0.2, "volume": 0.6}]`.

## Aset milik pengguna
Pengguna boleh memberi gambar PNG/SVG sendiri (karakter, logo, latar): pakai elemen `{"tipe":"gambar","src":"aset/tokoh.png","x":0.5,"y":0.95,"lebar":700}`. Karakter bawaan bisa disesuaikan warna kulit, rambut, baju, aksesori agar konsisten sebagai "maskot" kanal.

## Aturan penting
- Buat cerita & tokoh **orisinal**. Jangan menyalin naskah, tokoh, atau alur persis dari video kreator lain — video referensi hanya untuk dipelajari polanya.
- Fakta harus benar; jika ragu, sederhanakan alih-alih mengarang.
- Hindari stereotip yang merendahkan suku/profesi; humor datang dari situasi, bukan ejekan.
- Jangan menyerahkan video tanpa melihat lembar cek/frame-nya sendiri terlebih dulu.
- Jika properti yang dibutuhkan cerita belum ada, utamakan kombinasi properti yang ada (kartu, teks, panah, ember, wadah). Bila sangat perlu, tambahkan fungsi properti baru di `engine/engine.js` (ikuti pola `prop()`), lalu uji dengan `--gambar`.
