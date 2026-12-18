import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const SIZES = Array.of(16, 48, 128);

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

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function renderMatrixIcon(size) {
  const raw = Buffer.alloc(size * (1 + size * 4));
  const pad = Math.max(1, Math.round(size * 0.12));
  const border = Math.max(1, Math.round(size * 0.06));
  const cols = size === 16 ? 3 : 4;
  const inner = size - pad * 2;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * (1 + size * 4);
    raw[rowOffset] = 0;

    for (let x = 0; x < size; x++) {
      const px = rowOffset + 1 + x * 4;
      let r = 0;
      let g = 0;
      let b = 0;
      const a = 255;

      const inBorder =
        x >= pad &&
        x < size - pad &&
        y >= pad &&
        y < size - pad &&
        (x < pad + border ||
          x >= size - pad - border ||
          y < pad + border ||
          y >= size - pad - border);

      if (inBorder) {
        r = 0;
        g = 190;
        b = 55;
      } else if (x > pad + border && x < size - pad - border && y > pad + border && y < size - pad - border) {
        const relX = x - pad;
        const relY = y - pad;
        const colIdx = Math.floor((relX / inner) * cols);
        const colCenter = ((colIdx + 0.5) / cols) * inner;
        const halfBar = Math.max(1, size * 0.045);

        if (Math.abs(relX - colCenter) <= halfBar) {
          const headY = (((colIdx * 37 + 19) % 100) / 100) * (inner * 0.72) + inner * 0.2;
          const distFromHead = headY - relY;

          if (Math.abs(distFromHead) <= halfBar * 1.4) {
            r = 210;
            g = 255;
            b = 220;
          } else if (distFromHead > 0 && distFromHead < inner * 0.65) {
            const fade = 1 - distFromHead / (inner * 0.65);
            r = 0;
            g = Math.round(255 * fade);
            b = Math.round(70 * fade);
          }
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = a;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw)),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('icons', { recursive: true });
for (const size of SIZES) {
  writeFileSync(`icons/icon-${size}.png`, renderMatrixIcon(size));
}
console.log(`Generated icons: ${SIZES.map((s) => `icons/icon-${s}.png`).join(', ')}`);
