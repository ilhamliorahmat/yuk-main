import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'esbuild';

const rootDir = process.cwd();
const entryFile = path.resolve(rootDir, 'lib/android-bridge/quickjs-entry.ts');
const outFile = path.resolve(rootDir, 'android-host/app/src/main/assets/engines.js');
const packsSource = path.resolve(rootDir, 'public/api/lib/game-packs.json');
const packsOut = path.resolve(rootDir, 'android-host/app/src/main/assets/game-packs.json');
const artOutDir = path.resolve(rootDir, 'android-host/app/src/main/assets/art');

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.mkdirSync(artOutDir, { recursive: true });

await build({
  entryPoints: [entryFile],
  outfile: outFile,
  bundle: true,
  format: 'iife',
  platform: 'neutral',
  target: ['es2020'],
  mainFields: ['module', 'main'],
  conditions: ['import', 'default'],
  minify: true,
  legalComments: 'none',
  banner: {
    js: '// Bundled Yuk Main game engines for QuickJS Android Host',
  },
});

if (fs.existsSync(packsSource)) {
  fs.copyFileSync(packsSource, packsOut);
}

function hasBinary(cmd) {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function convertToWebpIfNeeded(srcPath, destWebpPath, resizeSpec = null) {
  if (fs.existsSync(destWebpPath)) {
    return false;
  }
  if (!fs.existsSync(srcPath)) {
    return false;
  }
  if (hasBinary('convert')) {
    const args = [srcPath];
    if (resizeSpec) {
      args.push('-resize', resizeSpec);
    }
    args.push('-quality', '82', '-strip', destWebpPath);
    execFileSync('convert', args, { stdio: 'inherit' });
    return true;
  }
  if (hasBinary('ffmpeg')) {
    const args = ['-y', '-i', srcPath];
    if (resizeSpec) {
      const [w, h] = resizeSpec.replace('!', '').split('x');
      args.push('-vf', `scale=${w}:${h}`);
    }
    args.push('-quality', '82', destWebpPath);
    execFileSync('ffmpeg', args, { stdio: 'ignore' });
    return true;
  }
  throw new Error(`Missing pre-generated ${path.relative(rootDir, destWebpPath)} and no convert/ffmpeg binary available.`);
}

const COVER_MAP = {
  spyfall: 'src/assets/images/yukmain_spyfall_cover_1795001423851.jpg',
  kata_kata: 'src/assets/images/yukmain_kata_cover_1795098826342.jpg',
  satu_frekuensi: 'src/assets/images/yukmain_frekuensi_cover_1795115894652.jpg',
  fakta_hari_ini: 'src/assets/images/yukmain_fakta_cover_1795115894333.jpg',
  pelukis_gadungan: 'src/assets/images/yukmain_pelukis_cover_1795178136981.jpg',
  malam_siluman: 'src/assets/images/yukmain_siluman_cover_1795180059853.jpg',
  ular_tangga: 'src/assets/images/yukmain_ular_cover_1795263812261.jpg',
  cuma_bercanda: 'src/assets/images/yukmain_bercanda_cover_1795948258837.jpg',
  meja_pembohong: 'src/assets/images/yukmain_meja_cover_1795790293388.jpg',
  bos_kaki_lima: 'src/assets/images/yukmain_bos_cover_1795959097954.jpg',
};

let coversReady = 0;
for (const [gameId, relSrc] of Object.entries(COVER_MAP)) {
  const srcPath = path.resolve(rootDir, relSrc);
  const destPath = path.resolve(artOutDir, `${gameId}_cover.webp`);
  const legacyJpgPath = path.resolve(artOutDir, `${gameId}_cover.jpg`);
  if (fs.existsSync(legacyJpgPath)) {
    fs.rmSync(legacyJpgPath);
  }
  convertToWebpIfNeeded(srcPath, destPath, '688x384!');
  if (fs.existsSync(destPath)) {
    coversReady += 1;
  }
}

const mejaSrcDir = path.resolve(rootDir, 'src/assets/images/meja_cards');
const mejaOutDir = path.resolve(rootDir, 'android-host/app/src/main/assets/meja_cards');
let mejaReady = 0;
if (fs.existsSync(mejaSrcDir)) {
  fs.mkdirSync(mejaOutDir, { recursive: true });
  for (const fileName of fs.readdirSync(mejaSrcDir)) {
    if (fileName.endsWith('.jpg') || fileName.endsWith('.png')) {
      const baseName = fileName.replace(/\.(jpg|png)$/i, '');
      const destWebp = path.resolve(mejaOutDir, `${baseName}.webp`);
      const legacyCopy = path.resolve(mejaOutDir, fileName);
      if (fs.existsSync(legacyCopy)) {
        fs.rmSync(legacyCopy);
      }
      convertToWebpIfNeeded(path.resolve(mejaSrcDir, fileName), destWebp);
      if (fs.existsSync(destWebp)) {
        mejaReady += 1;
      }
    }
  }
}

const stat = fs.statSync(outFile);
console.log(
  `Bundled ${path.relative(rootDir, outFile)} (${(stat.size / 1024).toFixed(1)} KB) + game-packs.json + ${coversReady} WebP covers + ${mejaReady} WebP meja_cards`,
);
