#!/bin/bash
# Pastikan alat untuk render video tersedia di sesi Claude Code cloud:
# Node.js, ffmpeg, Python 3, dan Playwright + Chromium.
set -euo pipefail

if [ "${CLAUDE_CODE_REMOTE:-}" != "true" ]; then
  exit 0
fi

cd "${CLAUDE_PROJECT_DIR:-.}"

# ffmpeg/ffprobe (potong suara, gabung audio, encode MP4)
if ! command -v ffmpeg >/dev/null || ! command -v ffprobe >/dev/null; then
  apt-get update
  apt-get install -y ffmpeg
fi

# Python 3 (potong_suara.py)
if ! command -v python3 >/dev/null; then
  apt-get update
  apt-get install -y python3
fi

# Node.js (render.js)
if ! command -v node >/dev/null; then
  apt-get update
  apt-get install -y nodejs npm
fi

# Playwright: lingkungan cloud biasanya sudah punya Playwright + Chromium.
# Pasang hanya jika modulnya belum bisa dimuat (jangan pasang versi lain di atasnya).
if ! node -e "require('playwright')" >/dev/null 2>&1; then
  if ! NODE_PATH="$(npm root -g)" node -e "require('playwright')" >/dev/null 2>&1; then
    npm install -g playwright
    npx playwright install --with-deps chromium
  fi
fi

# Agar require('playwright') dari paket global selalu ditemukan oleh render.js
if [ -n "${CLAUDE_ENV_FILE:-}" ]; then
  echo "export NODE_PATH=\"$(npm root -g)\${NODE_PATH:+:\$NODE_PATH}\"" >> "$CLAUDE_ENV_FILE"
fi
