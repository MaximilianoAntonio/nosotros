/**
 * nature-frame.js
 * Dibuja naturaleza botanica organica en alta definicion (2x DPR) alrededor de cada sobre:
 * tallos curvos, frondas de helecho, hojas con nervaduras, zarcillos y racimos de hortensias.
 */

function createRng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sampleCubic(p0, p1, p2, p3, t) {
  const mt = 1 - t;
  const x = mt * mt * mt * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t * t * t * p3[0];
  const y = mt * mt * mt * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t * t * t * p3[1];
  const dx = 3 * mt * mt * (p1[0] - p0[0]) + 6 * mt * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * mt * mt * (p1[1] - p0[1]) + 6 * mt * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  return { x, y, angle: Math.atan2(dy, dx) };
}

function drawLeaf(ctx, x, y, angle, length, width, darkCol, lightCol) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const grad = ctx.createLinearGradient(0, -width, length, width);
  grad.addColorStop(0, darkCol);
  grad.addColorStop(1, lightCol);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(length * 0.28, -width * 0.95, length * 0.72, -width * 0.78, length, 0);
  ctx.bezierCurveTo(length * 0.72, width * 0.78, length * 0.28, width * 0.95, 0, 0);
  ctx.closePath();
  ctx.fill();

  // Nervadura central delicada
  ctx.strokeStyle = 'rgba(218, 240, 214, 0.36)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(1, 0);
  ctx.quadraticCurveTo(length * 0.5, -width * 0.06, length * 0.86, 0);
  ctx.stroke();

  ctx.restore();
}

function drawFernFrond(ctx, x, y, angle, length, curve) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.strokeStyle = 'rgba(66, 128, 78, 0.85)';
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(length * 0.5, curve, length, curve * 0.45);
  ctx.stroke();

  const pairs = 10;
  for (let i = 1; i <= pairs; i += 1) {
    const t = i / (pairs + 1);
    const mt = 1 - t;
    const px = 2 * mt * t * (length * 0.5) + t * t * length;
    const py = 2 * mt * t * curve + t * t * (curve * 0.45);
    const taper = (1 - t * 0.72) * (length * 0.2);

    drawLeaf(ctx, px, py, -0.95 + t * 0.3, taper, taper * 0.28, '#285a39', '#5ea06d');
    drawLeaf(ctx, px, py, 0.95 - t * 0.3, taper, taper * 0.28, '#245234', '#569666');
  }
  ctx.restore();
}

function drawTendril(ctx, x, y, angle, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = 'rgba(92, 152, 102, 0.68)';
  ctx.lineWidth = 1.1;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.bezierCurveTo(10 * scale, -10 * scale, 20 * scale, 8 * scale, 14 * scale, 16 * scale);
  ctx.bezierCurveTo(9 * scale, 22 * scale, 2 * scale, 16 * scale, 7 * scale, 11 * scale);
  ctx.stroke();
  ctx.restore();
}

function drawHydrangeaFloret(ctx, x, y, r, c1, c2, rng) {
  const rot = rng() * Math.PI;
  for (let p = 0; p < 4; p += 1) {
    const a = rot + p * (Math.PI / 2);
    const px = x + Math.cos(a) * r * 0.56;
    const py = y + Math.sin(a) * r * 0.56;
    const pg = ctx.createRadialGradient(px, py, 0.4, px, py, r * 0.64);
    pg.addColorStop(0, p % 2 === 0 ? c1 : c2);
    pg.addColorStop(1, 'rgba(34, 42, 74, 0.85)');
    ctx.fillStyle = pg;
    ctx.beginPath();
    ctx.ellipse(px, py, r * 0.54, r * 0.44, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#f8e294';
  ctx.beginPath();
  ctx.arc(x, y, Math.max(1.2, r * 0.2), 0, Math.PI * 2);
  ctx.fill();
}

function drawBud(ctx, x, y, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, 2.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255, 252, 240, 0.75)';
  ctx.beginPath();
  ctx.arc(x - 0.5, y - 0.5, 0.9, 0, Math.PI * 2);
  ctx.fill();
}

const FLOWER_TONES = [
  ['#6fa4f5', '#9cc0ff'],
  ['#a87ef4', '#ccb0ff'],
  ['#ea96b2', '#f7bfd2']
];

/**
 * Renderiza las capas trasera y delantera de naturaleza abrazando un sobre especifico.
 */
export function renderEnvelopeNature(cardEl, seedIndex = 0) {
  const backCanvas = cardEl.querySelector('.envelope-nature-back');
  const frontCanvas = cardEl.querySelector('.envelope-nature-front');
  const shellEl = cardEl.querySelector('.envelope-shell');
  if (!backCanvas || !frontCanvas || !shellEl) return;

  const isMobile = window.innerWidth < 760;
  const pad = isMobile ? 20 : 26;
  const sc = isMobile ? 0.8 : 0.92;
  const ew = shellEl.offsetWidth || (isMobile ? 310 : 410);
  const eh = shellEl.offsetHeight || (isMobile ? 232 : 248);
  const W = ew + pad * 2;
  const H = eh + pad * 2;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  for (const c of [backCanvas, frontCanvas]) {
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    c.style.width = `${W}px`;
    c.style.height = `${H}px`;
    c.style.top = `${-pad}px`;
    c.style.left = `${-pad}px`;
  }

  const bctx = backCanvas.getContext('2d');
  const fctx = frontCanvas.getContext('2d');
  bctx.scale(dpr, dpr);
  fctx.scale(dpr, dpr);
  bctx.clearRect(0, 0, W, H);
  fctx.clearRect(0, 0, W, H);

  const rng = createRng(seedIndex * 131 + 37);
  const ex0 = pad;
  const ey0 = pad;
  const ex1 = pad + ew;
  const ey1 = pad + eh;

  // 1. Frondas de helecho saliendo desde detras de las esquinas
  const flip = seedIndex % 2 === 1;
  if (!flip) {
    drawFernFrond(bctx, ex0 + 18, ey0 + 26, -2.55, 52 * sc, -12 * sc);
    drawFernFrond(bctx, ex1 - 22, ey1 - 20, 0.52, 54 * sc, 13 * sc);
    drawFernFrond(bctx, ex0 + 34, ey1 - 10, 2.58, 44 * sc, 10 * sc);
    drawFernFrond(bctx, ex1 - 16, ey0 + 20, -0.58, 46 * sc, -10 * sc);
  } else {
    drawFernFrond(bctx, ex1 - 18, ey0 + 24, -0.62, 52 * sc, -12 * sc);
    drawFernFrond(bctx, ex0 + 18, ey1 - 20, 2.6, 52 * sc, 12 * sc);
    drawFernFrond(bctx, ex0 + 20, ey0 + 16, -2.45, 44 * sc, -9 * sc);
    drawFernFrond(bctx, ex1 - 28, ey1 - 12, 0.42, 46 * sc, 10 * sc);
  }

  // 2. Tallos curvos suaves rodeando el perimetro del sobre
  const reach = pad * 0.65;
  const vines = [
    [[ex0 + 26, ey1 + 5], [ex0 - reach, ey1 - 22], [ex0 - reach, ey0 + 28], [ex0 + 48, ey0 - 10]],
    [[ex1 - 40, ey0 - 10], [ex1 + reach, ey0 + 16], [ex1 + reach, ey1 - 26], [ex1 - 44, ey1 + 10]],
    [[ex0 + 56, ey1 + 8], [ex0 + ew * 0.34, ey1 + reach * 0.85], [ex0 + ew * 0.62, ey1 + 5], [ex1 - 68, ey1 + 9]],
    [[ex0 + 80, ey0 - 7], [ex0 + ew * 0.42, ey0 - reach * 0.85], [ex0 + ew * 0.7, ey0 - 5], [ex1 - 64, ey0 - 9]]
  ];

  vines.forEach((pts, vIdx) => {
    const [p0, p1, p2, p3] = pts;
    bctx.strokeStyle = vIdx < 2 ? 'rgba(54, 114, 68, 0.88)' : 'rgba(46, 98, 60, 0.72)';
    bctx.lineWidth = vIdx < 2 ? 2.0 : 1.4;
    bctx.lineCap = 'round';
    bctx.beginPath();
    bctx.moveTo(p0[0], p0[1]);
    bctx.bezierCurveTo(p1[0], p1[1], p2[0], p2[1], p3[0], p3[1]);
    bctx.stroke();

    const leafCount = vIdx < 2 ? 8 : 6;
    for (let i = 1; i <= leafCount; i += 1) {
      const t = i / (leafCount + 1);
      const { x, y, angle } = sampleCubic(p0, p1, p2, p3, t);
      const side = i % 2 === 0 ? 1 : -1;
      const leafAng = angle + side * (0.55 + rng() * 0.45);
      const len = (13 + rng() * 9) * sc;
      const wid = len * (0.32 + rng() * 0.12);
      const darks = ['#245435', '#2d6640', '#38764b'];
      const lights = ['#63a872', '#7cc088', '#90d098'];
      const ci = Math.floor(rng() * darks.length);
      drawLeaf(bctx, x, y, leafAng, len, wid, darks[ci], lights[ci]);

      if (rng() > 0.78) {
        drawTendril(bctx, x, y, angle - side * 0.7, (0.6 + rng() * 0.3) * sc);
      }
      if (rng() > 0.74) {
        drawBud(bctx, x + Math.cos(leafAng) * (len * 0.7), y + Math.sin(leafAng) * (len * 0.7), '#e9e4f8');
      }
    }
  });

  // 3. Racimos de hortensias y hojitas delanteras abrazando suavemente las esquinas
  const corners = !flip
    ? [
        { x: ex0 + 6, y: ey0 + 8, tone: 0, count: 4 },
        { x: ex1 - 8, y: ey1 - 8, tone: 1, count: 4 },
        { x: ex1 - 10, y: ey0 + 6, tone: 2, count: 3 }
      ]
    : [
        { x: ex1 - 6, y: ey0 + 8, tone: 0, count: 4 },
        { x: ex0 + 8, y: ey1 - 8, tone: 2, count: 4 },
        { x: ex0 + 10, y: ey0 + 6, tone: 1, count: 3 }
      ];

  for (const corner of corners) {
    const [c1, c2] = FLOWER_TONES[(corner.tone + seedIndex) % FLOWER_TONES.length];
    const a1 = rng() * Math.PI * 2;
    drawLeaf(fctx, corner.x, corner.y, a1, 16 * sc, 5.6 * sc, '#2d6640', '#7cc088');
    drawLeaf(fctx, corner.x, corner.y, a1 + 1.8, 14 * sc, 4.8 * sc, '#255636', '#67ae76');

    for (let k = 0; k < corner.count; k += 1) {
      const ang = (k / corner.count) * Math.PI * 2 + rng() * 0.6;
      const dist = k === 0 ? 0 : (6.5 + rng() * 4.5) * sc;
      const fx = corner.x + Math.cos(ang) * dist;
      const fy = corner.y + Math.sin(ang) * dist;
      drawHydrangeaFloret(fctx, fx, fy, (5.8 + rng() * 2.0) * sc, c1, c2, rng);
    }
  }
}
