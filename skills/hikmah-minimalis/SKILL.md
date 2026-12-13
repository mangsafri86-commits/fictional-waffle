---
name: hikmah-minimalis
description: Membuat video vertikal pendek (15–60 dtk, 1080x1920) bergaya minimalis simbolik untuk penonton Arab/Timur Tengah — teks Arab kinetik kanan-ke-kiri yang muncul kata demi kata mengikuti narasi, stickman, lentera, dan ikon metafora — dari maqalah/hikmah kitab (mis. Nashaihul Ibad), dengan narasi Fusha dari ElevenLabs atau rekaman pengguna. Gunakan saat pengguna minta konten hikmah/nasihat berbahasa Arab, konten maqalah kitab, atau video bergaya "kutipan ulama + simbol".
---

# Hikmah Minimalis — konten maqalah berbahasa Arab

Satu video = **satu maqalah**. Kutipan dulu, lalu isinya divisualkan sebagai **metafora** (bukan drama): tiap butir punya satu simbol, dan satu "barometer" (mis. deret lentera) berubah sepanjang video.

## Isi folder

| Berkas | Fungsi |
|---|---|
| `engine/engine.html`, `engine/engine.js` | Mesin gambar canvas 2D (jangan diubah kecuali menambah elemen) |
| `engine/fonts/` | Readex Pro (variabel) & Amiri Bold — SIL OFL 1.1 |
| `scripts/render.js` | `--cek`, `--preview`, `--gambar <dtk>`, `--rekaman`, render final |
| `scripts/suara_elevenlabs.py` | Narasi per adegan + file waktu huruf (`suara/<id>.mp3/.json`) |
| Contoh proyek | `konten/zulumat-khams/adegan.json` (14 adegan, ±51 dtk) |

## Alur kerja

1. **Pilih maqalah** dan cocokkan redaksi Arabnya dengan teks kitab. Bila sanadnya tak pasti, pakai "رُوي عن…". **Jangan pernah menggambar Nabi atau sahabat**; tokoh stickman hanya simbol manusia biasa.
2. **Naskah**: tulis `narasi` per adegan **berharakat** (untuk TTS). Pecah tiap butir menjadi dua adegan: *masalah* (`~kata~` redup) lalu *jawaban* (`*kata*` aksen). Tutup dengan rangkuman (`daftar`) dan pertanyaan ajakan berkomentar.
3. **Storyboard** `adegan.json` (lihat referensi di bawah). Teks tampilan boleh tanpa harakat, tetapi **jumlah katanya harus sama** dengan narasi (sinkron 1:1 lewat `dari_kata`).
4. `node scripts/render.js <proyek> --cek` → buka `hasil/cek.jpg` dan **periksa sendiri**: teks terpotong/terbungkus aneh, elemen bertumpuk, kontras.
5. **Suara**: `python3 scripts/suara_elevenlabs.py <proyek>` (voice di `"suara".voice_id`). Atau pengguna merekam sendiri: `--rekaman` membuat naskahnya.
6. **Render final**: `node scripts/render.js <proyek>` (jalankan di background; ±1–2 menit per 50 dtk). Ambil 3–4 frame dan periksa sebelum menyerahkan.

## Referensi `adegan.json`

Root: `judul`, `slug`, `ukuran`, `fps`, `jeda` (ekor setelah ucapan, default 0.5), `tanda_air`, `tema` (timpa warna), `transisi` (`pudar`|`geser`), `suara`, `musik`.

Warna tema: `malam` `malam2` `fajar` `tinta` `terang` `aksen` `redup` `merah` `emas`, atau hex.

Adegan: `id`, `narasi`, `latar`, `latar_ke` + `latar_waktu` `[mulai, durasi]`, `debu` (partikel), `kamera.zoom` `[dari, ke]`, `durasi` / `durasi_min` / `jeda`, `transisi`, `sfx` `[{file, t, volume}]`, `elemen`.

**Waktu berbasis narasi** (berlaku di semua properti waktu dan `sfx.t`): `"k2"` = saat kata ke-2 (mulai 0), `"u"` = akhir ucapan, `"akhir"` = akhir adegan, ditambah selisih: `"k2+0.3"`.

Properti umum elemen: `mulai`, `selesai`, `masuk` (`pudar`|`naik`|`tidak`), `alfa`, `anim: {prop: [dari, ke, mulai, durasi, ease]}` (ease: `halus` `keluar` `masuk` `pegas` `pantul` `linear`).

| tipe | properti utama |
|---|---|
| `teks` | `isi` (`*aksen*`, `~redup~`, `_merah_`, `\n`), `y`, `ukuran` (≈100 untuk 3 kata), `berat` 300/700, `font` `Readex`/`Amiri`, `warna`, `lebar` (990), `kata` (false = muncul berurutan tanpa sinkron), `dari_kata` |
| `penghitung` | `n`, `dari` → "٥/١" |
| `garis` | garis tanah `y`, `x1`, `x2` |
| `tokoh` | `x`, `y` (tanah), `skala`, `arah` (-1 hadap kiri), `pose`, `pose_ke`, `pose_mulai`, `jalan`, `getar`, `lentera: {nyala, nyala_mulai}`, `beban: {r, lepas}` |
| pose | `berdiri` `tunduk` `bawa` `angkat` `raih` `pikul` `berdoa` `duduk` `takut` `jalan` |
| `lentera` | `x`, `y` (gantungan), `skala`, `nyala`, `nyala_mulai`, `ayun` |
| `deret_lentera` | `y`, `jumlah`, `nyala` (jumlah menyala, dari kanan), `nyala_baru`, `sorot` |
| `cahaya` | `x`, `y`, `r`, `nyala_mulai`, `nyala` |
| `koin` | `x`, `y`, `jumlah`, `pergi_mulai` |
| `kubur` | `x`, `y`, `lebar`, `terang_mulai` |
| `timbangan` | `x`, `y`, `skala`, `miring`, `kiri`/`kanan`: `{n, jenis: baik/buruk, mulai, jeda}` |
| `jembatan` | `y`, `x1`, `x2`, `terang_mulai` |
| `bola` | bola dosa: `x`, `y`, `r`, `putar` |
| `daftar` | `baris: [[gelap, terang], …]`, `y`, `jarak`, `ukuran`, `mulai`, `jeda` |

Tata letak aman (1080×1920): label atas ±250, penghitung 330, teks 440–740, ilustrasi 760–1300, barometer 1440–1500, hindari >1600 (UI aplikasi).

## Aturan
- Redaksi Arab dan atribusi harus benar; hadis lemah jangan disebut sabda Nabi secara pasti.
- Pakai identitas visual sendiri; video kreator lain hanya untuk dipelajari polanya.
- Musik: banyak penonton Teluk menghindari musik, jadi utamakan tanpa musik, nasyid vokal, atau SFX lembut.
