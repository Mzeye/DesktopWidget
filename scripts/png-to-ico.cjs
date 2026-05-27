// Convert build/icon.png to build/icon.ico (BMP format for NSIS compatibility)
const fs = require('fs');
const zlib = require('zlib');

const png = fs.readFileSync('build/icon.png');

// Parse PNG to get raw pixels
function parsePNG(buf) {
  let pos = 8; // skip signature
  let width, height, bitDepth, colorType;
  const chunks = [];

  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.slice(pos + 8, pos + 8 + len);
    pos += 12 + len;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      if (bitDepth !== 8 || colorType !== 6) {
        throw new Error('PNG must be 8-bit RGBA');
      }
    } else if (type === 'IDAT') {
      chunks.push(data);
    }
  }

  // Decompress IDAT
  const compressed = Buffer.concat(chunks);
  const raw = zlib.inflateSync(compressed);

  // Parse scanlines (filter byte + pixels per row)
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++) {
    const rowOff = y * (1 + width * 4);
    const filter = raw[rowOff];
    const prevRow = y > 0 ? pixels.slice((y - 1) * width * 4, (y - 1) * width * 4 + width * 4) : null;

    for (let x = 0; x < width; x++) {
      const srcOff = rowOff + 1 + x * 4;
      let r = raw[srcOff], g = raw[srcOff + 1], b = raw[srcOff + 2], a = raw[srcOff + 3];

      // Unfilter
      if (filter === 1) { // Sub
        if (x > 0) {
          const prevOff = (y * width + x - 1) * 4;
          r = (r + pixels[prevOff]) & 0xFF;
          g = (g + pixels[prevOff + 1]) & 0xFF;
          b = (b + pixels[prevOff + 2]) & 0xFF;
          a = (a + pixels[prevOff + 3]) & 0xFF;
        }
      } else if (filter === 2 && prevRow) { // Up
        const upOff = x * 4;
        r = (r + prevRow[upOff]) & 0xFF;
        g = (g + prevRow[upOff + 1]) & 0xFF;
        b = (b + prevRow[upOff + 2]) & 0xFF;
        a = (a + prevRow[upOff + 3]) & 0xFF;
      }

      const dstOff = (y * width + x) * 4;
      pixels[dstOff] = r;
      pixels[dstOff + 1] = g;
      pixels[dstOff + 2] = b;
      pixels[dstOff + 3] = a;
    }
  }
  return { width, height, pixels };
}

// Create BMP DIB (Device Independent Bitmap) with alpha channel (32-bit)
function createBMP(width, height, pixels) {
  // BMP file: header (14) + DIB header (some version) + pixel data (BGRA, bottom-up)
  const rowSize = width * 4;
  const pixelDataSize = rowSize * height;
  const fileSize = 14 + 124 + pixelDataSize; // BITMAPV5HEADER is 124 bytes

  const buf = Buffer.alloc(fileSize);

  // BMP file header
  let off = 0;
  buf.write('BM', off, 2, 'ascii'); off += 2;
  buf.writeUInt32LE(fileSize, off); off += 4;
  buf.writeUInt16LE(0, off); off += 2; // reserved
  buf.writeUInt16LE(0, off); off += 2; // reserved
  buf.writeUInt32LE(14 + 124, off); off += 4; // pixel offset

  // DIB header (BITMAPV5HEADER = 124 bytes)
  buf.writeUInt32LE(124, off); off += 4; // header size
  buf.writeInt32LE(width, off); off += 4;
  buf.writeInt32LE(-height, off); off += 4; // negative = top-down
  buf.writeUInt16LE(1, off); off += 2; // planes
  buf.writeUInt16LE(32, off); off += 2; // bpp
  buf.writeUInt32LE(3, off); off += 4; // compression = BI_BITFIELDS
  buf.writeUInt32LE(pixelDataSize, off); off += 4;
  buf.writeInt32LE(2835, off); off += 4; // 72 DPI
  buf.writeInt32LE(2835, off); off += 4;
  buf.writeUInt32LE(0, off); off += 4; // colors
  buf.writeUInt32LE(0, off); off += 4; // important colors
  // Bitfield masks (BGRA)
  buf.writeUInt32LE(0x00FF0000, off); off += 4; // Red
  buf.writeUInt32LE(0x0000FF00, off); off += 4; // Green
  buf.writeUInt32LE(0x000000FF, off); off += 4; // Blue
  buf.writeUInt32LE(0xFF000000, off); off += 4; // Alpha
  buf.write('sRGB', off, 4, 'ascii'); off += 4; // color space type
  // CIEXYZTRIPLE (unused)
  for (let i = 0; i < 36; i++) { buf[off++] = 0; }
  buf.writeUInt32LE(0, off); off += 4; // gamma red
  buf.writeUInt32LE(0, off); off += 4; // gamma green
  buf.writeUInt32LE(0, off); off += 4; // gamma blue
  buf.writeUInt32LE(0, off); off += 4; // intent
  buf.writeUInt32LE(0, off); off += 4; // profile data
  buf.writeUInt32LE(0, off); off += 4; // profile size
  buf.writeUInt32LE(0, off); off += 4; // reserved

  // Pixel data (BGRA, bottom-up — but we used negative height to make it top-down)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const p = (y * width + x) * 4;
      buf[off++] = pixels[p + 2]; // B
      buf[off++] = pixels[p + 1]; // G
      buf[off++] = pixels[p];     // R
      buf[off++] = pixels[p + 3]; // A
    }
  }

  return buf;
}

// Create ICO from BMP data (single image)
function createICO(bmp, width, height) {
  const imageSize = bmp.length;
  const icoSize = 6 + 16 + imageSize;
  const buf = Buffer.alloc(icoSize);

  // ICO header
  buf.writeUInt16LE(0, 0); // reserved
  buf.writeUInt16LE(1, 2); // type (ICO)
  buf.writeUInt16LE(1, 4); // count

  // ICO dir entry
  buf[6] = width >= 256 ? 0 : width;
  buf[7] = height >= 256 ? 0 : height;
  buf[8] = 0; // palette
  buf[9] = 0; // reserved
  buf.writeUInt16LE(1, 10); // color planes
  buf.writeUInt16LE(32, 12); // bpp
  buf.writeUInt32LE(imageSize, 14); // size
  buf.writeUInt32LE(22, 18); // offset = 6 + 16

  bmp.copy(buf, 22);
  return buf;
}

try {
  const { width, height, pixels } = parsePNG(png);
  console.log(`Parsed PNG: ${width}x${height}`);

  const bmp = createBMP(width, height, pixels);
  const ico = createICO(bmp, width, height);
  fs.writeFileSync('build/icon.ico', ico);
  console.log(`Created icon.ico (${ico.length} bytes)`);
} catch (e) {
  console.error('Error:', e.message);
  process.exit(1);
}
