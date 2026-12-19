import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, posix, relative } from 'node:path';
import { deflateRawSync } from 'node:zlib';

// Ensure fresh icons, vendored engine, and compiled JS
execSync('npm run build', { stdio: 'inherit' });

const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const version = pkg.version || '1.0.0';

const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c;
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc = crcTable[(crc ^ buf[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toDosTimeDate(date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime =
    ((date.getHours() & 0x1f) << 11) |
    ((date.getMinutes() & 0x3f) << 5) |
    ((Math.floor(date.getSeconds() / 2)) & 0x1f);
  const dosDate =
    (((year - 1980) & 0x7f) << 9) |
    (((date.getMonth() + 1) & 0x0f) << 5) |
    (date.getDate() & 0x1f);
  return { dosTime, dosDate };
}

function buildZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.zipPath, 'utf8');
    const rawData = readFileSync(entry.diskPath);
    const compressed = deflateRawSync(rawData, { level: 9 });
    const checksum = crc32(rawData);
    const { dosTime, dosDate } = toDosTimeDate(entry.mtime);

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0x0800, 6);
    localHeader.writeUInt16LE(8, 8);
    localHeader.writeUInt16LE(dosTime, 10);
    localHeader.writeUInt16LE(dosDate, 12);
    localHeader.writeUInt32LE(checksum, 14);
    localHeader.writeUInt32LE(compressed.length, 18);
    localHeader.writeUInt32LE(rawData.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, compressed);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0x0800, 8);
    centralHeader.writeUInt16LE(8, 10);
    centralHeader.writeUInt16LE(dosTime, 12);
    centralHeader.writeUInt16LE(dosDate, 14);
    centralHeader.writeUInt32LE(checksum, 16);
    centralHeader.writeUInt32LE(compressed.length, 20);
    centralHeader.writeUInt32LE(rawData.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + compressed.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const endRecord = Buffer.alloc(22);
  endRecord.writeUInt32LE(0x06054b50, 0);
  endRecord.writeUInt16LE(0, 4);
  endRecord.writeUInt16LE(0, 6);
  endRecord.writeUInt16LE(entries.length, 8);
  endRecord.writeUInt16LE(entries.length, 10);
  endRecord.writeUInt32LE(centralDir.length, 12);
  endRecord.writeUInt32LE(offset, 16);
  endRecord.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, endRecord]);
}

function collectEntries(targets, filterFn = () => true) {
  const results = [];

  function walk(currentPath) {
    if (!existsSync(currentPath)) return;
    const stats = statSync(currentPath);

    if (stats.isDirectory()) {
      const children = readdirSync(currentPath).sort();
      for (const child of children) {
        walk(join(currentPath, child));
      }
      return;
    }

    const rel = relative('.', currentPath).split('\\').join(posix.sep);
    if (!filterFn(rel)) return;

    results.push({
      diskPath: currentPath,
      zipPath: rel,
      mtime: stats.mtime,
    });
  }

  for (const target of targets) {
    walk(target);
  }

  return results;
}

mkdirSync('release', { recursive: true });

// 1. Store Extension Package (Chrome Web Store, Edge Add-ons, Firefox AMO)
const mv3Targets = Array.of('manifest.json', 'newtab.html', 'dist', 'styles', 'vendor', 'icons');
const mv3Entries = collectEntries(mv3Targets, (rel) => !rel.endsWith('.map'));
const mv3ZipPath = `release/digital-rain-extension-v${version}-mv3.zip`;
writeFileSync(mv3ZipPath, buildZip(mv3Entries));

// 2. Firefox AMO Source Code Archive (for human reviewer build verification)
const sourceTargets = Array.of(
  'manifest.json',
  'newtab.html',
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'README.md',
  'CHANGELOG.md',
  'LICENSE',
  'src',
  'scripts',
  'styles',
);
const sourceEntries = collectEntries(sourceTargets);
const sourceZipPath = `release/digital-rain-extension-v${version}-source.zip`;
writeFileSync(sourceZipPath, buildZip(sourceEntries));

console.log(`Packaged ${mv3ZipPath} (${mv3Entries.length} files)`);
console.log(`Packaged ${sourceZipPath} (${sourceEntries.length} files)`);
