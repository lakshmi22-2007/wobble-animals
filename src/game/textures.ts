import * as THREE from 'three';

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  anisotropy = 4,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

/** Soft plush fur micro-fiber bump map for velvety toy animal rendering. */
export function createPlushBumpTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle layered fuzzy tufts
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 4800; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const len = 3 + rand() * 5;
    const ang = -Math.PI * 0.5 + (rand() - 0.5) * 0.9;
    const v = 90 + Math.floor(rand() * 115);
    ctx.strokeStyle = `rgb(${v},${v},${v})`;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
  return finalizeTexture(canvas, false, 3, 3, anisotropy);
}

/** Ginger tabby fur texture for Macchiato matching image_e6e58878.png. */
export function createTabbyFurTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#f39c44';
  ctx.fillRect(0, 0, 256, 256);

  // Soft warm tabby stripes
  ctx.fillStyle = '#d96c1f';
  for (let y = 16; y < 256; y += 36) {
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(64, y - 10, 128, y + 12, 256, y - 4);
    ctx.lineTo(256, y + 10);
    ctx.bezierCurveTo(128, y + 24, 64, y + 4, 0, y + 14);
    ctx.closePath();
    ctx.fill();
  }
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffe6b8';
  for (let y = 0; y < 256; y += 36) {
    ctx.fillRect(0, y, 256, 6);
  }
  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Soft cream-to-brown fur gradient for Otta matching image_35fe7ed6.png. */
export function createOtterFurTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#d8c2a5');
  grad.addColorStop(0.35, '#b89674');
  grad.addColorStop(0.75, '#8c6b50');
  grad.addColorStop(1.0, '#6e523c');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Bold orange-and-brown plush tiger stripes texture for Tiger. */
export function createTigerFurTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#f29032';
  ctx.fillRect(0, 0, 256, 256);

  // Dark chocolate tapered tiger stripes across head, cheeks & back
  ctx.fillStyle = '#3d2210';
  const rows = [22, 62, 104, 146, 188, 228];
  for (let idx = 0; idx < rows.length; idx++) {
    const y = rows[idx];
    const phase = idx % 2 === 0 ? 0 : 18;
    ctx.beginPath();
    ctx.moveTo(0, y - 5);
    ctx.quadraticCurveTo(64 + phase, y + 10, 128, y - 2);
    ctx.quadraticCurveTo(192 - phase, y - 14, 256, y + 4);
    ctx.lineTo(256, y + 16);
    ctx.quadraticCurveTo(192 - phase, y - 2, 128, y + 11);
    ctx.quadraticCurveTo(64 + phase, y + 22, 0, y + 8);
    ctx.closePath();
    ctx.fill();
  }
  // Subtle forehead chevron highlight
  ctx.fillStyle = '#ffbe6e';
  ctx.globalAlpha = 0.25;
  ctx.fillRect(0, 84, 256, 14);
  ctx.globalAlpha = 1;
  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Black bandana texture with a crisp tiny white skull emblem for Punk Pig. */
export function createSkullBandanaTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#1b1d24';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle fabric stitch line
  ctx.strokeStyle = '#363b47';
  ctx.lineWidth = 4;
  ctx.setLineDash([12, 10]);
  ctx.strokeRect(10, 10, 236, 236);
  ctx.setLineDash([]);

  // Cute tiny white skull emblem centered
  ctx.fillStyle = '#f8f9fc';
  ctx.beginPath();
  ctx.arc(128, 114, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(102, 134, 52, 34);
  ctx.fillStyle = '#1b1d24';
  ctx.beginPath();
  ctx.arc(112, 116, 11, 0, Math.PI * 2);
  ctx.arc(144, 116, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(128, 128);
  ctx.lineTo(122, 140);
  ctx.lineTo(134, 140);
  ctx.closePath();
  ctx.fill();
  // Teeth slots
  ctx.fillRect(114, 152, 5, 16);
  ctx.fillRect(126, 152, 5, 16);
  ctx.fillRect(138, 152, 5, 16);

  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Sunlit weathered limestone flagstone floor with lush green moss in the seams for Mossy Ruins. */
export function createMossyStoneTileTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  // Rich chartreuse-green mossy mortar base
  ctx.fillStyle = '#689932';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 4099;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const cols = 4;
  const rows = 4;
  const tileW = 512 / cols;
  const tileH = 512 / rows;

  const stoneTones = ['#b4baa9', '#a8b09e', '#9fa694', '#bcc2b2', '#adb4a3'];

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const gap = 5 + rand() * 3.5;
      const x = c * tileW + gap;
      const y = r * tileH + gap;
      const w = tileW - gap * 2;
      const h = tileH - gap * 2;

      // Grounded dark moss shadow inside seam
      ctx.fillStyle = '#4c7521';
      ctx.fillRect(x + 2, y + 3, w, h);

      ctx.fillStyle = stoneTones[Math.floor(rand() * stoneTones.length)];
      ctx.fillRect(x, y, w, h);

      // Soft warm sunlit top-left highlight & deeper bottom-right bevel
      ctx.fillStyle = 'rgba(255,252,232,0.22)';
      ctx.fillRect(x, y, w, 5);
      ctx.fillRect(x, y, 5, h);
      ctx.fillStyle = 'rgba(62,70,56,0.24)';
      ctx.fillRect(x, y + h - 6, w, 6);
      ctx.fillRect(x + w - 5, y, 5, h);

      // Subtle weathered speckles & moss tufts creeping onto edges
      for (let m = 0; m < 6; m++) {
        if (rand() < 0.7) {
          ctx.fillStyle = rand() < 0.5 ? 'rgba(104,158,48,0.5)' : 'rgba(78,124,36,0.44)';
          ctx.beginPath();
          ctx.arc(x + rand() * w, y + (rand() < 0.5 ? 4 : h - 4), 5 + rand() * 10, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      // Subtle limestone surface grain
      ctx.fillStyle = 'rgba(70,76,64,0.08)';
      for (let d = 0; d < 6; d++) {
        ctx.fillRect(x + 8 + rand() * (w - 16), y + 8 + rand() * (h - 16), 3 + rand() * 8, 2 + rand() * 5);
      }
    }
  }
  return finalizeTexture(canvas, true, 3.2, 2.2, anisotropy);
}

/** Weathered carved limestone pillar texture with bold ancient rune glyphs. */
export function createRunePillarTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#adb3a4';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal weathered stone bands
  ctx.fillStyle = '#8b9282';
  ctx.fillRect(0, 0, 256, 20);
  ctx.fillRect(0, 118, 256, 12);
  ctx.fillRect(0, 236, 256, 20);

  // Rich moss gradient creeping up the base
  const moss = ctx.createLinearGradient(0, 175, 0, 256);
  moss.addColorStop(0, 'rgba(94,146,42,0)');
  moss.addColorStop(1, 'rgba(94,146,42,0.72)');
  ctx.fillStyle = moss;
  ctx.fillRect(0, 175, 256, 81);

  // Bold recessed carved sun / totem face panel
  ctx.strokeStyle = '#687061';
  ctx.lineWidth = 8;
  ctx.strokeRect(38, 30, 180, 188);
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(128, 92, 34, 0, Math.PI * 2);
  ctx.stroke();
  // Sun rays
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 38, 92 + Math.sin(a) * 38);
    ctx.lineTo(128 + Math.cos(a) * 52, 92 + Math.sin(a) * 52);
    ctx.stroke();
  }
  // Lower totem geometric motif
  ctx.strokeRect(72, 146, 112, 52);
  ctx.beginPath();
  ctx.moveTo(128, 146);
  ctx.lineTo(128, 198);
  ctx.moveTo(72, 172);
  ctx.lineTo(184, 172);
  ctx.stroke();

  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Lush sunlit meadow grass surrounding the Mossy Ruins courtyard. */
export function createMeadowGrassTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#6ba338';
  ctx.fillRect(0, 0, 512, 512);

  let seed = 8821;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 72; i++) {
    ctx.fillStyle = rand() < 0.48 ? 'rgba(136,192,62,0.42)' : 'rgba(66,114,34,0.34)';
    ctx.beginPath();
    ctx.ellipse(rand() * 512, rand() * 512, 24 + rand() * 48, 14 + rand() * 28, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  return finalizeTexture(canvas, true, 6, 6, anisotropy);
}

/** Riveted silver aircraft wing panel texture for Broken Arrow. */
export function createBomberWingTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#bac4d2';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle brushed aluminum sheen streaks
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let i = 0; i < 40; i++) {
    ctx.fillRect(0, i * 13, 512, 3);
  }

  // Panel grid seams
  ctx.strokeStyle = '#6f7c8e';
  ctx.lineWidth = 3;
  for (let x = 0; x <= 512; x += 128) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  // Rivets along panel seams
  ctx.fillStyle = '#8b97a8';
  for (let x = 0; x < 512; x += 128) {
    for (let y = 16; y < 512; y += 24) {
      ctx.beginPath();
      ctx.arc(x + 10, y, 2.5, 0, Math.PI * 2);
      ctx.arc(x + 118, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return finalizeTexture(canvas, true, 2, 1, anisotropy);
}

/** Dark slate riveted submarine deck with subtle puzzle seams for Typhoon. */
export function createSubmarineDeckTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#475066';
  ctx.fillRect(0, 0, 512, 512);

  // Slight tonal panel variation
  const tones = ['#4b556d', '#434c62', '#4f5971', '#454e65'];
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      ctx.fillStyle = tones[(gx + gy * 2) % tones.length];
      ctx.fillRect(gx * 128 + 2, gy * 128 + 2, 124, 124);
    }
  }

  // Seam lines
  ctx.strokeStyle = '#2d3343';
  ctx.lineWidth = 4;
  for (let i = 0; i <= 512; i += 128) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Yellow caution bolt dots matching image_9a80bb25.png
  ctx.fillStyle = '#f2bf38';
  for (let gx = 0; gx < 4; gx++) {
    for (let gy = 0; gy < 4; gy++) {
      const cx = gx * 128 + 64;
      const cy = gy * 128 + 64;
      const offsets = [
        [-48, -48],
        [48, -48],
        [-48, 48],
        [48, 48],
      ];
      for (const [ox, oy] of offsets) {
        ctx.beginPath();
        ctx.arc(cx + ox, cy + oy, 3.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  return finalizeTexture(canvas, true, 2.5, 1.5, anisotropy);
}

/** Sunlit turquoise ocean wave texture with soft layered ribbons & sparkles. */
export function createOceanCausticsTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#1998c2';
  ctx.fillRect(0, 0, 512, 512);

  // Broad undulating sunlit wave bands (tileable seamlessly horizontally)
  const waveBands = [
    { y: 64, amp: 14, freq: 1, color: '#24abd6', alpha: 0.55, h: 48 },
    { y: 176, amp: 18, freq: 2, color: '#1482ab', alpha: 0.42, h: 56 },
    { y: 290, amp: 16, freq: 1, color: '#2bb5de', alpha: 0.48, h: 52 },
    { y: 408, amp: 15, freq: 2, color: '#1588b3', alpha: 0.4, h: 54 },
  ];
  for (const band of waveBands) {
    ctx.save();
    ctx.globalAlpha = band.alpha;
    ctx.fillStyle = band.color;
    ctx.beginPath();
    ctx.moveTo(0, band.y);
    for (let x = 0; x <= 512; x += 16) {
      const wy = band.y + Math.sin((x / 512) * Math.PI * 2 * band.freq) * band.amp;
      ctx.lineTo(x, wy);
    }
    for (let x = 512; x >= 0; x -= 16) {
      const wy = band.y + band.h + Math.sin((x / 512) * Math.PI * 2 * band.freq + 0.5) * band.amp;
      ctx.lineTo(x, wy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Crisp subtle seafoam crest lines
  ctx.strokeStyle = 'rgba(225, 251, 255, 0.34)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const crests: Array<[number, number, number]> = [
    [40, 62, 74],
    [220, 128, 62],
    [360, 44, 88],
    [110, 224, 92],
    [310, 268, 70],
    [440, 198, 56],
    [76, 360, 84],
    [264, 392, 68],
    [418, 336, 78],
    [172, 466, 86],
    [356, 474, 62],
  ];
  for (const [cx, cy, w] of crests) {
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.quadraticCurveTo(cx + w * 0.5, cy - 8, cx + w, cy);
    ctx.stroke();
  }

  // Tiny water glint sparkles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  const glints: Array<[number, number, number]> = [
    [92, 94, 4],
    [410, 82, 3.5],
    [195, 196, 4.5],
    [388, 294, 4],
    [134, 314, 3],
    [296, 434, 4.5],
    [66, 448, 3.5],
    [462, 412, 3.5],
  ];
  for (const [gx, gy, r] of glints) {
    ctx.beginPath();
    ctx.arc(gx, gy, r, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, 7, 7, anisotropy);
}

/** Soft radial contact shadow disc for grounding characters & props. */
export function createContactShadowTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(128);
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 62);
  grad.addColorStop(0, 'rgba(30, 18, 10, 0.55)');
  grad.addColorStop(0.55, 'rgba(30, 18, 10, 0.25)');
  grad.addColorStop(1, 'rgba(30, 18, 10, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** "1000T" label decal for the massive charcoal hammer from image_971691bb.png. */
export function createHammer1000TTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#4a4e5e';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#eef2fa';
  ctx.font = 'bold 62px Fredoka, Nunito, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('1000T', 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Embossed paw-print texture for the Frying Pan from image_971691bb.png. */
export function createPanPawTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#3f4756';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#29303c';
  // Center pad
  ctx.beginPath();
  ctx.ellipse(128, 148, 38, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  // Four toes
  const toes = [
    [82, 104],
    [112, 82],
    [144, 82],
    [174, 104],
  ];
  for (const [tx, ty] of toes) {
    ctx.beginPath();
    ctx.ellipse(tx, ty, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/** Glossy red swirled candy texture for the Lollipop mace. */
export function createLollipopSwirlTexture(): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#c81f3e';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ff6b81';
  ctx.lineWidth = 18;
  for (let i = -256; i < 512; i += 44) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }
  return finalizeTexture(canvas, true, 1, 1);
}

/** Warm toy wood-grid plank texture for the circular Toy Ring arena. */
export function createToyWoodGridTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(512);
  ctx.fillStyle = '#e6b877';
  ctx.fillRect(0, 0, 512, 512);

  const tones = ['#eab977', '#e0ac68', '#efbf7e', '#dea863'];
  for (let row = 0; row < 8; row++) {
    ctx.fillStyle = tones[row % tones.length];
    ctx.fillRect(0, row * 64, 512, 62);
    ctx.fillStyle = '#c48f4d';
    ctx.fillRect(0, row * 64 + 62, 512, 2);
  }

  ctx.strokeStyle = 'rgba(138, 86, 30, 0.22)';
  ctx.lineWidth = 2;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(170, 110, 44, 0.14)';
  ctx.lineWidth = 3;
  for (let y = 14; y < 512; y += 28) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(170, y - 6, 340, y + 6, 512, y);
    ctx.stroke();
  }
  return finalizeTexture(canvas, true, 2, 2, anisotropy);
}

/** Calico-gray tabby fur texture for Cat. */
export function createCalicoCatTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  ctx.fillStyle = '#b9c0cc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = '#eb8d34';
  ctx.beginPath();
  ctx.ellipse(65, 90, 52, 42, 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(195, 165, 48, 38, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#535c6b';
  ctx.beginPath();
  ctx.ellipse(185, 70, 44, 34, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(75, 195, 38, 30, -0.5, 0, Math.PI * 2);
  ctx.fill();
  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}

/** Chunky cross-braced wooden toy crate texture for destructible arena props. */
export function createToyCrateTexture(anisotropy = 4): THREE.CanvasTexture {
  const [canvas, ctx] = makeCanvas(256);
  // Warm recessed plank base
  ctx.fillStyle = '#b87638';
  ctx.fillRect(0, 0, 256, 256);

  // Horizontal planks with alternating tones & dark seam lines
  const plankColors = ['#c98848', '#be7d3e', '#d09050', '#b9783a'];
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = plankColors[i];
    ctx.fillRect(16, 16 + i * 56, 224, 52);
    ctx.fillStyle = '#8b5122';
    ctx.fillRect(16, 16 + i * 56 + 52, 224, 4);
  }

  // Diagonal cross-brace slat
  ctx.strokeStyle = '#d99a58';
  ctx.lineWidth = 28;
  ctx.beginPath();
  ctx.moveTo(28, 228);
  ctx.lineTo(228, 28);
  ctx.stroke();
  ctx.strokeStyle = '#7e481e';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, 220, 220);

  // Outer thick wood frame bevel
  ctx.lineWidth = 22;
  ctx.strokeStyle = '#9c5f2b';
  ctx.strokeRect(11, 11, 234, 234);
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#6f3e16';
  ctx.strokeRect(1, 1, 254, 254);

  // Corner iron nail heads
  ctx.fillStyle = '#47362b';
  const nails: Array<[number, number]> = [
    [16, 16], [240, 16], [16, 240], [240, 240],
    [16, 128], [240, 128], [128, 16], [128, 240],
  ];
  for (const [nx, ny] of nails) {
    ctx.beginPath();
    ctx.arc(nx, ny, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  return finalizeTexture(canvas, true, 1, 1, anisotropy);
}


