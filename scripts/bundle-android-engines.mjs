import { buildAndroidPacks } from './build-android-packs.mjs';

const { manifest } = await buildAndroidPacks();
console.log(
  `Prepared QuickJS engine & split Android packs (core.zip ${(manifest.core.sizeBytes / 1024).toFixed(1)} KB, APK assets kept barebone).`,
);
