import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { buildAndroidPacks } from '../build-android-packs.mjs';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir && fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  }
});

describe('buildAndroidPacks', () => {
  it('emits core.zip, 10 per-game zips, valid sha256 manifest, and keeps apk assets barebone', async () => {
    const tmpOut = fs.mkdtempSync(path.join(os.tmpdir(), 'yukmain-packs-test-'));
    tempDirs.push(tmpOut);

    const { outDir, manifest } = await buildAndroidPacks({
      rootDir: process.cwd(),
      outDir: tmpOut,
      webSourceDir: path.join(tmpOut, 'nonexistent-out'),
    });

    expect(outDir).toBe(tmpOut);
    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.core.file).toBe('core.zip');
    expect(manifest.core.sha256).toHaveLength(64);

    const coreBuf = fs.readFileSync(path.join(tmpOut, manifest.core.file));
    expect(coreBuf[0]).toBe(0x50); // 'P'
    expect(coreBuf[1]).toBe(0x4b); // 'K'
    expect(crypto.createHash('sha256').update(coreBuf).digest('hex')).toBe(manifest.core.sha256);
    expect(coreBuf.length).toBe(manifest.core.sizeBytes);

    const gameIds = Object.keys(manifest.games);
    expect(gameIds).toHaveLength(10);

    for (const id of gameIds) {
      const entry = manifest.games[id];
      const zipPath = path.join(tmpOut, entry.file);
      expect(fs.existsSync(zipPath)).toBe(true);
      const buf = fs.readFileSync(zipPath);
      expect(buf[0]).toBe(0x50);
      expect(buf[1]).toBe(0x4b);
      expect(buf.length).toBe(entry.sizeBytes);
      expect(crypto.createHash('sha256').update(buf).digest('hex')).toBe(entry.sha256);
      // Every per-game zip stays well below InfinityFree 10 MB cap
      expect(buf.length).toBeLessThan(2 * 1024 * 1024);
    }

    const apkAssetsDir = path.resolve(process.cwd(), 'android-host/app/src/main/assets');
    for (const forbidden of ['engines.js', 'game-packs.json', 'art', 'meja_cards', 'web']) {
      expect(fs.existsSync(path.join(apkAssetsDir, forbidden))).toBe(false);
    }
  });
});
