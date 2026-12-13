#!/usr/bin/env python3
"""Buat narasi per adegan dengan ElevenLabs (text-to-speech + timestamp per huruf).

Pemakaian:
  python3 suara_elevenlabs.py <folder-proyek> [--suara VOICE_ID] [--model MODEL]
                              [--hanya s03,s04] [--paksa] [--cek]

Hasil: <proyek>/suara/<id>.mp3 dan <id>.json (waktu huruf → dipakai render.js untuk
teks kinetik kata demi kata yang presisi).

Kunci API: variabel ELEVENLABS_API_KEY. Di sesi cloud Claude yang kuncinya disimpan
sebagai network secret, proxy yang menyisipkannya (nilai placeholder cukup).
Pengaturan default bisa ditulis di adegan.json:
  "suara": {"voice_id": "...", "model": "eleven_multilingual_v2",
            "pengaturan": {"stability": 0.55, "similarity_boost": 0.75, "style": 0.1, "speed": 0.9}}
"""
import argparse
import base64
import json
import os
import subprocess
import sys
from pathlib import Path

HOST = os.environ.get("ELEVENLABS_HOST", "https://api.us.elevenlabs.io")
SUARA_BAWAAN = "onwK4e9ZLuTAKqWW03F9"  # Daniel (bawaan ElevenLabs) — ganti dengan suara Arab pilihan
PENGATURAN = {"stability": 0.55, "similarity_boost": 0.75, "style": 0.1, "speed": 0.9}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("proyek")
    ap.add_argument("--suara")
    ap.add_argument("--model")
    ap.add_argument("--hanya", help="daftar id adegan, dipisah koma")
    ap.add_argument("--paksa", action="store_true", help="buat ulang walau file sudah ada")
    ap.add_argument("--cek", action="store_true", help="hanya tampilkan teks & jumlah karakter")
    a = ap.parse_args()

    proyek = Path(a.proyek).resolve()
    spec = json.loads((proyek / "adegan.json").read_text(encoding="utf-8"))
    cfg = spec.get("suara", {})
    voice = a.suara or cfg.get("voice_id") or SUARA_BAWAAN
    model = a.model or cfg.get("model") or "eleven_multilingual_v2"
    atur = {**PENGATURAN, **cfg.get("pengaturan", {})}
    kunci = os.environ.get("ELEVENLABS_API_KEY", "proxy-injected")
    hanya = set(a.hanya.split(",")) if a.hanya else None

    out = proyek / "suara"
    out.mkdir(exist_ok=True)
    adegan = spec["adegan"]
    for i, sc in enumerate(adegan):
        sc.setdefault("id", f"s{i + 1:02d}")
    bersuara = [sc for sc in adegan if (sc.get("narasi") or "").strip()]
    total = sum(len(sc["narasi"]) for sc in bersuara if not hanya or sc["id"] in hanya)
    print(f"Suara {voice} · model {model} · {len(bersuara)} adegan · ±{total} karakter")

    for k, sc in enumerate(bersuara):
        sid = sc["id"]
        if hanya and sid not in hanya:
            continue
        mp3, js = out / f"{sid}.mp3", out / f"{sid}.json"
        if a.cek:
            print(f"  {sid}: {sc['narasi']}")
            continue
        if mp3.exists() and js.exists() and not a.paksa:
            print(f"  {sid}: sudah ada, dilewati")
            continue
        body = {
            "text": sc["narasi"],
            "model_id": model,
            "voice_settings": atur,
            # konteks kalimat sebelum/sesudah agar intonasi bersambung
            "previous_text": bersuara[k - 1]["narasi"] if k > 0 else None,
            "next_text": bersuara[k + 1]["narasi"] if k + 1 < len(bersuara) else None,
        }
        if model != "eleven_multilingual_v2":
            body["language_code"] = "ar"
        body = {x: y for x, y in body.items() if y is not None}
        r = subprocess.run(
            ["curl", "-s", "-w", "\n%{http_code}", "-X", "POST",
             f"{HOST}/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
             "-H", f"xi-api-key: {kunci}", "-H", "Content-Type: application/json",
             "--data-binary", "@-"],
            input=json.dumps(body, ensure_ascii=False).encode("utf-8"), capture_output=True)
        teks, _, kode = r.stdout.decode("utf-8", "replace").rpartition("\n")
        if kode != "200":
            print(f"  {sid}: GAGAL HTTP {kode} {teks[:300]}", file=sys.stderr)
            sys.exit(1)
        d = json.loads(teks)
        mp3.write_bytes(base64.b64decode(d["audio_base64"]))
        js.write_text(json.dumps({"alignment": d.get("alignment"), "voice_id": voice, "model": model,
                                  "teks": sc["narasi"]}, ensure_ascii=False), encoding="utf-8")
        akhir = d["alignment"]["character_end_times_seconds"][-1] if d.get("alignment") else 0
        print(f"  {sid}: ✔ {akhir:.1f} dtk")


if __name__ == "__main__":
    main()
