import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_BGM_DIR = path.join(ROOT, 'assets_src', 'bgm');
const OUT_BGM_DIR = path.join(ROOT, 'public', 'assets', 'bgm');

function main() {
  fs.mkdirSync(OUT_BGM_DIR, { recursive: true });

  // 1. 旧 .wav ファイルを削除 (廃止)
  for (const file of fs.readdirSync(OUT_BGM_DIR)) {
    if (file.endsWith('.wav')) {
      fs.unlinkSync(path.join(OUT_BGM_DIR, file));
      console.log(`[build:bgm] removed legacy wav: ${file}`);
    }
  }

  // 2. assets_src/bgm/*.mp3 を .ogg (libvorbis) へ変換
  if (!fs.existsSync(SRC_BGM_DIR)) {
    throw new Error(`assets_src/bgm not found: ${SRC_BGM_DIR}`);
  }
  if (!ffmpegPath) {
    throw new Error('ffmpeg-static binary not found');
  }

  const mp3Files = fs.readdirSync(SRC_BGM_DIR).filter((f) => f.toLowerCase().endsWith('.mp3'));
  for (const file of mp3Files) {
    const baseName = path.basename(file, path.extname(file)).toLowerCase();
    const srcPath = path.join(SRC_BGM_DIR, file);
    const outPath = path.join(OUT_BGM_DIR, `${baseName}.ogg`);

    const srcStat = fs.statSync(srcPath);
    if (fs.existsSync(outPath)) {
      const outStat = fs.statSync(outPath);
      if (outStat.mtimeMs >= srcStat.mtimeMs) {
        continue;
      }
    }

    execFileSync(
      ffmpegPath,
      ['-y', '-i', srcPath, '-vn', '-c:a', 'libvorbis', '-q:a', '4', '-ar', '44100', outPath],
      { stdio: 'inherit' },
    );
    console.log(`[build:bgm] converted ${file} -> ${baseName}.ogg (Gemini generated)`);
  }
}

main();
