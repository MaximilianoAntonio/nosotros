/**
 * ascii-world.js
 * Motor de figuras ASCII flotantes en densidad de caracteres (.:-=+*#%) estilo "Alas"
 * para el fondo negro de Nosotros: hortensias, Snoopy, manzana, Radiohead, casete y luna.
 * Incluye ademas conversor en vivo de foto a glifos ASCII (inspirado en unslop/effects.md).
 */

const RAMP = '.:-=+*#%';
const FONT_FAMILY = "'JetBrains Mono', ui-monospace, SFMono-Regular, monospace";

/* ==================== DIBUJADORES VECTORIALES PARA MUESTREO ASCII ==================== */

function drawHydrangea(ctx, w, h) {
  const cx = w * 0.5;
  const cy = h * 0.44;
  const r = Math.min(w, h) * 0.31;

  // Tallo y dos hojas botanicas debajo del ramo
  ctx.strokeStyle = 'rgb(108, 146, 118)';
  ctx.lineWidth = Math.max(2, w * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.55);
  ctx.quadraticCurveTo(cx - w * 0.02, h * 0.8, cx + w * 0.01, h * 0.94);
  ctx.stroke();

  const drawLeaf = (dir) => {
    ctx.save();
    ctx.translate(cx, h * 0.72);
    ctx.rotate(dir * 0.65);
    const lg = ctx.createRadialGradient(dir * w * 0.12, 0, 1, dir * w * 0.14, 0, w * 0.24);
    lg.addColorStop(0, 'rgb(142, 184, 152)');
    lg.addColorStop(1, 'rgb(64, 92, 72)');
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(dir * w * 0.14, -h * 0.12, dir * w * 0.28, -h * 0.02);
    ctx.quadraticCurveTo(dir * w * 0.14, h * 0.1, 0, 0);
    ctx.fill();
    ctx.restore();
  };
  drawLeaf(-1);
  drawLeaf(1);

  // Ramo esferico de 15 florecillas de hortensia (4 petalos cada una)
  const florets = [
    [0, -0.72, 1.0, 0], [-0.52, -0.52, 0.95, 1], [0.52, -0.52, 0.95, 0],
    [-0.82, -0.05, 0.92, 0], [-0.32, -0.18, 1.05, 1], [0.28, -0.2, 1.05, 0], [0.8, -0.06, 0.92, 1],
    [-0.68, 0.42, 0.92, 1], [-0.18, 0.26, 1.08, 0], [0.36, 0.28, 1.02, 1], [0.72, 0.4, 0.9, 0],
    [-0.36, 0.68, 0.92, 0], [0.18, 0.66, 0.94, 1], [0, 0.02, 1.12, 1], [0.02, -0.44, 0.96, 0]
  ];

  for (const [fx, fy, scale, tone] of florets) {
    const x = cx + fx * r;
    const y = cy + fy * r;
    const pr = r * 0.25 * scale;
    const baseColor = tone === 0 ? [146, 174, 238] : [172, 158, 236];
    const darkColor = tone === 0 ? [78, 102, 166] : [102, 88, 168];

    for (let p = 0; p < 4; p += 1) {
      const ang = (p * Math.PI) / 2 + 0.35;
      const px = x + Math.cos(ang) * pr * 0.62;
      const py = y + Math.sin(ang) * pr * 0.62;
      const pg = ctx.createRadialGradient(px, py, 0.5, px, py, pr * 0.72);
      pg.addColorStop(0, `rgb(${baseColor[0]}, ${baseColor[1]}, ${baseColor[2]})`);
      pg.addColorStop(1, `rgb(${darkColor[0]}, ${darkColor[1]}, ${darkColor[2]})`);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 0.58, pr * 0.44, ang, 0, Math.PI * 2);
      ctx.fill();
    }

    // Centro luminoso de cada flor
    ctx.fillStyle = 'rgb(236, 240, 255)';
    ctx.beginPath();
    ctx.arc(x, y, Math.max(1.2, pr * 0.2), 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSnoopy(ctx, w, h) {
  // Snoopy recostado boca arriba sobre su tejado mirando las estrellas
  const u = Math.min(w, h) / 100;

  // Tejado horizontal discreto en la base
  ctx.fillStyle = 'rgb(96, 96, 104)';
  ctx.fillRect(w * 0.06, h * 0.73, w * 0.88, h * 0.06);
  ctx.fillStyle = 'rgb(58, 58, 64)';
  ctx.fillRect(w * 0.14, h * 0.79, w * 0.72, h * 0.09);

  // Cabeza (izquierda)
  ctx.fillStyle = 'rgb(228, 228, 234)';
  ctx.beginPath();
  ctx.ellipse(30 * u, 60 * u, 13 * u, 11 * u, -0.1, 0, Math.PI * 2);
  ctx.fill();

  // Hocico redondeado apuntando hacia arriba
  ctx.beginPath();
  ctx.ellipse(22 * u, 44 * u, 9.5 * u, 14 * u, -0.18, 0, Math.PI * 2);
  ctx.fill();

  // Nariz negra caracteristica en la punta del hocico
  ctx.fillStyle = 'rgb(18, 18, 22)';
  ctx.beginPath();
  ctx.arc(17 * u, 31 * u, 4.3 * u, 0, Math.PI * 2);
  ctx.fill();
  // Destello diminuto en el contorno de la nariz para lectura en negro
  ctx.strokeStyle = 'rgb(175, 175, 185)';
  ctx.lineWidth = Math.max(1, 1.4 * u);
  ctx.stroke();

  // Ojo y sonrisa tranquila
  ctx.fillStyle = 'rgb(28, 28, 32)';
  ctx.beginPath();
  ctx.arc(28 * u, 49 * u, 1.8 * u, 0, Math.PI * 2);
  ctx.fill();

  // Oreja negra caida sobre la cabeza
  ctx.fillStyle = 'rgb(30, 30, 36)';
  ctx.beginPath();
  ctx.ellipse(35 * u, 66 * u, 6.5 * u, 10.5 * u, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgb(138, 138, 148)';
  ctx.lineWidth = Math.max(1, 1.2 * u);
  ctx.stroke();

  // Cuello y collar
  ctx.fillStyle = 'rgb(218, 218, 224)';
  ctx.fillRect(40 * u, 57 * u, 8 * u, 13 * u);
  ctx.fillStyle = 'rgb(176, 86, 94)';
  ctx.fillRect(42 * u, 55 * u, 3.5 * u, 16 * u);

  // Panza redondeada hacia arriba
  const bellyG = ctx.createRadialGradient(58 * u, 56 * u, 2 * u, 58 * u, 60 * u, 20 * u);
  bellyG.addColorStop(0, 'rgb(240, 240, 246)');
  bellyG.addColorStop(1, 'rgb(168, 168, 178)');
  ctx.fillStyle = bellyG;
  ctx.beginPath();
  ctx.ellipse(59 * u, 60 * u, 17 * u, 12.5 * u, 0.05, 0, Math.PI * 2);
  ctx.fill();

  // Patita sobre la panza
  ctx.fillStyle = 'rgb(210, 210, 218)';
  ctx.beginPath();
  ctx.ellipse(54 * u, 51 * u, 5 * u, 3.2 * u, -0.2, 0, Math.PI * 2);
  ctx.fill();

  // Piernas y pies grandes clasicos apuntando hacia arriba
  ctx.fillStyle = 'rgb(225, 225, 232)';
  ctx.beginPath();
  ctx.ellipse(76 * u, 64 * u, 9 * u, 6.5 * u, -0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.ellipse(83 * u, 52 * u, 6 * u, 13 * u, 0.14, 0, Math.PI * 2);
  ctx.fill();

  // Colita
  ctx.strokeStyle = 'rgb(210, 210, 218)';
  ctx.lineWidth = Math.max(1.5, 3 * u);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(85 * u, 66 * u);
  ctx.quadraticCurveTo(92 * u, 62 * u, 91 * u, 55 * u);
  ctx.stroke();
}

function drawApple(ctx, w, h) {
  const cx = w * 0.5;
  const cy = h * 0.56;
  const r = Math.min(w, h) * 0.34;

  // Tallo curvo
  ctx.strokeStyle = 'rgb(154, 136, 118)';
  ctx.lineWidth = Math.max(2, w * 0.05);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.quadraticCurveTo(cx - r * 0.08, cy - r * 1.15, cx + r * 0.1, cy - r * 1.32);
  ctx.stroke();

  // Hoja lateral
  ctx.fillStyle = 'rgb(126, 166, 122)';
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.04, cy - r * 1.05);
  ctx.quadraticCurveTo(cx + r * 0.52, cy - r * 1.45, cx + r * 0.74, cy - r * 0.92);
  ctx.quadraticCurveTo(cx + r * 0.36, cy - r * 0.74, cx + r * 0.04, cy - r * 1.05);
  ctx.fill();

  // Cuerpo de la manzana (dos lobulos suaves con volumen)
  const g = ctx.createRadialGradient(cx - r * 0.34, cy - r * 0.25, r * 0.08, cx, cy, r * 1.2);
  g.addColorStop(0, 'rgb(236, 136, 144)');
  g.addColorStop(0.55, 'rgb(196, 86, 94)');
  g.addColorStop(1, 'rgb(96, 38, 44)');
  ctx.fillStyle = g;

  ctx.beginPath();
  ctx.moveTo(cx, cy - r * 0.72);
  ctx.bezierCurveTo(cx - r * 0.55, cy - r * 1.12, cx - r * 1.18, cy - r * 0.38, cx - r * 0.92, cy + r * 0.36);
  ctx.bezierCurveTo(cx - r * 0.72, cy + r * 0.96, cx - r * 0.22, cy + r * 1.04, cx, cy + r * 0.82);
  ctx.bezierCurveTo(cx + r * 0.22, cy + r * 1.04, cx + r * 0.72, cy + r * 0.96, cx + r * 0.92, cy + r * 0.36);
  ctx.bezierCurveTo(cx + r * 1.18, cy - r * 0.38, cx + r * 0.55, cy - r * 1.12, cx, cy - r * 0.72);
  ctx.closePath();
  ctx.fill();

  // Brillo especular suave
  ctx.fillStyle = 'rgba(255, 224, 228, 0.75)';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.42, cy - r * 0.22, r * 0.14, r * 0.28, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawRadioheadBear(ctx, w, h) {
  // Oso geometrico "Modified Bear" de Radiohead
  const cx = w * 0.5;
  const cy = h * 0.56;
  const r = Math.min(w, h) * 0.34;

  // Orejas triangulares puntiagudas
  ctx.fillStyle = 'rgb(218, 218, 224)';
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

  // Cabeza redondeada
  const hg = ctx.createRadialGradient(cx, cy - r * 0.18, r * 0.1, cx, cy, r * 1.08);
  hg.addColorStop(0, 'rgb(242, 242, 246)');
  hg.addColorStop(0.75, 'rgb(196, 196, 204)');
  hg.addColorStop(1, 'rgb(112, 112, 120)');
  ctx.fillStyle = hg;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.04, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ojos grandes vacios oscuros
  ctx.fillStyle = 'rgb(8, 8, 10)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.38, cy - r * 0.12, r * 0.24, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.38, cy - r * 0.12, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Pupilas diminutas asimetricas
  ctx.fillStyle = 'rgb(238, 238, 242)';
  ctx.beginPath();
  ctx.arc(cx - r * 0.36, cy - r * 0.14, r * 0.06, 0, Math.PI * 2);
  ctx.arc(cx + r * 0.4, cy - r * 0.1, r * 0.06, 0, Math.PI * 2);
  ctx.fill();

  // Sonrisa ancha dentada caracteristica
  ctx.fillStyle = 'rgb(8, 8, 10)';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.72, cy + r * 0.22);
  ctx.quadraticCurveTo(cx, cy + r * 0.42, cx + r * 0.72, cy + r * 0.22);
  ctx.quadraticCurveTo(cx, cy + r * 0.86, cx - r * 0.72, cy + r * 0.22);
  ctx.closePath();
  ctx.fill();

  // Dientes triangulares
  ctx.fillStyle = 'rgb(234, 234, 240)';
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
  // Portada inspirada en In Rainbows + disco vinilo asomando
  const pad = w * 0.1;
  const size = Math.min(w * 0.58, h * 0.68);
  const x0 = pad;
  const y0 = (h - size) * 0.5;

  // Vinilo asomando a la derecha
  const vx = x0 + size * 0.92;
  const vy = y0 + size * 0.5;
  const vr = size * 0.46;

  ctx.fillStyle = 'rgb(122, 122, 130)';
  ctx.beginPath();
  ctx.arc(vx, vy, vr, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgb(42, 42, 48)';
  ctx.lineWidth = Math.max(1.5, w * 0.03);
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.74, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = 'rgb(212, 138, 86)';
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.3, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgb(8, 8, 10)';
  ctx.beginPath();
  ctx.arc(vx, vy, vr * 0.09, 0, Math.PI * 2);
  ctx.fill();

  // Caratula cuadrada con franjas espectrales sutiles
  ctx.fillStyle = 'rgb(28, 28, 32)';
  ctx.fillRect(x0, y0, size, size);

  const bands = [
    'rgb(214, 96, 86)',
    'rgb(224, 154, 88)',
    'rgb(198, 198, 118)',
    'rgb(116, 174, 146)',
    'rgb(128, 158, 224)'
  ];
  const bandH = size / (bands.length + 2);
  bands.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(x0 + size * 0.12, y0 + bandH * (i + 1), size * 0.76, bandH * 0.62);
  });

  ctx.strokeStyle = 'rgb(218, 218, 224)';
  ctx.lineWidth = Math.max(1.5, w * 0.025);
  ctx.strokeRect(x0, y0, size, size);
}

function drawCassette(ctx, w, h) {
  const cw = w * 0.82;
  const ch = h * 0.54;
  const x0 = (w - cw) * 0.5;
  const y0 = (h - ch) * 0.5;

  ctx.fillStyle = 'rgb(166, 166, 176)';
  ctx.fillRect(x0, y0, cw, ch);

  // Etiqueta interior
  ctx.fillStyle = 'rgb(52, 52, 58)';
  ctx.fillRect(x0 + cw * 0.08, y0 + ch * 0.14, cw * 0.84, ch * 0.54);

  // Ventana central y carretes
  ctx.fillStyle = 'rgb(18, 18, 22)';
  ctx.fillRect(x0 + cw * 0.2, y0 + ch * 0.28, cw * 0.6, ch * 0.28);

  const r = ch * 0.13;
  const ry = y0 + ch * 0.42;
  for (const rx of [x0 + cw * 0.34, x0 + cw * 0.66]) {
    ctx.fillStyle = 'rgb(228, 228, 234)';
    ctx.beginPath();
    ctx.arc(rx, ry, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgb(14, 14, 18)';
    ctx.beginPath();
    ctx.arc(rx, ry, r * 0.44, 0, Math.PI * 2);
    ctx.fill();
  }

  // Trapecio inferior del casete
  ctx.fillStyle = 'rgb(96, 96, 104)';
  ctx.beginPath();
  ctx.moveTo(x0 + cw * 0.18, y0 + ch);
  ctx.lineTo(x0 + cw * 0.25, y0 + ch * 0.78);
  ctx.lineTo(x0 + cw * 0.75, y0 + ch * 0.78);
  ctx.lineTo(x0 + cw * 0.82, y0 + ch);
  ctx.closePath();
  ctx.fill();
}

function drawMoon(ctx, w, h) {
  const cx = w * 0.48;
  const cy = h * 0.52;
  const r = Math.min(w, h) * 0.32;

  ctx.fillStyle = 'rgb(226, 230, 242)';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.globalCompositeOperation = 'destination-out';
  ctx.beginPath();
  ctx.arc(cx + r * 0.44, cy - r * 0.16, r * 0.86, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = 'source-over';

  // Dos estrellas pequenas
  ctx.fillStyle = 'rgb(218, 224, 242)';
  ctx.beginPath();
  ctx.arc(w * 0.76, h * 0.3, Math.max(1.5, w * 0.045), 0, Math.PI * 2);
  ctx.arc(w * 0.68, h * 0.72, Math.max(1.2, w * 0.03), 0, Math.PI * 2);
  ctx.fill();
}

const SHAPE_DRAWERS = {
  hortensia: { draw: drawHydrangea, cols: 38, rows: 36, label: 'hortensias' },
  snoopy: { draw: drawSnoopy, cols: 44, rows: 30, label: 'snoopy' },
  manzana: { draw: drawApple, cols: 32, rows: 32, label: 'manzana' },
  radioheadBear: { draw: drawRadioheadBear, cols: 36, rows: 34, label: 'radiohead' },
  radioheadAlbum: { draw: drawRadioheadAlbum, cols: 40, rows: 30, label: 'in rainbows' },
  casete: { draw: drawCassette, cols: 38, rows: 24, label: 'casete' },
  luna: { draw: drawMoon, cols: 30, rows: 30, label: 'luna' }
};

/* ==================== PRE-HORNEADO DE SPRITES ASCII ==================== */

function bakeAsciiSprite(shapeKey, cellSize = 6) {
  const spec = SHAPE_DRAWERS[shapeKey];
  if (!spec) return null;

  const sample = document.createElement('canvas');
  sample.width = spec.cols;
  sample.height = spec.rows;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  spec.draw(sctx, spec.cols, spec.rows);
  const data = sctx.getImageData(0, 0, spec.cols, spec.rows).data;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const sprite = document.createElement('canvas');
  sprite.width = Math.round(spec.cols * cellSize * dpr);
  sprite.height = Math.round(spec.rows * cellSize * dpr);
  const ctx = sprite.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.font = `500 ${cellSize + 1}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const cells = [];
  for (let y = 0; y < spec.rows; y += 1) {
    for (let x = 0; x < spec.cols; x += 1) {
      const i = (y * spec.cols + x) * 4;
      const a = data[i + 3] / 255;
      if (a < 0.16) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      const idx = Math.min(RAMP.length - 1, Math.max(0, Math.floor(lum * RAMP.length)));
      const ch = RAMP[idx];
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(1, a).toFixed(2)})`;
      ctx.fillText(ch, x * cellSize + cellSize / 2, y * cellSize + cellSize / 2);
      cells.push({ x, y, r, g, b, lum });
    }
  }

  return {
    canvas: sprite,
    width: spec.cols * cellSize,
    height: spec.rows * cellSize,
    label: spec.label,
    cells
  };
}

/* ==================== ESCENARIO FLOTANTE SOBRE FONDO NEGRO ==================== */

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
    { key: 'hortensia', lane: 'left', rx: 0.11, ry: 0.18, vx: 0.06, vy: -0.09, cell: 5.8 },
    { key: 'snoopy', lane: 'right', rx: 0.87, ry: 0.2, vx: -0.07, vy: 0.06, cell: 5.5 },
    { key: 'radioheadBear', lane: 'left', rx: 0.14, ry: 0.54, vx: 0.05, vy: 0.08, cell: 5.5 },
    { key: 'manzana', lane: 'right', rx: 0.88, ry: 0.56, vx: -0.06, vy: -0.07, cell: 5.6 },
    { key: 'radioheadAlbum', lane: 'left', rx: 0.12, ry: 0.84, vx: 0.08, vy: -0.05, cell: 5.2 },
    { key: 'casete', lane: 'right', rx: 0.86, ry: 0.84, vx: -0.05, vy: 0.07, cell: 5.2 },
    { key: 'luna', lane: 'right', rx: 0.78, ry: 0.08, vx: -0.04, vy: 0.04, cell: 4.8 }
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

    const isNarrow = width < 960;
    const baseAlpha = isNarrow ? 0.13 : 0.3;

    for (const item of sprites) {
      if (animate) {
        item.phase += 0.008;
        item.x += item.vx + Math.sin(item.phase) * 0.08;
        item.y += item.vy + Math.cos(item.phase * 0.8) * 0.07;

        const padX = item.baked.width * 0.55;
        const padY = item.baked.height * 0.55;

        // Mantener figuras en sus carriles laterales en desktop para no estorbar la lectura central
        if (!isNarrow) {
          const minX = item.lane === 'left' ? padX * 0.5 : width * 0.72;
          const maxX = item.lane === 'left' ? width * 0.28 : width - padX * 0.5;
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
      const targetHover = !isNarrow && dist < Math.max(item.baked.width, item.baked.height) * 0.6 ? 1 : 0;
      item.hoverMix += (targetHover - item.hoverMix) * 0.08;

      const alpha = baseAlpha + item.hoverMix * 0.28;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.drawImage(
        item.baked.canvas,
        Math.round(item.x - item.baked.width / 2),
        Math.round(item.y - item.baked.height / 2),
        item.baked.width,
        item.baked.height
      );

      if (item.hoverMix > 0.25) {
        ctx.globalAlpha = item.hoverMix * 0.55;
        ctx.font = `400 11px ${FONT_FAMILY}`;
        ctx.fillStyle = '#a1a1a6';
        ctx.textAlign = 'center';
        ctx.fillText(item.baked.label, Math.round(item.x), Math.round(item.y + item.baked.height / 2 + 12));
      }
      ctx.restore();
    }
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

/* ==================== CONVERTIDOR FOTO -> GLIFOS ASCII ==================== */

/**
 * Convierte una imagen cargada en una lamina de glifos ASCII coloreados (unslop/effects.md).
 */
export function renderImageToAsciiCanvas(imgEl, canvasEl, cell = 7) {
  if (!imgEl || !canvasEl || !imgEl.naturalWidth) return;
  const maxW = Math.min(540, imgEl.clientWidth || 520);
  const ratio = imgEl.naturalHeight / imgEl.naturalWidth;
  const targetW = Math.max(240, Math.round(maxW));
  const targetH = Math.max(160, Math.round(targetW * ratio));

  const cols = Math.floor(targetW / cell);
  const rows = Math.floor(targetH / cell);

  const sample = document.createElement('canvas');
  sample.width = cols;
  sample.height = rows;
  const sctx = sample.getContext('2d', { willReadFrequently: true });
  sctx.drawImage(imgEl, 0, 0, cols, rows);
  const pixels = sctx.getImageData(0, 0, cols, rows).data;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvasEl.width = Math.round(targetW * dpr);
  canvasEl.height = Math.round(targetH * dpr);
  canvasEl.style.width = '100%';
  canvasEl.style.height = 'auto';

  const ctx = canvasEl.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.font = `500 ${cell + 1}px ${FONT_FAMILY}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const i = (y * cols + x) * 4;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      if (lum < 0.05) continue;
      const ch = RAMP[Math.min(RAMP.length - 1, Math.floor(lum * RAMP.length))];
      ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
      ctx.fillText(ch, x * cell + cell / 2, y * cell + cell / 2);
    }
  }
}
