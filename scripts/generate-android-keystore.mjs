import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function parseArg(flag, fallback) {
  const idx = process.argv.indexOf(flag);
  if (idx !== -1 && process.argv[idx + 1]) {
    return process.argv[idx + 1];
  }
  return fallback;
}

const outPath = path.resolve(
  process.cwd(),
  parseArg('--out', '.secrets/yukmain-release.jks'),
);
const keyAlias = parseArg('--alias', 'yukmain');
const password = parseArg(
  '--password',
  crypto.randomBytes(18).toString('base64url'),
);

if (fs.existsSync(outPath)) {
  console.error(`Keystore already exists at ${outPath}.`);
  console.error('Remove it manually or pass --out <new-path> to avoid overwriting your signing key.');
  process.exit(1);
}

fs.mkdirSync(path.dirname(outPath), { recursive: true });

const keytoolArgs = [
  '-genkeypair',
  '-v',
  '-storetype',
  'PKCS12',
  '-keystore',
  outPath,
  '-alias',
  keyAlias,
  '-keyalg',
  'RSA',
  '-keysize',
  '2048',
  '-validity',
  '10000',
  '-storepass',
  password,
  '-keypass',
  password,
  '-dname',
  'CN=Yuk Main, O=Yuk Main, C=ID',
];

const res = spawnSync('keytool', keytoolArgs, { stdio: 'inherit' });
if (res.error || res.status !== 0) {
  console.error(
    'Failed to run keytool. Ensure Java JDK (17+) is installed and keytool is in PATH.',
  );
  process.exit(res.status || 1);
}

const base64 = fs.readFileSync(outPath).toString('base64');
const secretPayload = {
  base64,
  storePassword: password,
  keyAlias,
  keyPassword: password,
};

console.log('\n============================================================');
console.log('Keystore generated at:', outPath);
console.log('Add a GitHub Repository Secret named: YUK_MAIN_ANDROID_KEYSTORE');
console.log('Paste the JSON below as its exact value (keep this private!):\n');
console.log(JSON.stringify(secretPayload));
console.log('\n============================================================');
