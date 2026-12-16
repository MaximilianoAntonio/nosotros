/**
 * ascii-world.js
 * Motor de figuras ASCII luminosas y coloridas en densidad de caracteres (.:-=+*#%)
 * estilo "Alas" sobre fondo negro puro: hortensias (azul y lila), Snoopy + Woodstock,
 * manzana roja, Radiohead (Modified Bear e In Rainbows), casete, luna y polvo de glifos.
 */

const RAMP = '.:-=+*#%';
const FONT_FAMILY = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

/* ==================== DIBUJADORES VECTORIALES COLORIDOS ==================== */

function drawHydrangeaVariant(ctx, w, h, palette) {
  const cx = w * 0.5;
  const cy = h * 0.43;
  const r = Math.min(w, h) * 0.32;

  // Tallo y hojas esmeralda vivas
  ctx.strokeStyle = 'rgb(56, 204, 126)';
  ctx.lineWidth = Math.max(2, w * 0.048);
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.52);
  ctx.quadraticCurveTo(cx - w * 0.02, h * 0.78, cx + w * 0.01, h * 0.94);
  ctx.stroke();

  const drawLeaf = (dir) => {
    ctx.save();
    ctx.translate(cx, h * 0.72);
    ctx.rotate(dir * 0.65);
    const lg = ctx.createRadialGradient(dir * w * 0.12, 0, 1, dir * w * 0.14, 0, w * 0.25);
    lg.addColorStop(0, 'rgb(88, 232, 152)');
    lg.addColorStop(1, 'rgb(30, 118, 72)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * w * 0.14, -h * 0.13, dir * w * 0.29, -h * 0.02);
    ctx.quadraticCurveTo(dir * w * 0.14, h * 0.11, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  drawLeaf(-1);
  drawLeaf(1);

  const florets = [
    [0, -0.74, 1.0, 0], [-0.54, -0.52, 0.95, 1], [0.54, -0.52, 0.95, 0],
    [-0.84, -0.05, 0.94, 0], [-0.32, -0.18, 1.06, 1], [0.28, -0.2, 1.06, 0], [0.82, -0.06, 0.94, 1],
    [-0.68, 0.42, 0.94, 1], [-0.18, 0.26, 1.08, 0], [0.36, 0.28, 1.04, 1], [0.72, 0.4, 0.92, 0],
    [-0.36, 0.68, 0.94, 0], [0.18, 0.66, 0.96, 1], [0, 0.02, 1.14, 1], [0.02, -0.44, 0.98, 0]
  ];

  for (const [fx, fy, scale, tone] of florets) {
    const x = cx + fx * r;
    const y = cy + fy * r;
    const pr = r * 0.26 * scale;
    const light = tone === 0 ? palette.aLight : palette.bLight;
    const dark = tone === 0 ? palette.aDark : palette.bDark;

    for (let p = 0; p < 4; p += 1) {
      const ang = (p * Math.PI) / 2 + 0.35;
      const px = x + Math.cos(ang) * pr * 0.62;
      const py = y + Math.sin(ang) * pr * 0.62;
      const pg = ctx.createRadialGradient(px, py, 0.4, px, py, pr * 0.74);
      pg.addColorStop(0, light);
      pg.addColorStop(1, dark);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 0.6, pr * 0.46, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = 'rgb(245, 248, 255)';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, pr * 0.22), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawHydrangeaBlue(ctx, w, h) {
  drawHydrangeaVariant(ctx, w, h, {
    aLight: 'rgb(92, 184, 255)',
    aDark: 'rgb(36, 98, 208)',
    bLight: 'rgb(148, 142, 255)',
    bDark: 'rgb(76, 66, 196)'
  });
}

function drawHydrangeaLilac(ctx, w, h) {
  drawHydrangeaVariant(ctx, w, h, {
    aLight: 'rgb(188, 118, 255)',
    aDark: 'rgb(104, 48, 192)',
    bLight: 'rgb(255, 128, 192)',
    bDark: 'rgb(176, 54, 122)'
  });
}

function drawSnoopy(ctx, w, h) {
  const u = Math.min(w, h) / 100;

  // Tejado rojo calido caracteristico de su casita
  ctx.fillStyle = 'rgb(228, 68, 54)';
  ctx.fillRect(w * 0.05, h * 0.72, w * 0.9, h * 0.07);
  ctx.fillStyle = 'rgb(148, 36, 30)';
  ctx.fillRect(w * 0.13, h * 0.79, w * 0.74, h * 0.1);

  // Cabeza y hocico de Snoopy en blanco luminoso
  ctx.fillStyle = 'rgb(246, 248, 255)';
  ctx.beginPath();
  ctx.ellipse(30 * u, 59 * u, 13 * u, 11 * u, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(22 * u, 43 * u, 9.5 * u, 14 * u, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Nariz negra con borde claro
  ctx.fillStyle = 'rgb(20, 20, 26)';
  ctx.beginPath();
  ctx.arc(17 * u, 30 * u, 4.3 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgb(200, 210, 230)';
  ctx.lineWidth = Math.max(1, 1.4 * u);
  ctx.stroke();

  // Ojo
  ctx.fillStyle = 'rgb(24, 24, 30)';
  ctx.beginPath();
  ctx.arc(28 * u, 48 * u, 1.8 * u, 0, Math.PI * 2);
  ctx.fill();

  // Oreja negra caida con contorno luminoso
  ctx.fillStyle = 'rgb(30, 32, 40)';
  ctx.beginPath();
  ctx.ellipse(35 * u, 65 * u, 6.5 * u, 10.5 * u, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgb(172, 182, 200)';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  ctx.stroke();

  // Cuello y collar rojo brillante
  ctx.fillStyle = 'rgb(235, 238, 246)';
  ctx.fillRect(40 * u, 56 * u, 8 * u, 13 * u);
  ctx.fillStyle = 'rgb(255, 56, 74)';
  ctx.fillRect(42 * u, 54 * u, 4 * u, 16 * u);

  // Panza redondeada
  const bellyG = ctx.createRadialGradient(58 * u, 55 * u, 2 * u, 58 * u, 59 * u, 20 * u);
  bellyG.addColorStop(0, 'rgb(255, 255, 255)');
  bellyG.addColorStop(1, 'rgb(186, 194, 210)');
  ctx.fillStyle = bellyG;
  ctx.beginPath();
  ctx.ellipse(59 * u, 59 * u, 17 * u, 12.5 * u, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Patita sobre la panza
  ctx.fillStyle = 'rgb(225, 230, 242)';
  ctx.beginPath();
  ctx.ellipse(54 * u, 50 * u, 5 * u, 3.2 * u, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Piernas y pies hacia arriba
  ctx.fillStyle = 'rgb(240, 244, 252)';
  ctx.beginPath();
  ctx.ellipse(76 * u, 63 * u, 9 * u, 6.5 * u, -0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(83 * u, 51 * u, 6 * u, 13 * u, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Pequeno Woodstock amarillo brillante posado sobre su panza/pies
  ctx.fillStyle = 'rgb(255, 218, 36)';
  ctx.beginPath();
  ctx.arc(62 * u, 42 * u, 4.4 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(66 * u, 46 * u, 4.6 * u, 3.2 * u, 0.2, 0, Math.PI * 2);
  ctx.fill();
}

function drawApple(ctx, w, h) {
  const cx = w * 0.5;
  const cy = h * 0.56;
  const r = Math.min(w, h) * 0.35;

  // Tallo calido
  ctx.strokeStyle = 'rgb(208, 158, 108)';
  ctx.lineWidth = Math.max(2, w * 0.052);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.quadraticCurveTo(cx - r * 0.08, cy - r * 1.15, cx + r * 0.1, cy - r * 1.32);
  ctx.stroke();

  // Hoja verde brillante
  ctx.fillStyle = 'rgb(74, 224, 126)';
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.04, cy - r * 1.05);
  ctx.quadraticCurveTo(cx + r * 0.54, cy - r * 1.48, cx + r * 0.76, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.36, cy - r * 0.74, cx + r * 0.04, cy - r * 1.05);
  ctx.fill();

  // Cuerpo rojo carmesi luminoso
  const g = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.25, r * 0.08, cx, cy, r * 1.2);
  g.addColorStop(0, 'rgb(255, 132, 138)');
  g.addColorStop(0.5, 'rgb(255, 52, 74)');
  g.addColorStop(1, 'rgb(142, 22, 42)');
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.bezierCurveTo(cx - r * 0.55, cy - r * 1.12, cx - r * 1.18, cy - r * 0.38, cx - r * 0.92, cy + r * 0.36);
  ctx.bezierCurveTo(cx - r * 0.72, cy + r * 0.96, cx - r * 0.22, cy + r * 1.04, cx, cy + r * 0.82);
  ctx.bezierCurveTo(cx + r * 0.22, cy + r * 1.04, cx + r * 0.72, cy + r * 0.96, cx + r * 0.92, cy + r * 0.36);
  ctx.bezierCurveTo(cx + r * 1.18, cy - r * 0.38, cx + r * 0.55, cy - r * 1.12, cx, cy - r * 0.72);
  ctx.closePath();
  ctx.fill();

  // Destello especular
  ctx.fillStyle = 'rgba(255, 236, 238, 0.88)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.42, cy - r * 0.22, r * 0.14, r * 0.28, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawRadioheadBear(ctx, w, h) {
  const cx = w * 0.5;
  const cy = h * 0.56;
  const r = Math.min(w, h) * 0.34;

  // Orejas puntiagudas con tinte cian-hielo
  ctx.fillStyle = 'rgb(142, 220, 255)';
  const drawEar = (dir) => {
    ctx.beginPath();
    ctx.moveTo(cx + dir * r * 0.36, cy - r * 0.76);
    ctx.lineTo(cx + dir * r * 0.92, cy - r * 1.24);
    ctx.lineTo(cx + dir * r * 0.88, cy - r * 0.42);
    ctx.closePath();
    ctx.fill();
  };
  drawEar(-1);
  drawEar(1);

  const hg = ctx.createRadialGradient(cx, cy - r * 0.18, r * 0.1, cx, cy, r * 1.08);
  hg.addColorStop(0, 'rgb(252, 254, 255)');
  hg.addColorStop(0.7, 'rgb(198, 224, 255)');
  hg.addColorStop(1, 'rgb(88, 148, 212)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.04, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ojos oscuros con pupilas ambar/carmesi
  ctx.fillStyle = 'rgb(8, 8, 12)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.38, cy - r * 0.12, r * 0.24, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.38, cy - r * 0.12, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(255, 92, 64)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.36, cy - r * 0.14, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgb(255, 206, 68)';
  ctx.beginPath();
  ctx.arc(cx + r * 0.4, cy - r * 0.1, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Sonrisa dentada
  ctx.fillStyle = 'rgb(8, 8, 12)';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, cy + r * 0.22);
  ctx.quadraticCurveTo(cx, cy + r * 0.42, cx + r * 0.72, cy + r * 0.22);
  ctx.quadraticCurveTo(cx, cy + r * 0.86, cx - r * 0.72, cy + r * 0.22);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgb(248, 250, 255)';
  for (let i = -2; i <= 2; i += 1) {
    const tx = cx + i * r * 0.22;
    ctx.beginPath();
    ctx.moveTo(tx - r * 0.07, cy + r * 0.32);
    ctx.lineTo(tx, cy + r * 0.56);
    ctx.lineTo(tx + r * 0.07, cy + r * 0.32);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRadioheadAlbum(ctx, w, h) {
  const pad = w * 0.08;
  const size = Math.min(w * 0.58, h * 0.72);
  const x0 = pad;
  const y0 = (h - size) * 0.5;

  // Vinilo asomando a la derecha con reflejo cian y etiqueta naranja
  const vx = x0 + size * 0.94;
  const vy = y0 + size * 0.5;
  const vr = size * 0.46;

  const vg = ctx.createRadialGradient(vx - vr * 0.2, vy - vr * 0.2, vr * 0.1, vx, vy, vr);
  vg.addColorStop(0, 'rgb(168, 204, 240)');
  vg.addColorStop(1, 'rgb(76, 94, 124)');
  ctx.fillStyle = vg;
  ctx.beginPath();
  ctx.arc(vx, vy, vr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgb(28, 32, 42)';
  ctx.lineWidth = Math.max(1.5, w * 0.03);
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.72, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgb(255, 132, 48)';
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.31, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(8, 8, 12)';
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Caratula In Rainbows con bandas espectrales vibrantes
  ctx.fillStyle = 'rgb(26, 24, 32)';
  ctx.fillRect(x0, y0, size, size);

  const bands = [
    'rgb(255, 62, 54)',
    'rgb(255, 152, 24)',
    'rgb(255, 220, 42)',
    'rgb(58, 218, 114)',
    'rgb(48, 154, 255)'
  ];
  const bandH = size / (bands.length + 1.6);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(x0 + size * 0.1, y0 + bandH * (i + 0.8), size * 0.8, bandH * 0.68);
  });

  ctx.strokeStyle = 'rgb(240, 240, 248)';
  ctx.lineWidth = Math.max(1.5, w * 0.026);
  ctx.strokeRect(x0, y0, size, size);
}

function drawCassette(ctx, w, h) {
  const cw = w * 0.84;
  const ch = h * 0.56;
  const x0 = (w - cw) * 0.5;
  const y0 = (h - ch) * 0.5;

  ctx.fillStyle = 'rgb(168, 174, 190)';
  ctx.fillRect(x0, y0, cw, ch);

  // Etiqueta bicolor coral + turquesa
  ctx.fillStyle = 'rgb(255, 122, 74)';
  ctx.fillRect(x0 + cw * 0.08, y0 + ch * 0.12, cw * 0.84, ch * 0.24);
  ctx.fillStyle = 'rgb(48, 212, 190)';
  ctx.fillRect(x0 + cw * 0.08, y0 + ch * 0.36, cw * 0.84, ch * 0.32);

  // Ventana y carretes
  ctx.fillStyle = 'rgb(16, 18, 24)';
  ctx.fillRect(x0 + cw * 0.2, y0 + ch * 0.28, cw * 0.6, ch * 0.28);

  const r = ch * 0.13;
  const ry = y0 + ch * 0.42;
  for (const rx of [x0 + cw * 0.34, x0 + cw * 0.66]) {
    ctx.fillStyle = 'rgb(246, 248, 255)';
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgb(16, 18, 24)';
    ctx.beginPath();
    ctx.arc(rx, ry, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = 'rgb(112, 118, 134)';
  ctx.beginPath();
  ctx.moveTo(x0 + cw * 0.18, y0 + ch);
  ctx.lineTo(x0 + cw * 0.25, y0 + ch * 0.78);
  ctx.lineTo(x0 + cw * 0.75, y0 + ch * 0.78);
  ctx.lineTo(x0 + cw * 0.82, y0 + ch);
  ctx.closePath();
  ctx.fill();
}

function drawMoon(ctx, w, h) {
  const cx = w * 0.46;
  const cy = h * 0.52;
  const r = Math.min(w, h) * 0.33;

  const mg = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r);
  mg.addColorStop(0, 'rgb(255, 232, 128)');
  mg.addColorStop(1, 'rgb(255, 168, 42)');
  ctx.fillStyle = mg;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx + r * 0.44, cy - r * 0.16, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  ctx.fillStyle = 'rgb(122, 212, 255)';
  ctx.beginPath();
  ctx.arc(w * 0.76, h * 0.28, Math.max(1.8, w * 0.055), 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(255, 144, 206)';
  ctx.beginPath();
  ctx.arc(w * 0.68, h * 0.72, Math.max(1.4, w * 0.042), 0, Math.PI * 2);
  ctx.fill();
}

const SHAPE_DRAWERS = {
  hortensiaBlue: { draw: drawHydrangeaBlue, cols: 56, rows: 42, label: 'hortensias' },
  hortensiaLilac: { draw: drawHydrangeaLilac, cols: 52, rows: 38, label: 'hortensias' },
  snoopy: { draw: drawSnoopy, cols: 64, rows: 34, label: 'snoopy' },
  manzana: { draw: drawApple, cols: 48, rows: 36, label: 'manzana' },
  radioheadBear: { draw: drawRadioheadBear, cols: 54, rows: 40, label: 'radiohead' },
  radioheadAlbum: { draw: drawRadioheadAlbum, cols: 58, rows: 34, label: 'in rainbows' },
  casete: { draw: drawCassette, cols: 56, rows: 28, label: 'casete' },
  luna: { draw: drawMoon, cols: 44, rows: 34, label: 'luna' }
};

/* ==================== PRE-HORNEADO DE SPRITES ASCII NITIDOS ==================== */

function bakeAsciiSprite(shapeKey, cellW = 5.2) {
  const spec = SHAPE_DRAWERS[shapeKey];
  if (!spec) return null;

  const cellH = Math.round(cellW * 1.42 * 10) / 10;
  const sample = document.createElement('canvas');
  sample.width = spec.cols;
  sample.height = spec.rows;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  spec.draw(sctx, spec.cols, spec.rows);
  const data = sctx.getImageData(0, 0, spec.cols, spec.rows).data;

  const pad = 6;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const logicalW = Math.round(spec.cols * cellW + pad * 2);
  const logicalH = Math.round(spec.rows * cellH + pad * 2);

  const sprite = document.createElement('canvas');
  sprite.width = Math.round(logicalW * dpr);
  sprite.height = Math.round(logicalH * dpr);
  const ctx = sprite.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.font = `600 ${Math.round(cellH + 0.5)}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let y = 0; y < spec.rows; y += 1) {
    for (let x = 0; x < spec.cols; x += 1) {
      const i = (y * spec.cols + x) * 4;
      const a = data[i + 3] / 255;
      if (a < 0.2) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const idx = Math.min(RAMP.length - 1, Math.max(0, Math.floor(lum * RAMP.length)));
      const ch = RAMP[idx];
      const px = pad + x * cellW + cellW / 2;
      const py = pad + y * cellH + cellH / 2;

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, a).toFixed(2)})`;
      ctx.fillText(ch, px, py);
    }
  }

  return {
    canvas: sprite,
    width: logicalW,
    height: logicalH,
    label: spec.label
  };
}

/* ==================== ESCENARIO FLOTANTE COLORIDO SOBRE NEGRO ==================== */

export function initAsciiWorld(canvas) {
  if (!canvas) return { setPaused() {} };
  const ctx = canvas.getContext('2d');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let externalPaused = false;
  let pointerX = -9999;
  let pointerY = -9999;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
  };
  resize();

  const layoutPlan = [
    { key: 'hortensiaBlue', lane: 'left', rx: 0.1, ry: 0.17, vx: 0.07, vy: -0.09, cell: 4.5 },
    { key: 'snoopy', lane: 'right', rx: 0.89, ry: 0.19, vx: -0.07, vy: 0.07, cell: 4.3 },
    { key: 'radioheadAlbum', lane: 'left', rx: 0.13, ry: 0.49, vx: 0.06, vy: 0.07, cell: 4.4 },
    { key: 'manzana', lane: 'right', rx: 0.88, ry: 0.5, vx: -0.06, vy: -0.08, cell: 4.6 },
    { key: 'hortensiaLilac', lane: 'left', rx: 0.11, ry: 0.82, vx: 0.08, vy: -0.06, cell: 4.4 },
    { key: 'radioheadBear', lane: 'right', rx: 0.87, ry: 0.82, vx: -0.06, vy: 0.06, cell: 4.3 },
    { key: 'casete', lane: 'left', rx: 0.21, ry: 0.68, vx: 0.05, vy: 0.05, cell: 4.0 },
    { key: 'luna', lane: 'right', rx: 0.78, ry: 0.09, vx: -0.04, vy: 0.04, cell: 4.2 }
  ];

  const sprites = layoutPlan
    .map((cfg, idx) => {
      const baked = bakeAsciiSprite(cfg.key, cfg.cell);
      if (!baked) return null;
      return {
        ...cfg,
        baked,
        x: cfg.rx * width,
        y: cfg.ry * height,
        phase: idx * 1.15,
        hoverMix: 0
      };
    })
    .filter(Boolean);

  // Polvo de glifos de color flotando suavemente en el vacio negro
  const dustColors = ['#4da6ff', '#b56bff', '#ff4d63', '#ffc43d', '#38cc7e', '#ff8c42'];
  const dustChars = ['.', ':', '*', '+'];
  const dust = Array.from({ length: 36 }, (_, i) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    vx: (Math.random() - 0.5) * 0.18,
    vy: -0.08 - Math.random() * 0.18,
    ch: dustChars[i % dustChars.length],
    color: dustColors[i % dustColors.length],
    phase: Math.random() * Math.PI * 2
  }));

  window.addEventListener('resize', () => {
    resize();
    for (const item of sprites) {
      item.x = item.rx * width;
      item.y = item.ry * height;
    }
  });

  window.addEventListener('pointermove', (e) => {
    pointerX = e.clientX;
    pointerY = e.clientY;
  }, { passive: true });

  window.addEventListener('pointerleave', () => {
    pointerX = -9999;
    pointerY = -9999;
  }, { passive: true });

  const drawFrame = (animate) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const isPhone = width < 760;
    const isWide = width >= 1280;
    const baseAlpha = isPhone ? 0.24 : isWide ? 0.76 : 0.36;

    // 1. Polvo de glifos de color
    ctx.font = `400 11px ${FONT_FAMILY}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const d of dust) {
      if (animate) {
        d.x += d.vx;
        d.y += d.vy;
        d.phase += 0.025;
        if (d.y < -12) { d.y = height + 12; d.x = Math.random() * width; }
        if (d.x < -12) d.x = width + 12;
        if (d.x > width + 12) d.x = -12;
      }
      const alpha = (isPhone ? 0.14 : 0.32) + (Math.sin(d.phase) * 0.5 + 0.5) * 0.24;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = d.color;
      ctx.fillText(d.ch, d.x, d.y);
    }

    // 2. Figuras ASCII principales
    for (const item of sprites) {
      if (animate) {
        item.phase += 0.008;
        item.x += item.vx + Math.sin(item.phase) * 0.09;
        item.y += item.vy + Math.cos(item.phase * 0.8) * 0.07;

        const padX = item.baked.width * 0.5;
        const padY = item.baked.height * 0.5;

        if (isWide) {
          const minX = item.lane === 'left' ? padX * 0.4 : width * 0.82;
          const maxX = item.lane === 'left' ? width * 0.18 : width - padX * 0.4;
          if (item.x < minX) { item.x = minX; item.vx = Math.abs(item.vx); }
          if (item.x > maxX) { item.x = maxX; item.vx = -Math.abs(item.vx); }
        } else {
          if (item.x < -padX) item.x = width + padX;
          if (item.x > width + padX) item.x = -padX;
        }

        if (item.y < -padY) item.y = height + padY;
        if (item.y > height + padY) item.y = -padY;
      }

      const dist = Math.hypot(pointerX - item.x, pointerY - item.y);
      const targetHover = isWide && dist < Math.max(item.baked.width, item.baked.height) * 0.6 ? 1 : 0;
      item.hoverMix += (targetHover - item.hoverMix) * 0.1;

      ctx.save();
      ctx.globalAlpha = Math.min(0.98, baseAlpha + item.hoverMix * 0.2);
      ctx.drawImage(
        item.baked.canvas,
        Math.round(item.x - item.baked.width / 2),
        Math.round(item.y - item.baked.height / 2),
        item.baked.width,
        item.baked.height
      );

      if (item.hoverMix > 0.25) {
        ctx.globalAlpha = item.hoverMix * 0.75;
        ctx.font = `400 11px ${FONT_FAMILY}`;
        ctx.fillStyle = '#d4d4d8';
        ctx.textAlign = 'center';
        ctx.fillText(item.baked.label, Math.round(item.x), Math.round(item.y + item.baked.height / 2 + 6));
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  };

  drawFrame(false);

  if (!reducedMotion) {
    let last = 0;
    const loop = (now) => {
      requestAnimationFrame(loop);
      if (externalPaused || document.hidden) return;
      if (now - last < 33) return;
      last = now;
      drawFrame(true);
    };
    requestAnimationFrame(loop);
  }

  return {
    setPaused(paused) {
      externalPaused = Boolean(paused);
    }
  };
}

/* ==================== CONVERTIDOR FOTO -> GLIFOS ASCII EN ALTA DEFINICION ==================== */

function boxBlur2D(src, cols, rows, radius) {
  const tmp = new Float32Array(cols * rows);
  const dst = new Float32Array(cols * rows);

  for (let y = 0; y < rows; y += 1) {
    const rowOff = y * cols;
    for (let x = 0; x < cols; x += 1) {
      let sum = 0;
      let cnt = 0;
      const x0 = Math.max(0, x - radius);
      const x1 = Math.min(cols - 1, x + radius);
      for (let ix = x0; ix <= x1; ix += 1) {
        sum += src[rowOff + ix];
        cnt += 1;
      }
      tmp[rowOff + x] = sum / cnt;
    }
  }

  for (let x = 0; x < cols; x += 1) {
    for (let y = 0; y < rows; y += 1) {
      let sum = 0;
      let cnt = 0;
      const y0 = Math.max(0, y - radius);
      const y1 = Math.min(rows - 1, y + radius);
      for (let iy = y0; iy <= y1; iy += 1) {
        sum += tmp[iy * cols + x];
        cnt += 1;
      }
      dst[y * cols + x] = sum / cnt;
    }
  }
  return dst;
}

/**
 * Renderiza una foto en ASCII de alta definicion (148 columnas, proporcion monoespaciada 8x11,
 * realce de contraste local multi-escala y soporte de mascara transparente sobre negro puro).
 */
export function renderImageToAsciiCanvas(imgEl, canvasEl) {
  if (!imgEl || !canvasEl || !imgEl.naturalWidth) return;

  const HD_RAMP = ' .:-=+*#%@';
  const cellW = 8;
  const cellH = 11;
  const cols = 148;
  const rows = Math.max(40, Math.round(cols * (imgEl.naturalHeight / imgEl.naturalWidth) * (cellW / cellH)));

  const sample = document.createElement('canvas');
  sample.width = cols;
  sample.height = rows;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(imgEl, 0, 0, cols, rows);
  const pixels = sctx.getImageData(0, 0, cols, rows).data;

  // Extraer luminancia y detectar si la imagen trae fondo transparente (sujeto aislado)
  const rawLum = new Float32Array(cols * rows);
  let hasTransparency = false;
  for (let i = 0; i < cols * rows; i += 1) {
    const p = i * 4;
    if (pixels[p + 3] < 40) hasTransparency = true;
    rawLum[i] = (0.2126 * pixels[p] + 0.7152 * pixels[p + 1] + 0.0722 * pixels[p + 2]) / 255;
  }

  const blurFine = boxBlur2D(rawLum, cols, rows, 1);
  const blurMed = boxBlur2D(rawLum, cols, rows, 4);

  const outW = cols * cellW;
  const outH = rows * cellH;
  canvasEl.width = outW;
  canvasEl.height = outH;
  canvasEl.style.aspectRatio = `${outW} / ${outH}`;

  const ctx = canvasEl.getContext('2d');
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, outW, outH);
  ctx.font = `700 11.5px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let y = 0; y < rows; y += 1) {
    const ny = (y / rows) * 2 - 1;
    for (let x = 0; x < cols; x += 1) {
      const idx = y * cols + x;
      const p = idx * 4;
      const a = pixels[p + 3] / 255;
      if (a < 0.18) continue;

      const r = pixels[p];
      const g = pixels[p + 1];
      const b = pixels[p + 2];
      const lum = rawLum[idx];
      const detail = (lum - blurFine[idx]) * 2.4 + (blurFine[idx] - blurMed[idx]) * 1.85;

      let val;
      if (lum < 0.17) {
        val = (0.14 + Math.pow(Math.max(0, lum), 0.65) * 0.85 + detail * 1.5) * a;
      } else {
        val = (Math.pow(lum, 0.74) * 1.06 + detail) * a;
      }

      // En fotos completas sin mascara transparente, suavizar fondos neutros quemados en bordes
      if (!hasTransparency) {
        const nx = (x / cols) * 2 - 1;
        const maxc = Math.max(r, g, b) / 255;
        const minc = Math.min(r, g, b) / 255;
        const sat = (maxc - minc) / (maxc + 1e-5);
        if (lum > 0.64 && sat < 0.2) {
          const border = Math.min(1, nx * nx * 0.9 + Math.max(0, -ny) * 0.55);
          val *= 1 - 0.58 * border;
        }
      }

      val = Math.max(0, Math.min(1, val));
      if (val < 0.07) continue;

      const ch = HD_RAMP[Math.min(HD_RAMP.length - 1, Math.max(1, Math.floor(val * HD_RAMP.length)))];

      const avg = (r + g + b) / 3;
      const cr = r + (r - avg) * 0.55;
      const cg = g + (g - avg) * 0.55;
      const cb = b + (b - avg) * 0.55;
      const cmax = Math.max(cr, cg, cb, 1);

      let dr;
      let dg;
      let db;
      if (lum < 0.15 && Math.max(r, g, b) - Math.min(r, g, b) < 22) {
        dr = Math.max(48, Math.min(190, Math.round(62 + val * 165)));
        dg = dr;
        db = Math.max(56, Math.min(205, Math.round(72 + val * 180)));
      } else {
        const tv = Math.max(72, Math.min(255, (0.22 + 0.88 * val) * 255));
        const sc = tv / cmax;
        dr = Math.max(0, Math.min(255, Math.round(cr * sc)));
        dg = Math.max(0, Math.min(255, Math.round(cg * sc)));
        db = Math.max(0, Math.min(255, Math.round(cb * sc)));
      }

      ctx.fillStyle = `rgb(${dr}, ${dg}, ${db})`;
      ctx.fillText(ch, x * cellW + cellW / 2, y * cellH + cellH / 2);
    }
  }
}
