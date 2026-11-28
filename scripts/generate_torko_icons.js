/**
 * Generador de íconos Torko — puro Node (sin dependencias).
 *
 * Diseño (por indicación del usuario):
 *  - Fondo cuadrado #121417
 *  - Engranaje sólido de 8 dientes #FF6B1A, ~60% del ancho del ícono
 *  - Letra T mayúscula, gruesa, recta, #121417, ~50% del tamaño del engranaje
 *  - Sin sombras, degradados ni brillos
 *
 * Genera: icon.png, android-icon-foreground.png, android-icon-background.png,
 *         android-icon-monochrome.png, splash-icon.png, favicon.png, logo_torco.svg
 */

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const ASSETS = path.join(__dirname, '..', 'assets', 'images');

// ─── Parámetros del diseño ──────────────────────────────────────────────────
const BG = [18, 20, 23];        // #121417
const ORANGE = [255, 107, 26];  // #FF6B1A
const WHITE = [255, 255, 255];

const GEAR_RATIO = 0.60;        // engranaje = 60% del ancho
const T_RATIO = 0.50;           // T = 50% del engranaje
const TEETH = 8;
const TOOTH_FRACTION = 0.36;    // fracción angular del diente dentro de su sector
const BODY_RATIO = 0.74;        // radio del cuerpo vs radio exterior

// ─── Geometría de prueba de pertenencia (en coordenadas unitarias del lienzo) ─
function insideGear(px, py, size) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = px + 0.5 - cx;
  const dy = py + 0.5 - cy;
  const r = Math.hypot(dx, dy);
  const rOut = (size * GEAR_RATIO) / 2;
  const rIn = rOut * BODY_RATIO;

  if (r > rOut) return false;
  if (r <= rIn) return true;

  // Dientes: sectores angulares
  const sector = (Math.PI * 2) / TEETH;
  let theta = Math.atan2(dy, dx);
  if (theta < 0) theta += Math.PI * 2;
  const s = ((theta + sector / 2) % sector) / sector; // 0..1 centrado
  return Math.abs(s - 0.5) <= TOOTH_FRACTION / 2;
}

function insideT(px, py, size) {
  const cx = size / 2;
  const cy = size / 2;
  const dx = px + 0.5 - cx;
  const dy = py + 0.5 - cy;
  const gearOuter = (size * GEAR_RATIO) / 2;
  const tH = gearOuter * T_RATIO;       // altura total de la T
  const barH = tH * 0.20;               // grosor de la barra horizontal
  const stemW = tH * 0.20;              // grosor del tronco
  const tTop = -tH / 2;
  const tBottom = tH / 2;

  // Barra horizontal
  if (dy >= tTop && dy <= tTop + barH && Math.abs(dx) <= tH / 2) return true;
  // Tronco vertical
  if (dy >= tTop && dy <= tBottom && Math.abs(dx) <= stemW / 2) return true;
  return false;
}

// ─── Render con anti-aliasing (2×2 submuestras por píxel final) ─────────────
function render(size, { bgColor = null, gearColor = ORANGE, tColor = BG }) {
  const buf = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let r = 0, g = 0, b = 0, a = 0;
      for (let sy = 0; sy < 2; sy++) {
        for (let sx = 0; sx < 2; sx++) {
          const fx = x + (sx + 0.5) / 2;
          const fy = y + (sy + 0.5) / 2;
          if (insideT(fx, fy, size)) {
            r += tColor[0]; g += tColor[1]; b += tColor[2]; a += 255;
          } else if (insideGear(fx, fy, size)) {
            r += gearColor[0]; g += gearColor[1]; b += gearColor[2]; a += 255;
          } else if (bgColor) {
            r += bgColor[0]; g += bgColor[1]; b += bgColor[2]; a += 255;
          }
        }
      }
      const i = (y * size + x) * 4;
      buf[i] = Math.round(r / 4);
      buf[i + 1] = Math.round(g / 4);
      buf[i + 2] = Math.round(b / 4);
      buf[i + 3] = Math.round(a / 4);
    }
  }
  return buf;
}

// ─── Codificador PNG ────────────────────────────────────────────────────────
const CRC_TABLE = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c;
  }
  return t;
})();

function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePNG(rgba, size) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // color type RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  // Scanlines con filtro 0
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    rgba.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ─── Generación ─────────────────────────────────────────────────────────────
function write(name, size, opts) {
  const png = encodePNG(render(size, opts), size);
  fs.writeFileSync(path.join(ASSETS, name), png);
  console.log(`✓ ${name} (${size}×${size})`);
}

console.log('Generando íconos Torko...');

// Ícono principal (cuadrado completo)
write('icon.png', 1024, { bgColor: BG });

// Ícono adaptativo Android: capa frontal (transparente) + capa de fondo sólida
write('android-icon-foreground.png', 1024, { bgColor: null });
write('android-icon-background.png', 1024, { bgColor: BG, gearColor: BG, tColor: BG });

// Ícono monocromo (Android 13+ themed icons)
write('android-icon-monochrome.png', 1024, { bgColor: null, gearColor: WHITE, tColor: WHITE });

// Splash (transparente, se coloca sobre fondo #121417)
write('splash-icon.png', 512, { bgColor: null });

// Favicon web
write('favicon.png', 48, { bgColor: BG });

// ─── SVG fuente (logo_torco.svg) ────────────────────────────────────────────
function buildSVG() {
  const S = 1024;
  const c = S / 2;
  const rOut = (S * GEAR_RATIO) / 2;
  const rIn = rOut * BODY_RATIO;
  const tH = rOut * 2 * T_RATIO;
  const barH = tH * 0.20;
  const stemW = tH * 0.20;

  const toothW = 2 * rOut * Math.sin((Math.PI / TEETH) * (TOOTH_FRACTION / 2)) * 2;
  const toothH = rOut - rIn;

  let teeth = '';
  for (let i = 0; i < TEETH; i++) {
    const angle = i * (360 / TEETH);
    teeth += `    <rect x="${(c - toothW / 2).toFixed(2)}" y="${(c - rOut).toFixed(2)}" width="${toothW.toFixed(2)}" height="${toothH.toFixed(2)}" fill="#FF6B1A" transform="rotate(${angle} ${c} ${c})"/>\n`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}">
  <title>Torko — logo</title>
  <rect width="${S}" height="${S}" fill="#121417"/>
  <g>
${teeth}    <circle cx="${c}" cy="${c}" r="${rIn.toFixed(2)}" fill="#FF6B1A"/>
  </g>
  <g fill="#121417">
    <rect x="${(c - tH / 2).toFixed(2)}" y="${(c - tH / 2).toFixed(2)}" width="${tH.toFixed(2)}" height="${barH.toFixed(2)}"/>
    <rect x="${(c - stemW / 2).toFixed(2)}" y="${(c - tH / 2).toFixed(2)}" width="${stemW.toFixed(2)}" height="${tH.toFixed(2)}"/>
  </g>
</svg>
`;
}

fs.writeFileSync(path.join(ASSETS, 'logo_torco.svg'), buildSVG());
console.log('✓ logo_torco.svg');
console.log('Listo.');
