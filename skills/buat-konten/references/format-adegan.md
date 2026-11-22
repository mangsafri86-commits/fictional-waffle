# Format `adegan.json`

Satu file per proyek di `<proyek>/adegan.json`. Layar 1080×1920. **Semua posisi `x`, `y` adalah pecahan layar (0–1)**; `y` untuk karakter/properti adalah posisi **kaki/alas**. Nilai boleh dikeluarkan dari layar (mis. `y: 1.05` agar badan terpotong bawah).

**Animasi nilai:** hampir semua angka (`x`, `y`, `skala`, `opasitas`, `nilai`, `beku`, `air`, `garam`, `sudut`, `putar_sudut`, zoom kamera) boleh ditulis `[dari, ke]` → bergerak halus (ease) sepanjang adegan atau sepanjang `durasi_gerak` detik.

## Root
```json
{
  "judul": "Kenapa …?",
  "slug": "nama-file-hasil",
  "ukuran": [1080, 1920],
  "fps": 30,
  "jeda": 0.3,                       // detik hening setelah suara tiap adegan
  "latar": "sekolah",                // latar default
  "vignet": true,
  "subtitle": { "y": 0.8, "ukuran": 92, "kata_per_potong": 2, "warna": "#fff", "warnaSorot": "#ffd84a", "tampil": true },
  "musik": { "file": "musik/latar.mp3", "volume": 0.12, "duck": true },
  "karakter": { "<id>": { …definisi… } },
  "adegan": [ … ]
}
```

## Definisi karakter
```json
"darto": { "kulit": "#b97a4e", "rambut": "uban", "topi": "caping", "kumis": true, "baju": "#7fa8d6", "celemek": "#f3efe6" }
```
| Field | Nilai |
|---|---|
| `kulit` | warna hex (contoh sawo matang: `#c8875a`, `#b97a4e`, `#d49466`, `#a8683f`) |
| `rambut` | `pendek` · `poni` (bob) · `panjang` · `kuncir` · `uban` · `botak` · `jilbab` |
| `warnaRambut`, `warnaJilbab` | hex |
| `baju` | hex; `kantong: false` menghilangkan saku |
| `topi` | `caping` · `peci` · `topi` (+`warnaTopi`) |
| `kumis` | `true` (putih) atau warna hex |
| `kacamata`, `idcard` | `true` |
| `celemek` | warna hex |

## Adegan
```json
{
  "id": "s01",                         // dipakai juga untuk nama file suara: suara/s01.wav
  "narasi": "Setiap pagi, *Pak Darto* menabur garam.",   // *kata* = kuning di subtitle
  "latar": "sekolah",                  // atau {"nama":"sekolah","pagar":false}
  "judul_layar": "KENAPA ESNYA\nDIKASIH GARAM?",  // teks kuning besar di atas (untuk hook)
  "kamera": { "zoom": [1, 1.15], "fx": 0.5, "fy": [0.6, 0.65], "goyang": 0.3 },
  "transisi": "putih",                 // "putih" | "hitam" kilat 0.3 dtk di awal adegan
  "durasi": 3.5,                       // opsional: paksa durasi (biasanya otomatis dari suara)
  "audio": "suara/khusus.wav",         // opsional: default suara/<id>.*
  "sfx": [{ "file": "sfx/pop.wav", "t": 0.2, "volume": 0.6 }],
  "elemen": [ … ]                      // digambar berurutan: yang belakang ditulis dulu
}
```

### Latar
`sekolah` (gedung + pagar hijau) · `jalan` (deretan rumah) · `warung` (dinding bata + tenda merah-putih) · `dekat` / `meja` (kayu, untuk close-up benda) · `sains` (biru muda bergaris, untuk penjelasan) · `rumah` (interior) · `polos` atau warna hex `"#ffe9b0"`.

### Kamera
`zoom` (1 = normal), `fx`/`fy` titik fokus (pecahan layar), `goyang` (0–1, guncangan untuk panik/kaget).

## Elemen — properti umum
| Field | Arti |
|---|---|
| `tipe` | `karakter` · `prop` · `efek` · `teks` · `gambar` |
| `x`, `y`, `skala`, `opasitas`, `putar_sudut` | posisi/ukuran (boleh `[dari, ke]`) |
| `durasi_gerak` | lama animasi `[dari,ke]` dalam detik (default: sepanjang adegan) |
| `mulai`, `selesai` | muncul/hilang pada detik ke-… dalam adegan |
| `masuk` | `pop` · `kiri` · `kanan` · `bawah` · `atas` · `fade` (`durasi_masuk` default 0.35) |
| `keluar` | `fade` · `pop` · `kiri` · `kanan` (butuh `selesai`) |
| `hadap` | `-1` / `"kiri"` untuk membalik |
| `lompat`, `goyang` | 0–1, gerak lompat-lompat / getar |

### Karakter
```json
{ "tipe": "karakter", "id": "bima", "ekspresi": "sombong", "pose": "pegang-hp", "x": 0.5, "y": 1.0, "skala": 1.0, "bicara": true }
```
- Skala 1 ≈ tinggi 900 px (kepala besar). Close-up wajah: `skala 1.0–1.3`, `y 1.0–1.1`. Wide: `skala 0.7–0.9`. Usahakan wajah di atas `y≈0.72` agar tidak tertutup subtitle.
- **ekspresi**: `netral` `senyum` `senang` `kaget` `heran` `bingung` `sombong` `yakin` `panik` `pegal` `sedih` `marah` `mikir`. Bisa ditimpa per bagian: `mata` (`titik` `bulat` `senang` `sipit` `pejam`), `alis` (`datar` `naik` `khawatir` `marah` `miring` `tidak`), `mulut` (`datar` `senyum` `tertawa` `o` `gelombang` `gigi` `cemberut` `seringai`), `keringat: true`.
- **pose**: `biasa` `tunjuk` `angkat` (bahu naik/heran) `pinggang` `pegang-hp` `putar` (memutar engkol) `dagu` (berpikir) `lambai` `dada`.
- `bicara: true` → mulut bergerak mengikuti volume rekaman adegan itu (atau gerak sintetis bila belum ada suara). Pakai hanya untuk tokoh yang "berbicara" pada kalimat itu.
- Kedip mata & napas (naik-turun) otomatis.

### Properti (`tipe: "prop"`, field `nama`)
| nama | field khusus |
|---|---|
| `ember` | ember kayu berisi es + tabung adonan. `es` (jumlah balok, 14), `garam` (0–1/true, butiran putih), `air` (0–1, lelehan), `beku` (0–1, bunga es di tabung), `putar` (putaran engkol/detik), `tabung: false` |
| `adonan` | tabung terbuka dilihat dari atas. `beku` 0 (cair beriak) → 1 (beku bertekstur), `sendok: true`, `es: false` |
| `termometer` | `nilai` (°C, mis. `[0, -12]`), `min` −20, `max` 10, `label: false` |
| `jam` | jam dinding time-lapse. `kecepatan` (putaran jarum menit/detik) |
| `ponsel` | `judul`, `baris: ["Kiri|Kanan", …]`, `sorot` (indeks baris berkedip merah), `mode: "kalkulator"` + `angka` |
| `gerobak` | `tulisan` ("ES PUTER"), `warna` |
| `ember-garam` / `wadah` | ember kecil berlabel. `tulisan`, `warna`, `isi: false` |
| `kotak` | kardus/kotak berlabel 3D. `tulisan`, `warna` |
| `kartu` | kartu teks besar. `isi` (boleh `\n`), `sub`, `ukuran` 92, `lebar` 900, `warna`, `warnaTeks` |
| `es-batu` | balok es besar. `ukuran` 300 |
| `tanya` / `seru` | tanda ? / ! goyang. `ukuran`, `warna` |
| `panah` | `sudut` (derajat, 90 = ke bawah), `panjang`, `warna` |
| `uang` | lembar uang. `tulisan` |

### Efek (`tipe: "efek"`)
| nama | keterangan |
|---|---|
| `tabur` | butiran jatuh dari titik (x,y). `lebar`, `tinggi`, `jumlah`, `warna` |
| `uap` | kabut dingin/uap naik. `lebar` |
| `salju` | serpihan salju seluruh layar (suasana dingin) |
| `kilau` | bintang berkilau (berhasil/enak). `lebar`, `warna` |
| `tetes` | tetesan air jatuh (mencair). `lebar`, `jumlah` |
| `garis-cepat` | garis fokus manga (kaget/penting) |
| `kilat` | layar putih berkedip di awal efek |

### Teks & gambar
```json
{ "tipe": "teks", "isi": "−10°C!", "x": 0.5, "y": 0.3, "ukuran": 140, "warna": "#ffd84a", "masuk": "pop" }
{ "tipe": "gambar", "src": "aset/logo.png", "x": 0.5, "y": 0.95, "lebar": 600, "tinggi": 600 }
```

## Tips komposisi
- Close-up benda: latar `dekat`, `ember` `skala 1.3` `y 0.8` + kamera zoom 1.25–1.4 `fy 0.55`.
- Dua tokoh berdialog: `x 0.3` dan `x 0.72`, tokoh kanan `hadap: -1`.
- Masuk dramatis: `"x": [-0.3, 0.27], "durasi_gerak": 1.2`.
- Penjelasan sains: satu properti besar di tengah + satu efek. Jangan lebih dari 3 elemen.
- Cek selalu dengan `render.js <proyek> --cek` sebelum preview.
