#!/usr/bin/env python3
"""Potong satu rekaman panjang menjadi file per adegan (suara/<id>.wav).

Pemakaian:
    python3 potong_suara.py <rekaman> <folder-proyek> [--ambang -35] [--min-jeda 0.35] [--cek]

Cara kerja: cari jeda hening dengan ffmpeg silencedetect, lalu pilih jeda yang
paling cocok dengan perkiraan batas antar-adegan (berdasarkan jumlah kata narasi).
Rekam dengan jeda ±1 detik di antara adegan agar hasilnya akurat.
--cek hanya menampilkan rencana potongan tanpa menulis file.
"""
import json
import os
import re
import subprocess
import sys


def jalankan(args):
    return subprocess.run(args, capture_output=True, text=True)


def durasi(f):
    r = jalankan(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f])
    return float(r.stdout.strip())


def cari_hening(f, ambang, min_jeda):
    r = jalankan(["ffmpeg", "-hide_banner", "-i", f, "-af", f"silencedetect=noise={ambang}dB:d={min_jeda}", "-f", "null", "-"])
    mulai = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    akhir = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(mulai, akhir))


def main():
    a = sys.argv[1:]
    if len(a) < 2:
        print(__doc__)
        sys.exit(1)
    rekaman, proyek = a[0], a[1]
    opsi = lambda n, d: type(d)(a[a.index(n) + 1]) if n in a else d
    ambang, min_jeda, cek = opsi("--ambang", -35.0), opsi("--min-jeda", 0.35), "--cek" in a

    spec = json.load(open(os.path.join(proyek, "adegan.json"), encoding="utf-8"))
    adegan = [s for s in spec["adegan"] if (s.get("narasi") or "").strip()]
    kata = [len(re.sub(r"\*", "", s["narasi"]).split()) for s in adegan]
    total = durasi(rekaman)
    hening = cari_hening(rekaman, ambang, min_jeda)

    # buang hening di awal/akhir rekaman
    awal = hening[0][1] if hening and hening[0][0] < 0.05 else 0.0
    akhir = hening[-1][0] if hening and hening[-1][1] > total - 0.05 else total
    kandidat = [(s, e) for s, e in hening if s > awal + 0.2 and e < akhir - 0.2]
    n = len(adegan)
    if len(kandidat) < n - 1:
        print(f"⚠ Hanya ada {len(kandidat)} jeda, butuh {n - 1}. Coba --min-jeda lebih kecil "
              f"atau --ambang lebih tinggi (mis. -30), atau rekam ulang dengan jeda lebih panjang.")
        sys.exit(2)

    # batas yang diharapkan menurut proporsi kata
    bicara = akhir - awal
    kum, harap = 0, []
    for k in kata[:-1]:
        kum += k
        harap.append(awal + bicara * kum / sum(kata))

    # pemrograman dinamis: pilih n-1 jeda berurutan, maksimalkan (panjang jeda - jarak dari harapan)
    m = len(kandidat)
    skor = lambda i, j: (kandidat[j][1] - kandidat[j][0]) * 2.0 - abs((kandidat[j][0] + kandidat[j][1]) / 2 - harap[i]) * 0.6
    NEG = float("-inf")
    dp = [[NEG] * m for _ in range(n - 1)]
    asal = [[-1] * m for _ in range(n - 1)]
    for j in range(m):
        dp[0][j] = skor(0, j)
    for i in range(1, n - 1):
        terbaik, idx = NEG, -1
        for j in range(m):
            if j - 1 >= 0 and dp[i - 1][j - 1] > terbaik:
                terbaik, idx = dp[i - 1][j - 1], j - 1
            if idx >= 0:
                dp[i][j] = terbaik + skor(i, j)
                asal[i][j] = idx
    j = max(range(m), key=lambda x: dp[n - 2][x]) if n > 1 else -1
    pilih = []
    for i in range(n - 2, -1, -1):
        pilih.append(j)
        j = asal[i][j]
    pilih.reverse()

    potong = [max(0.0, awal - 0.1)]
    for j in pilih:
        s, e = kandidat[j]
        potong.append((s + e) / 2)
    potong.append(min(total, akhir + 0.15))

    os.makedirs(os.path.join(proyek, "suara"), exist_ok=True)
    print(f"Rekaman {total:.1f} dtk, {len(hening)} jeda terdeteksi, {n} adegan.\n")
    for k, sc in enumerate(adegan):
        t0, t1 = potong[k], potong[k + 1]
        # rapikan: buang hening berlebih di ujung potongan (sisakan 0.12 dtk)
        mulai_bicara, selesai_bicara = t0, t1
        for s, e in hening:
            if s - 0.02 <= t0 <= e + 0.02:
                mulai_bicara = max(t0, e - 0.12)
            if s - 0.02 <= t1 <= e + 0.02:
                selesai_bicara = min(t1, s + 0.15)
        out = os.path.join(proyek, "suara", f"{sc['id']}.wav")
        cuplik = re.sub(r"\*", "", sc["narasi"])[:48]
        print(f"  {sc['id']:>5}  {mulai_bicara:6.2f} → {selesai_bicara:6.2f}  ({selesai_bicara - mulai_bicara:4.1f} dtk)  {cuplik}")
        if not cek:
            jalankan(["ffmpeg", "-v", "error", "-y", "-i", rekaman, "-ss", f"{mulai_bicara:.3f}", "-to", f"{selesai_bicara:.3f}",
                      "-af", "afade=t=in:d=0.02,areverse,afade=t=in:d=0.04,areverse", "-ar", "48000", "-ac", "1", out])
    print("\n" + ("(mode cek — tidak ada file ditulis)" if cek else f"✔ File tersimpan di {os.path.join(proyek, 'suara')}/"))


if __name__ == "__main__":
    main()
