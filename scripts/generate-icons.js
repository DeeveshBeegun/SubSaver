// scripts/generate-icons.js
//
// Dependency-free generator for the app's launcher / splash assets.
// Produces real branded PNGs (no external image tooling required) so the
// blank placeholder icons can be replaced. Run with:  node scripts/generate-icons.js
//
// Design: brand-purple background with an ascending white bar-chart mark
// (represents spending insights / savings). Swap the palette or mark below
// to rebrand, then re-run.

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const BRAND = [108, 99, 255];   // #6C63FF
const WHITE = [255, 255, 255];

// ---------- tiny PNG encoder ----------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

const crc32 = (buf) => {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
};

const encodePNG = (w, h, pixels) => {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;   // bit depth
  ihdr[9] = 6;   // color type RGBA
  // 10,11,12 = compression, filter, interlace = 0
  // raw scanlines: filter byte (0) per row + RGBA
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    pixels.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
};

// ---------- drawing ----------

const canvas = (w, h, [r, g, b], a = 255) => {
  const buf = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    buf[i * 4] = r; buf[i * 4 + 1] = g; buf[i * 4 + 2] = b; buf[i * 4 + 3] = a;
  }
  return buf;
};

const fillRect = (buf, w, x0, y0, rw, rh, [r, g, b], a = 255) => {
  for (let y = y0; y < y0 + rh; y++) {
    for (let x = x0; x < x0 + rw; x++) {
      const i = (y * w + x) * 4;
      buf[i] = r; buf[i + 1] = g; buf[i + 2] = b; buf[i + 3] = a;
    }
  }
};

// Ascending bar-chart mark, centered on (cx, baseline), scaled by `s`.
const drawMark = (buf, w, cx, baseline, s, color) => {
  const barW = Math.round(70 * s);
  const gap = Math.round(40 * s);
  const heights = [140, 220, 300, 380].map(v => Math.round(v * s));
  const totalW = barW * 4 + gap * 3;
  let x = Math.round(cx - totalW / 2);
  for (const hgt of heights) {
    fillRect(buf, w, x, baseline - hgt, barW, hgt, color);
    x += barW + gap;
  }
  // baseline accent
  fillRect(buf, w, Math.round(cx - totalW / 2), baseline + Math.round(24 * s), totalW, Math.round(16 * s), color);
};

// ---------- outputs ----------

const ASSETS = path.join(__dirname, '..', 'assets');
const write = (name, buf) => {
  fs.writeFileSync(path.join(ASSETS, name), buf);
  console.log(`  ✓ ${name} (${(buf.length / 1024).toFixed(1)} KB)`);
};

console.log('Generating assets…');

// Baseline that vertically centers the mark's bounding box on `cy` for scale `s`.
const centredBaseline = (cy, s) => Math.round(cy + 170 * s);

// icon.png — opaque brand square with mark (iOS/Android launcher source)
{
  const W = 1024, s = 1.15;
  const buf = canvas(W, W, BRAND);
  drawMark(buf, W, W / 2, centredBaseline(W / 2, s), s, WHITE);
  write('icon.png', encodePNG(W, W, buf));
}

// adaptive-icon.png — opaque brand foreground with the mark kept inside the
// central safe zone (~66%), so Android's mask never clips the mark and the
// foreground is always visible regardless of launcher shape.
{
  const W = 1024, s = 0.78;
  const buf = canvas(W, W, BRAND);
  drawMark(buf, W, W / 2, centredBaseline(W / 2, s), s, WHITE);
  write('adaptive-icon.png', encodePNG(W, W, buf));
}

// splash.png — brand background with centred mark
{
  const W = 1242, H = 2436;
  const buf = canvas(W, H, BRAND);
  drawMark(buf, W, W / 2, Math.round(H / 2 + 190), 1.1, WHITE);
  write('splash.png', encodePNG(W, H, buf));
}

console.log('Done.');
