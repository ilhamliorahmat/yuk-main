import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { build } from 'esbuild';
import sharp from 'sharp';
import { buildZipBuffer } from './lib/zip-writer.mjs';

const GAME_IDS = [
  'spyfall',
  'kata_kata',
  'satu_frekuensi',
  'fakta_hari_ini',
  'pelukis_gadungan',
  'malam_siluman',
  'ular_tangga',
  'cuma_bercanda',
  'meja_pembohong',
  'bos_kaki_lima',
  'serikat_dagang',
];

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
  serikat_dagang: 'src/assets/images/yukmain_serikat_cover_1796743750054.jpg',
};

function parseCliArgs(argv) {
  let outDir = null;
  let webSourceDir = null;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--out-dir' && argv[i + 1]) {
      outDir = argv[i + 1];
      i += 1;
    } else if (arg === '--web-dir' && argv[i + 1]) {
      webSourceDir = argv[i + 1];
      i += 1;
    }
  }
  return { outDir, webSourceDir };
}

function sha256Hex(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function hasBinary(cmd) {
  try {
    execFileSync('which', [cmd], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

function convertToWebpIfNeeded(rootDir, srcPath, destWebpPath, resizeSpec = null) {
  if (fs.existsSync(destWebpPath)) return false;
  if (!fs.existsSync(srcPath)) return false;
  fs.mkdirSync(path.dirname(destWebpPath), { recursive: true });
  if (hasBinary('convert')) {
    const args = [srcPath];
    if (resizeSpec) args.push('-resize', resizeSpec);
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
  throw new Error(
    `Missing pre-generated ${path.relative(rootDir, destWebpPath)} and no convert/ffmpeg binary available.`,
  );
}

function shouldIncludeWebHostFile(relPath) {
  const norm = relPath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (!norm) return false;
  if (norm === '.htaccess' || norm === 'api' || norm.startsWith('api/')) return false;
  if (norm === 'about' || norm.startsWith('about/') || norm.startsWith('about.')) return false;
  if (norm === 'download' || norm.startsWith('download/') || norm.startsWith('download.')) return false;
  if (norm === 'downloads' || norm.startsWith('downloads/')) return false;
  if (norm.startsWith('__next.about') || norm.startsWith('__next.download')) return false;
  if (
    norm === 'pwa-512x512.png' ||
    norm === 'pwa-maskable-512x512.png' ||
    norm === 'apple-touch-icon.png' ||
    norm === 'sw.js' ||
    norm === 'manifest.webmanifest'
  ) {
    return false;
  }
  return true;
}

async function optimizeWebMediaBuffer(fullPath, relPath, rawBuf) {
  if (!relPath.startsWith('_next/static/media/') || rawBuf.length <= 48 * 1024) {
    return rawBuf;
  }
  const extMatch = relPath.match(/\.(jpe?g|png)$/i);
  if (!extMatch) return rawBuf;
  const ext = extMatch[1].toLowerCase();
  const isJpeg = ext === 'jpg' || ext === 'jpeg';

  try {
    let pipeline = sharp(rawBuf)
      .rotate()
      .resize({ width: 800, height: 800, fit: 'inside', withoutEnlargement: true });
    pipeline = isJpeg
      ? pipeline.jpeg({ quality: 75, progressive: true })
      : pipeline.png({ compressionLevel: 9, palette: true });
    const optimized = await pipeline.toBuffer();
    if (optimized.length > 0 && optimized.length < rawBuf.length) {
      return optimized;
    }
  } catch {
    // Fall back to CLI tools or rawBuf below
  }

  const convertBin = hasBinary('magick') ? 'magick' : hasBinary('convert') ? 'convert' : null;
  const useFfmpeg = !convertBin && hasBinary('ffmpeg');
  if (!convertBin && !useFfmpeg) return rawBuf;

  const tmpOut = path.join(
    os.tmpdir(),
    `yukmain-webmedia-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`,
  );
  try {
    if (convertBin) {
      const args = [fullPath, '-strip', '-auto-orient', '-resize', '800x800>'];
      if (isJpeg) {
        args.push('-quality', '75', '-sampling-factor', '4:2:0', '-interlace', 'Plane');
      }
      args.push(tmpOut);
      execFileSync(convertBin, args, { stdio: 'ignore' });
    } else {
      const args = [
        '-y',
        '-i',
        fullPath,
        '-vf',
        "scale='min(800,iw)':'min(800,ih)':force_original_aspect_ratio=decrease",
      ];
      if (isJpeg) {
        args.push('-q:v', '6');
      }
      args.push(tmpOut);
      execFileSync('ffmpeg', args, { stdio: 'ignore' });
    }
    if (fs.existsSync(tmpOut)) {
      const optimized = fs.readFileSync(tmpOut);
      if (optimized.length > 0 && optimized.length < rawBuf.length) {
        return optimized;
      }
    }
  } catch {
    // Fall back safely to rawBuf if image tool rejects a mock or unusual image
  } finally {
    if (fs.existsSync(tmpOut)) {
      fs.rmSync(tmpOut, { force: true });
    }
  }
  return rawBuf;
}

async function collectFilesRecursive(dir, baseDir = dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    const relPath = path.relative(baseDir, fullPath).replace(/\\/g, '/');
    if (entry.isDirectory()) {
      await collectFilesRecursive(fullPath, baseDir, acc);
    } else if (entry.isFile() && shouldIncludeWebHostFile(relPath)) {
      const rawBuf = fs.readFileSync(fullPath);
      acc.push({ name: relPath, data: await optimizeWebMediaBuffer(fullPath, relPath, rawBuf) });
    }
  }
  return acc;
}

/**
 * @typedef {{ id: string; file: string; version: string; sha256: string; sizeBytes: number; jsonKey?: string }} PackEntry
 * @param {{ rootDir?: string; outDir?: string | null; webSourceDir?: string | null }} [options]
 */
export async function buildAndroidPacks({
  rootDir = process.cwd(),
  outDir = null,
  webSourceDir = null,
} = {}) {
  const packAssetsDir = path.resolve(rootDir, 'android-host/pack-assets');
  const artAssetsDir = path.resolve(packAssetsDir, 'art');
  const mejaAssetsDir = path.resolve(packAssetsDir, 'meja_cards');
  const enginesOutFile = path.resolve(packAssetsDir, 'engines.js');
  const entryFile = path.resolve(rootDir, 'lib/android-bridge/quickjs-entry.ts');
  const packsSource = path.resolve(rootDir, 'public/api/lib/game-packs.json');

  const resolvedOutDir = outDir
    ? path.resolve(rootDir, outDir)
    : path.resolve(rootDir, 'public/downloads/packs');

  // Guarantee barebone APK assets directory never keeps pre-packed game bundles
  const apkAssetsDir = path.resolve(rootDir, 'android-host/app/src/main/assets');
  fs.mkdirSync(apkAssetsDir, { recursive: true });
  for (const legacyName of ['engines.js', 'game-packs.json', 'art', 'meja_cards', 'web']) {
    const legacyPath = path.join(apkAssetsDir, legacyName);
    if (fs.existsSync(legacyPath)) {
      fs.rmSync(legacyPath, { recursive: true, force: true });
    }
  }

  fs.mkdirSync(packAssetsDir, { recursive: true });
  fs.mkdirSync(artAssetsDir, { recursive: true });
  fs.mkdirSync(mejaAssetsDir, { recursive: true });
  fs.mkdirSync(resolvedOutDir, { recursive: true });

  // 1. Bundle engines.js for QuickJS
  await build({
    entryPoints: [entryFile],
    outfile: enginesOutFile,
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

  // 2. Ensure WebP covers and Meja cards exist in android-host/pack-assets/
  for (const [gameId, relSrc] of Object.entries(COVER_MAP)) {
    const srcPath = path.resolve(rootDir, relSrc);
    const destPath = path.resolve(artAssetsDir, `${gameId}_cover.webp`);
    convertToWebpIfNeeded(rootDir, srcPath, destPath, '688x384!');
  }

  const mejaSrcDir = path.resolve(rootDir, 'src/assets/images/meja_cards');
  if (fs.existsSync(mejaSrcDir)) {
    for (const fileName of fs.readdirSync(mejaSrcDir)) {
      if (fileName.endsWith('.jpg') || fileName.endsWith('.png')) {
        const baseName = fileName.replace(/\.(jpg|png)$/i, '');
        const destWebp = path.resolve(mejaAssetsDir, `${baseName}.webp`);
        convertToWebpIfNeeded(rootDir, path.resolve(mejaSrcDir, fileName), destWebp);
      }
    }
  }

  // 3. Read game-packs.json and gradle versionName
  if (!fs.existsSync(packsSource)) {
    throw new Error(`Missing source game packs JSON: ${packsSource}`);
  }
  const allPacks = JSON.parse(fs.readFileSync(packsSource, 'utf8'));
  const gradlePath = path.resolve(rootDir, 'android-host/app/build.gradle.kts');
  const gradleRaw = fs.existsSync(gradlePath) ? fs.readFileSync(gradlePath, 'utf8') : '';
  const versionMatch = gradleRaw.match(/versionName\s*=\s*"([^"]+)"/);
  const apkVersion = versionMatch ? versionMatch[1] : '1.3.4';

  // 4. Write core.zip
  const enginesBytes = fs.readFileSync(enginesOutFile);
  const coreZipBuf = buildZipBuffer([{ name: 'engines.js', data: enginesBytes }]);
  const coreSha = sha256Hex(coreZipBuf);
  const coreFile = 'core.zip';
  fs.writeFileSync(path.join(resolvedOutDir, coreFile), coreZipBuf);

  // 5. Write per-game <gameId>.zip packs
  /** @type {Record<string, PackEntry>} */
  const gamesManifest = {};
  for (const gameId of GAME_IDS) {
    const packObj = allPacks[gameId];
    if (!packObj) {
      throw new Error(`Missing game key "${gameId}" in public/api/lib/game-packs.json`);
    }
    const entries = [
      {
        name: 'pack.json',
        data: Buffer.from(JSON.stringify({ [gameId]: packObj }), 'utf8'),
      },
    ];

    const coverPath = path.resolve(artAssetsDir, `${gameId}_cover.webp`);
    if (fs.existsSync(coverPath)) {
      entries.push({
        name: `art/${gameId}_cover.webp`,
        data: fs.readFileSync(coverPath),
      });
    }

    if (gameId === 'meja_pembohong' && fs.existsSync(mejaAssetsDir)) {
      const cardFiles = fs
        .readdirSync(mejaAssetsDir)
        .filter((f) => f.endsWith('.webp'))
        .sort();
      for (const cardFile of cardFiles) {
        entries.push({
          name: `meja_cards/${cardFile}`,
          data: fs.readFileSync(path.join(mejaAssetsDir, cardFile)),
        });
      }
    }

    const zipBuf = buildZipBuffer(entries);
    const sha256 = sha256Hex(zipBuf);
    const fileName = `${gameId}.zip`;
    fs.writeFileSync(path.join(resolvedOutDir, fileName), zipBuf);

    gamesManifest[gameId] = {
      id: gameId,
      file: fileName,
      version: sha256.slice(0, 12),
      sha256,
      sizeBytes: zipBuf.length,
      jsonKey: gameId,
    };
  }

  // 6. Optional web-host.zip for non-APK browser guests in Android Host mode
  let webHostManifest = null;
  const candidateWebDir = webSourceDir
    ? path.resolve(rootDir, webSourceDir)
    : path.resolve(rootDir, 'out');
  if (fs.existsSync(path.join(candidateWebDir, 'index.html'))) {
    const webEntries = await collectFilesRecursive(candidateWebDir);
    if (webEntries.length > 0) {
      const webZipBuf = buildZipBuffer(webEntries);
      const webSha = sha256Hex(webZipBuf);
      const webFile = 'web-host.zip';
      fs.writeFileSync(path.join(resolvedOutDir, webFile), webZipBuf);
      webHostManifest = {
        id: 'web_host',
        file: webFile,
        version: webSha.slice(0, 12),
        sha256: webSha,
        sizeBytes: webZipBuf.length,
      };
    }
  }

  const manifest = {
    schemaVersion: 1,
    apkVersion,
    generatedAt: new Date().toISOString(),
    core: {
      id: 'core',
      file: coreFile,
      version: coreSha.slice(0, 12),
      sha256: coreSha,
      sizeBytes: coreZipBuf.length,
    },
    webHost: webHostManifest,
    games: gamesManifest,
  };

  fs.writeFileSync(
    path.join(resolvedOutDir, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n',
    'utf8',
  );

  // If building into public/downloads/packs and ./out exists, mirror into out/downloads/packs
  const defaultPublicDir = path.resolve(rootDir, 'public/downloads/packs');
  const outDownloadsPacks = path.resolve(rootDir, 'out/downloads/packs');
  if (resolvedOutDir === defaultPublicDir && fs.existsSync(path.resolve(rootDir, 'out'))) {
    fs.mkdirSync(outDownloadsPacks, { recursive: true });
    for (const fileName of fs.readdirSync(resolvedOutDir)) {
      fs.copyFileSync(
        path.join(resolvedOutDir, fileName),
        path.join(outDownloadsPacks, fileName),
      );
    }
  }

  return {
    outDir: resolvedOutDir,
    manifest,
  };
}

const isMain =
  typeof process !== 'undefined' &&
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname);

if (isMain) {
  const { outDir, webSourceDir } = parseCliArgs(process.argv.slice(2));
  const { outDir: targetDir, manifest } = await buildAndroidPacks({
    outDir,
    webSourceDir,
  });
  const gamesBytes = Object.values(manifest.games).reduce((acc, g) => acc + g.sizeBytes, 0);
  console.log(
    `Built Android packs in ${path.relative(process.cwd(), targetDir)}: ` +
      `core.zip (${(manifest.core.sizeBytes / 1024).toFixed(1)} KB), ` +
      `${Object.keys(manifest.games).length} game packs (${(gamesBytes / 1024).toFixed(1)} KB)` +
      (manifest.webHost
        ? `, web-host.zip (${(manifest.webHost.sizeBytes / 1024).toFixed(1)} KB)`
        : ' (no web-host.zip; out/ not present yet)'),
  );
}
