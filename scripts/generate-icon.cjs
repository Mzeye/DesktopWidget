const { writeFileSync } = require('fs');
const zlib = require('zlib');

const SIZE = 256;

function crc32(buf) {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    table[n] = c;
  }
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = table[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}

function createPNG(width, height, pixels) {
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    const off = y * (1 + width * 4);
    raw[off] = 0;
    for (let x = 0; x < width; x++) {
      const px = pixels[y * width + x];
      const p = off + 1 + x * 4;
      raw[p] = px[0]; raw[p + 1] = px[1]; raw[p + 2] = px[2]; raw[p + 3] = px[3];
    }
  }
  const deflated = zlib.deflateSync(raw);
  const chunks = [];
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0); ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  chunks.push(['IHDR', ihdr]);
  chunks.push(['IDAT', deflated]);
  chunks.push(['IEND', Buffer.alloc(0)]);
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  let len = 8;
  for (const [, d] of chunks) len += 4 + 4 + d.length + 4;
  const out = Buffer.alloc(len);
  sig.copy(out, 0);
  let off = 8;
  for (const [type, data] of chunks) {
    out.writeUInt32BE(data.length, off);
    out.write(type, off + 4, 4, 'ascii');
    data.copy(out, off + 8);
    const cd = Buffer.alloc(4 + data.length);
    cd.write(type, 0, 4, 'ascii');
    data.copy(cd, 4);
    out.writeUInt32BE(crc32(cd), off + 8 + data.length);
    off += 4 + 4 + data.length + 4;
  }
  return out;
}

const pixels = [];
const cx = SIZE / 2, cy = SIZE / 2;
for (let y = 0; y < SIZE; y++) {
  for (let x = 0; x < SIZE; x++) {
    const rx = Math.max(0, Math.abs(x - cx) - cx + 40);
    const ry = Math.max(0, Math.abs(y - cy) - cy + 40);
    const cr = Math.sqrt(rx * rx + ry * ry);
    if (cr < 36) {
      const g = 1 - Math.min(1, cr / 36);
      let r = Math.round(140 + 80 * g), gr = Math.round(165 + 65 * g), b = Math.round(188 + 52 * g);
      const dd = Math.abs(x - cx) + Math.abs(y - cy);
      if (dd < SIZE * 0.35) {
        const da = 0.25 * (1 - dd / (SIZE * 0.35));
        r = Math.round(r + (255 - r) * da);
        gr = Math.round(gr + (255 - gr) * da);
        b = Math.round(b + (255 - b) * da);
      }
      const edge = cr - 32;
      const a = edge > 0 ? Math.max(0, Math.round(255 * (1 - edge / 4))) : 255;
      pixels.push([r, gr, b, a]);
    } else {
      pixels.push([0, 0, 0, 0]);
    }
  }
}

const png = createPNG(SIZE, SIZE, pixels);
writeFileSync('build/icon.png', png);
console.log('Icon created: build/icon.png (' + png.length + ' bytes)');
