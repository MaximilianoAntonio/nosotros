/**
 * ========================================================
 * MOTOR DE RENDERIZADO EN CANVAS - ALAS EN MOVIMIENTO
 * Figura surrealista monocromatica con alas articuladas 3D,
 * atlas de glifos de alta definicion y particulas de brasa.
 * ========================================================
 */

(function () {
  'use strict';

  // Elementos del DOM
  const stageContainer = document.querySelector('.stage-container');
  const mainStage = document.getElementById('main-stage');
  const ctx = mainStage.getContext('2d');
  const introScreen = document.getElementById('intro-screen');
  const controlDock = document.getElementById('control-dock');
  const pauseBtn = document.getElementById('pause-btn');
  const iconPause = document.getElementById('icon-pause');
  const iconPlay = document.getElementById('icon-play');
  const themeBtn = document.getElementById('theme-btn');
  const resetBtn = document.getElementById('reset-btn');
  const audioBtn = document.getElementById('audio-btn');
  const iconAudioOn = document.getElementById('icon-audio-on');
  const iconAudioOff = document.getElementById('icon-audio-off');
  const gestureHint = document.getElementById('gesture-hint');

  // Preferencia de movimiento reducido del sistema
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  let prefersReducedMotion = reducedMotionQuery.matches;

  // Dimensiones del visor y soporte de alta densidad
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  let dpr = Math.min(window.devicePixelRatio || 1, 2.5);

  function resizeStage() {
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    mainStage.width = Math.round(viewportWidth * dpr);
    mainStage.height = Math.round(viewportHeight * dpr);
    mainStage.style.width = viewportWidth + 'px';
    mainStage.style.height = viewportHeight + 'px';
  }

  // ========================================================
  // 1. PALETAS CROMATICAS
  // ========================================================
  const THEMES = [
    {
      id: 'amber-crimson',
      name: 'Brasa y Ambar',
      backdrop: 'radial-gradient(circle at 50% 48%, #140406 0%, #040103 62%, #010002 100%)',
      bgDot: 'rgba(130, 145, 175, 0.08)',
      haloInner: 'rgba(255, 58, 12, 0.28)',
      haloOuter: 'rgba(255, 165, 20, 0.16)',
      body: {
        '%': { fill: '#ffffff', glow: 'rgba(225, 236, 255, 0.8)', blur: 10, core: true },
        '#': { fill: '#eef1f6', glow: 'rgba(205, 220, 245, 0.5)', blur: 6, core: false },
        '*': { fill: '#cbd2de', glow: 'rgba(180, 195, 220, 0.22)', blur: 3, core: false },
        '+': { fill: '#9da6b5', glow: 'transparent', blur: 0, core: false },
        '=': { fill: '#707887', glow: 'transparent', blur: 0, core: false },
        '-': { fill: '#4b515e', glow: 'transparent', blur: 0, core: false },
        ':': { fill: '#2f343f', glow: 'transparent', blur: 0, core: false }
      },
      // Tiers 0..3: alas anteriores carmesi-naranja | Tiers 4..7: alas posteriores ambar-dorado
      wingTiers: [
        { fill: '#ffd480', glow: '#ff4d00', blur: 13, core: '#fff5d6' },
        { fill: '#ff3308', glow: '#ff2200', blur: 10, core: null },
        { fill: '#cc1900', glow: '#8f0a00', blur: 6, core: null },
        { fill: '#8c1605', glow: '#590800', blur: 4, core: null },
        { fill: '#fff0a8', glow: '#ff9d00', blur: 14, core: '#ffffff' },
        { fill: '#ffb300', glow: '#ff7300', blur: 10, core: null },
        { fill: '#d46900', glow: '#8a3600', blur: 6, core: null },
        { fill: '#8a4100', glow: '#4d1d00', blur: 4, core: null }
      ],
      particleColors: ['#ff3b0a', '#ff8c1a', '#ffd15c', '#fff0b3']
    },
    {
      id: 'lunar-moth',
      name: 'Espectro Lunar',
      backdrop: 'radial-gradient(circle at 50% 48%, #070d1d 0%, #03040a 64%, #010104 100%)',
      bgDot: 'rgba(130, 175, 240, 0.08)',
      haloInner: 'rgba(0, 195, 255, 0.24)',
      haloOuter: 'rgba(184, 92, 255, 0.16)',
      body: {
        '%': { fill: '#ffffff', glow: 'rgba(215, 242, 255, 0.8)', blur: 10, core: true },
        '#': { fill: '#edf4ff', glow: 'rgba(185, 222, 255, 0.5)', blur: 6, core: false },
        '*': { fill: '#c8d6eb', glow: 'rgba(155, 195, 240, 0.24)', blur: 3, core: false },
        '+': { fill: '#97a7c0', glow: 'transparent', blur: 0, core: false },
        '=': { fill: '#6b7a92', glow: 'transparent', blur: 0, core: false },
        '-': { fill: '#475366', glow: 'transparent', blur: 0, core: false },
        ':': { fill: '#2c3442', glow: 'transparent', blur: 0, core: false }
      },
      wingTiers: [
        { fill: '#a8f9ff', glow: '#00d9ff', blur: 13, core: '#ebfdff' },
        { fill: '#00c8ff', glow: '#009dff', blur: 10, core: null },
        { fill: '#0068c9', glow: '#004b99', blur: 6, core: null },
        { fill: '#0a357a', glow: '#062252', blur: 4, core: null },
        { fill: '#f0ccff', glow: '#c870ff', blur: 14, core: '#ffffff' },
        { fill: '#b85cff', glow: '#9833ff', blur: 10, core: null },
        { fill: '#7024c4', glow: '#4f148f', blur: 6, core: null },
        { fill: '#3e1278', glow: '#260a4d', blur: 4, core: null }
      ],
      particleColors: ['#a8f9ff', '#00c8ff', '#b85cff', '#f0ccff']
    },
    {
      id: 'obsidian-gold',
      name: 'Fuego Imperial',
      backdrop: 'radial-gradient(circle at 50% 48%, #180510 0%, #050104 64%, #020002 100%)',
      bgDot: 'rgba(220, 175, 130, 0.08)',
      haloInner: 'rgba(255, 20, 102, 0.26)',
      haloOuter: 'rgba(255, 208, 38, 0.16)',
      body: {
        '%': { fill: '#fffcf5', glow: 'rgba(255, 240, 215, 0.8)', blur: 10, core: true },
        '#': { fill: '#f5efe6', glow: 'rgba(235, 218, 195, 0.45)', blur: 6, core: false },
        '*': { fill: '#d6cdc2', glow: 'rgba(205, 190, 170, 0.22)', blur: 3, core: false },
        '+': { fill: '#a89e94', glow: 'transparent', blur: 0, core: false },
        '=': { fill: '#787067', glow: 'transparent', blur: 0, core: false },
        '-': { fill: '#524b45', glow: 'transparent', blur: 0, core: false },
        ':': { fill: '#332e2a', glow: 'transparent', blur: 0, core: false }
      },
      wingTiers: [
        { fill: '#ffb3d9', glow: '#ff2985', blur: 13, core: '#ffe8f4' },
        { fill: '#ff1466', glow: '#e60050', blur: 10, core: null },
        { fill: '#a80042', glow: '#75002c', blur: 6, core: null },
        { fill: '#610025', glow: '#3d0016', blur: 4, core: null },
        { fill: '#fff7cc', glow: '#ffc800', blur: 14, core: '#ffffff' },
        { fill: '#ffd026', glow: '#ff9d00', blur: 10, core: null },
        { fill: '#cc8400', glow: '#8f5900', blur: 6, core: null },
        { fill: '#754400', glow: '#4a2900', blur: 4, core: null }
      ],
      particleColors: ['#ff1466', '#ffb3d9', '#ffd026', '#fff7cc']
    }
  ];

  let currentThemeIndex = 0;

  // ========================================================
  // 2. SEGMENTACION ANATOMICA EXACTA (116 x 87)
  // ========================================================
  const CELL_WIDTH = 9;
  const CELL_HEIGHT = 16;

  const rawLines = window.RAW_ASCII_ART ? window.RAW_ASCII_ART.split('\n') : [];
  const artRows = rawLines.length || 87;
  const artCols = rawLines.length ? Math.max(...rawLines.map((line) => line.length)) : 116;

  // Costura anatomica exacta verificada fila a fila entre torso y alas
  const LEFT_WING_MAX_COL = {
    33: 20, 34: 26, 35: 30, 36: 35, 37: 38, 38: 40,
    39: 41, 40: 41, 41: 42, 42: 42, 43: 42, 44: 43,
    45: 43, 46: 43, 47: 43, 48: 43, 49: 43, 50: 42,
    51: 42, 52: 42, 53: 41, 54: 41, 55: 41
  };

  const RIGHT_WING_MIN_COL = {
    34: 90, 35: 88, 36: 85, 37: 80, 38: 79,
    39: 78, 40: 78, 41: 78, 42: 77, 43: 77,
    44: 77, 45: 77, 46: 77, 47: 77, 48: 77,
    49: 77, 50: 77, 51: 77, 52: 76, 53: 76,
    54: 76, 55: 76
  };

  const HINGE_ROW = 44.5;
  const LEFT_HINGE_COL = 43.5;
  const RIGHT_HINGE_COL = 75.5;

  const WING_GLYPH_CHARS = ['*', '+', '=', '-', ':'];
  const WING_GLYPH_INDEX = { '*': 0, '+': 1, '=': 2, '-': 3, ':': 4 };
  const TILE_SIZE = 32;

  const wingGlyphs = [];
  const bodyGlyphs = [];
  const bgDots = [];

  for (let r = 0; r < rawLines.length; r++) {
    const line = rawLines[r];
    for (let c = 0; c < line.length; c++) {
      const char = line[c];
      if (char === '.') {
        bgDots.push({ r, c });
        continue;
      }

      let side = 0;
      if (LEFT_WING_MAX_COL[r] !== undefined && c <= LEFT_WING_MAX_COL[r]) {
        side = -1;
      } else if (RIGHT_WING_MIN_COL[r] !== undefined && c >= RIGHT_WING_MIN_COL[r]) {
        side = 1;
      }

      if (side !== 0) {
        const gIndex = WING_GLYPH_INDEX[char];
        if (gIndex === undefined) {
          bodyGlyphs.push({ char, r, c });
          continue;
        }

        const isHind = side === 1
          ? r >= 48
          : (r >= 49 || (r === 48 && c <= 33));

        let localTier = 3;
        if (char === '*' || char === '+' || (!isHind && char === '=' && r <= 36)) {
          localTier = 0;
        } else if (char === '=') {
          localTier = 1;
        } else if (char === '-') {
          localTier = 2;
        }

        const tier = isHind ? localTier + 4 : localTier;
        const hingeC = side === -1 ? LEFT_HINGE_COL : RIGHT_HINGE_COL;
        const dx = (c - hingeC) * CELL_WIDTH;
        const dy = (r - HINGE_ROW) * CELL_HEIGHT;
        const u = Math.min(1, Math.abs(c - hingeC) / 43.5);
        const v = Math.max(0, Math.min(1, (r - 33) / 22));

        wingGlyphs.push({
          char,
          gIndex,
          r,
          c,
          side,
          isHind,
          tier,
          hingeC,
          hingeR: HINGE_ROW,
          dx,
          dy,
          u,
          v,
          radialDist: Math.hypot(dx, dy)
        });
      } else {
        bodyGlyphs.push({ char, r, c });
      }
    }
  }

  // Puntos representativos de las puntas de las alas para estelas y chispas
  const LEFT_TIP = { side: -1, hingeC: LEFT_HINGE_COL, hingeR: HINGE_ROW, dx: (2 - LEFT_HINGE_COL) * CELL_WIDTH, dy: (36 - HINGE_ROW) * CELL_HEIGHT, u: 0.95, v: 0.14, isHind: false };
  const RIGHT_TIP = { side: 1, hingeC: RIGHT_HINGE_COL, hingeR: HINGE_ROW, dx: (113 - RIGHT_HINGE_COL) * CELL_WIDTH, dy: (36 - HINGE_ROW) * CELL_HEIGHT, u: 0.95, v: 0.14, isHind: false };

  // ========================================================
  // 3. BUFFERS OFFSCREEN EN ALTA DEFINICION Y ATLAS DE ALAS
  // ========================================================
  let bgCanvas = null;
  let bodyCanvas = null;
  let wingAtlasCanvas = null;

  function buildWingAtlas(theme) {
    if (!wingAtlasCanvas) {
      wingAtlasCanvas = document.createElement('canvas');
      wingAtlasCanvas.width = WING_GLYPH_CHARS.length * TILE_SIZE * 2;
      wingAtlasCanvas.height = 8 * TILE_SIZE * 2;
    }
    const actx = wingAtlasCanvas.getContext('2d');
    actx.setTransform(1, 0, 0, 1, 0, 0);
    actx.clearRect(0, 0, wingAtlasCanvas.width, wingAtlasCanvas.height);
    actx.scale(2, 2);
    actx.font = '700 12px "JetBrains Mono", "Fira Code", monospace';
    actx.textAlign = 'center';
    actx.textBaseline = 'middle';

    for (let tier = 0; tier < theme.wingTiers.length; tier++) {
      const style = theme.wingTiers[tier];
      for (let g = 0; g < WING_GLYPH_CHARS.length; g++) {
        const char = WING_GLYPH_CHARS[g];
        const cx = g * TILE_SIZE + TILE_SIZE / 2;
        const cy = tier * TILE_SIZE + TILE_SIZE / 2;

        actx.save();
        actx.shadowColor = style.glow;
        actx.shadowBlur = style.blur;
        actx.fillStyle = style.fill;
        actx.fillText(char, cx, cy);

        if (style.core) {
          actx.shadowBlur = 3;
          actx.fillStyle = style.core;
          actx.fillText(char, cx, cy);
        }
        actx.restore();
      }
    }
  }

  function buildStaticBuffers(theme) {
    const texW = artCols * CELL_WIDTH * 2;
    const texH = artRows * CELL_HEIGHT * 2;

    if (!bgCanvas) {
      bgCanvas = document.createElement('canvas');
      bgCanvas.width = texW;
      bgCanvas.height = texH;
    }
    const bctx = bgCanvas.getContext('2d');
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
    bctx.scale(2, 2);
    bctx.font = '700 11px "JetBrains Mono", "Fira Code", monospace';
    bctx.textAlign = 'left';
    bctx.textBaseline = 'top';
    bctx.fillStyle = theme.bgDot;

    for (let i = 0; i < bgDots.length; i++) {
      const d = bgDots[i];
      bctx.fillText('.', d.c * CELL_WIDTH, d.r * CELL_HEIGHT);
    }

    if (!bodyCanvas) {
      bodyCanvas = document.createElement('canvas');
      bodyCanvas.width = texW;
      bodyCanvas.height = texH;
    }
    const octx = bodyCanvas.getContext('2d');
    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.clearRect(0, 0, bodyCanvas.width, bodyCanvas.height);
    octx.scale(2, 2);
    octx.font = '700 12px "JetBrains Mono", "Fira Code", monospace';
    octx.textAlign = 'left';
    octx.textBaseline = 'top';

    for (let i = 0; i < bodyGlyphs.length; i++) {
      const p = bodyGlyphs[i];
      const style = theme.body[p.char] || theme.body[':'];
      const x = p.c * CELL_WIDTH;
      const y = p.r * CELL_HEIGHT;

      octx.save();
      octx.shadowColor = style.glow;
      octx.shadowBlur = style.blur;
      octx.fillStyle = style.fill;
      octx.fillText(p.char, x, y);

      if (style.core) {
        octx.shadowBlur = 2;
        octx.fillStyle = '#ffffff';
        octx.fillText(p.char, x, y);
      }
      octx.restore();
    }
  }

  function applyTheme(theme) {
    document.body.style.backgroundImage = theme.backdrop;
    buildWingAtlas(theme);
    buildStaticBuffers(theme);
    for (let i = 0; i < embers.length; i++) {
      embers[i].pickColor(theme.particleColors);
    }
  }

  // ========================================================
  // 4. PARTICULAS AMBIENTALES DE BRASA Y CHISPAS TACTILES
  // ========================================================
  let windForce = 0;
  let windVelocity = 0;

  class EmberParticle {
    constructor(isForeground) {
      this.isForeground = isForeground;
      this.reset(true);
    }

    pickColor(colors) {
      this.color = colors[Math.floor(Math.random() * colors.length)];
    }

    reset(initial = false) {
      const palette = THEMES[currentThemeIndex].particleColors;
      this.x = Math.random() * viewportWidth;
      this.y = initial ? Math.random() * viewportHeight : viewportHeight + 16;
      this.radius = this.isForeground ? (1.2 + Math.random() * 2.1) : (0.7 + Math.random() * 1.4);
      this.speedY = -(0.22 + Math.random() * (this.isForeground ? 0.58 : 0.34));
      this.speedX = (Math.random() - 0.5) * 0.32;
      this.baseAlpha = this.isForeground ? (0.28 + Math.random() * 0.48) : (0.16 + Math.random() * 0.32);
      this.alpha = this.baseAlpha;
      this.phase = Math.random() * Math.PI * 2;
      this.pickColor(palette);
    }

    update(dtScale) {
      this.y += this.speedY * dtScale;
      this.x += (this.speedX + windForce * (this.isForeground ? 0.05 : 0.025)) * dtScale;
      this.phase += 0.03 * dtScale;
      this.alpha = this.baseAlpha + Math.sin(this.phase) * 0.14;

      if (this.y < -20 || this.x < -20 || this.x > viewportWidth + 20) {
        this.reset(false);
      }
    }

    draw(targetCtx) {
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(this.x * dpr, this.y * dpr, this.radius * dpr, 0, Math.PI * 2);
      targetCtx.fillStyle = this.color;
      targetCtx.globalAlpha = Math.max(0, Math.min(1, this.alpha));
      targetCtx.shadowBlur = (this.isForeground ? 11 : 7) * dpr;
      targetCtx.shadowColor = this.color;
      targetCtx.fill();
      targetCtx.restore();
    }
  }

  class SparkleParticle {
    constructor(x, y, vx, vy, color) {
      const palette = THEMES[currentThemeIndex].particleColors;
      this.x = x;
      this.y = y;
      this.vx = vx !== undefined ? vx : (Math.random() - 0.5) * 2.1;
      this.vy = vy !== undefined ? vy : (Math.random() - 0.5) * 2.1 - 0.45;
      this.size = 1.1 + Math.random() * 2.2;
      this.alpha = 1.0;
      this.decay = 0.02 + Math.random() * 0.024;
      this.color = color || palette[Math.floor(Math.random() * palette.length)];
    }

    update(dtScale) {
      this.x += this.vx * dtScale;
      this.y += this.vy * dtScale;
      this.vy -= 0.015 * dtScale;
      this.alpha -= this.decay * dtScale;
    }

    draw(targetCtx) {
      if (this.alpha <= 0) return;
      targetCtx.save();
      targetCtx.beginPath();
      targetCtx.arc(this.x * dpr, this.y * dpr, this.size * dpr, 0, Math.PI * 2);
      targetCtx.fillStyle = this.color;
      targetCtx.globalAlpha = Math.max(0, this.alpha);
      targetCtx.shadowBlur = 12 * dpr;
      targetCtx.shadowColor = this.color;
      targetCtx.fill();
      targetCtx.restore();
    }
  }

  const embers = [];
  const sparkles = [];
  for (let i = 0; i < 24; i++) embers.push(new EmberParticle(false));
  for (let i = 0; i < 16; i++) embers.push(new EmberParticle(true));

  function spawnSparkles(x, y, count = 3) {
    for (let i = 0; i < count; i++) {
      if (sparkles.length < 110) {
        sparkles.push(new SparkleParticle(x, y));
      }
    }
  }

  // ========================================================
  // 5. CAMARA Y CINEMATICA BIOMIMETICA DE ALAS 3D
  // ========================================================
  const camera = {
    x: 0,
    y: 0,
    scale: 1,
    targetX: 0,
    targetY: 0,
    targetScale: 1,
    fitScale: 1,
    artW: artCols * CELL_WIDTH,
    artH: artRows * CELL_HEIGHT
  };

  function updateFitScale() {
    camera.artW = artCols * CELL_WIDTH;
    camera.artH = artRows * CELL_HEIGHT;

    const marginX = viewportWidth * 0.88;
    const marginY = viewportHeight * 0.84;
    const scaleX = marginX / camera.artW;
    const scaleY = marginY / camera.artH;

    camera.fitScale = Math.min(scaleX, scaleY);
    camera.targetScale = camera.fitScale;
    camera.targetX = viewportWidth / 2;
    camera.targetY = viewportHeight / 2;

    camera.scale = camera.targetScale;
    camera.x = camera.targetX;
    camera.y = camera.targetY;
  }

  // Estado de animacion y fisica de aleteo
  let isRevealed = false;
  let revealStartTime = 0;
  let isPaused = prefersReducedMotion;
  let flapPhase = 0;
  let flapBoost = 0;
  let bankTilt = 0;
  let bankTiltTarget = 0;
  let elapsedMotion = 0;

  function syncPauseButtonUI() {
    if (isPaused) {
      iconPause.classList.add('hidden');
      iconPlay.classList.remove('hidden');
      pauseBtn.setAttribute('aria-label', 'Reanudar movimiento de alas');
      pauseBtn.title = 'Reanudar alas';
    } else {
      iconPause.classList.remove('hidden');
      iconPlay.classList.add('hidden');
      pauseBtn.setAttribute('aria-label', 'Pausar movimiento de alas');
      pauseBtn.title = 'Pausar alas';
    }
  }

  function getUnfurlEase(now) {
    if (!isRevealed) return 0;
    if (prefersReducedMotion) return 1;
    const raw = Math.min(1, Math.max(0, (now - revealStartTime) / 2200));
    return 1 - Math.pow(1 - raw, 3);
  }

  function computeWingGlyphTransform(g, easeUnfurl, bodyLiftY, boostAmp) {
    const foldAngle = (1 - easeUnfurl) * 1.15;
    const localPhase = flapPhase - g.u * 0.72 - (g.isHind ? 0.34 : 0) - g.v * 0.16 + (g.side * bankTilt * 0.18);
    const rawWave = Math.sin(localPhase) + 0.24 * Math.sin(2 * localPhase - 0.55);
    const motionAmp = easeUnfurl * (0.48 + boostAmp);
    const angle = foldAngle + 0.42 + rawWave * motionAmp;

    const clampedAngle = Math.max(-0.2, Math.min(1.38, angle));
    const cosA = Math.cos(clampedAngle);
    const horizScale = 0.36 + 0.64 * cosA;

    const arcY = -Math.sin(angle - 0.38) * Math.abs(g.dx) * (0.24 + 0.16 * g.u) * (g.isHind ? 0.85 : 1.0);
    const flutterY = Math.sin(flapPhase * 2.0 - g.u * 2.8) * 3.5 * g.u * g.u * easeUnfurl;

    const hingeX = g.hingeC * CELL_WIDTH;
    const hingeY = g.hingeR * CELL_HEIGHT;

    const artX = -camera.artW / 2 + hingeX + g.dx * horizScale;
    const artY = -camera.artH / 2 + hingeY + g.dy * (0.94 + 0.06 * cosA) + arcY + flutterY + bodyLiftY * 0.85;

    return { artX, artY, horizScale };
  }

  function artToScreen(artX, artY) {
    return {
      x: camera.x + artX * camera.scale,
      y: camera.y + artY * camera.scale
    };
  }

  function burstWingtipEmbers(countPerTip = 8) {
    const easeUnfurl = getUnfurlEase(performance.now());
    const bodyLiftY = Math.sin(flapPhase - 0.65) * 4.5 * easeUnfurl;
    const boostAmp = Math.min(0.28, flapBoost * 0.16);
    const palette = THEMES[currentThemeIndex].particleColors;
    const tips = [LEFT_TIP, RIGHT_TIP];

    for (let t = 0; t < tips.length; t++) {
      const tip = tips[t];
      const pos = computeWingGlyphTransform(tip, easeUnfurl, bodyLiftY, boostAmp);
      const screen = artToScreen(pos.artX, pos.artY);
      for (let i = 0; i < countPerTip; i++) {
        if (sparkles.length < 130) {
          const vx = tip.side * (0.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 1.4;
          const vy = -0.6 - Math.random() * 2.2;
          const col = palette[Math.floor(Math.random() * palette.length)];
          sparkles.push(new SparkleParticle(screen.x, screen.y, vx, vy, col));
        }
      }
    }
  }

  function triggerWingImpulse(clientX, clientY) {
    flapBoost = Math.min(2.6, flapBoost + 1.45);
    if (clientX !== undefined && clientY !== undefined) {
      spawnSparkles(clientX, clientY, 6);
    }
    if (isRevealed) {
      burstWingtipEmbers(7);
    }
  }

  function triggerReveal() {
    isRevealed = true;
    revealStartTime = performance.now();
    syncPauseButtonUI();
  }

  // ========================================================
  // 6. RENDERIZADO POR CAPAS
  // ========================================================
  function drawWingsLayer(alpha, compositeOp, easeUnfurl, bodyLiftY, boostAmp) {
    if (!wingAtlasCanvas) return;
    ctx.save();
    if (compositeOp !== 'source-over') {
      ctx.globalCompositeOperation = compositeOp;
    }
    ctx.globalAlpha = alpha;

    for (let i = 0; i < wingGlyphs.length; i++) {
      const g = wingGlyphs[i];
      const tr = computeWingGlyphTransform(g, easeUnfurl, bodyLiftY, boostAmp);

      const sx = g.gIndex * TILE_SIZE * 2;
      const sy = g.tier * TILE_SIZE * 2;
      const sw = TILE_SIZE * 2;
      const sh = TILE_SIZE * 2;

      const dw = TILE_SIZE * (0.68 + 0.32 * tr.horizScale);
      const dh = TILE_SIZE;
      const dx = tr.artX + (CELL_WIDTH / 2) - (dw / 2);
      const dy = tr.artY + (CELL_HEIGHT / 2) - (dh / 2);

      ctx.drawImage(wingAtlasCanvas, sx, sy, sw, sh, dx, dy, dw, dh);
    }

    ctx.restore();
  }

  function drawWingAuraHalo(theme, easeUnfurl, bodyLiftY, strokeIntensity) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const cx = 0;
    const cy = -camera.artH / 2 + HINGE_ROW * CELL_HEIGHT + bodyLiftY * 0.7;
    const radius = camera.artW * (0.42 + 0.05 * strokeIntensity) * (0.6 + 0.4 * easeUnfurl);

    const grad = ctx.createRadialGradient(cx, cy, camera.artW * 0.04, cx, cy, radius);
    grad.addColorStop(0, theme.haloInner);
    grad.addColorStop(0.5, theme.haloOuter);
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

    ctx.globalAlpha = 0.78 + 0.22 * strokeIntensity;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cx, cy, radius * 1.15, radius * 0.65, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // ========================================================
  // 7. BUCLE PRINCIPAL DE DIBUJO (PAUSABLE EN SEGUNDO PLANO)
  // ========================================================
  let rafId = null;
  let lastFrameTime = 0;
  let isBackgroundSuspended = false;

  function renderFrame(now) {
    if (!lastFrameTime) lastFrameTime = now;
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    const dtScale = dt * 60;

    // Interpolacion suave de camara
    const camLerp = 1 - Math.pow(1 - 0.18, dtScale);
    camera.x += (camera.targetX - camera.x) * camLerp;
    camera.y += (camera.targetY - camera.y) * camLerp;
    camera.scale += (camera.targetScale - camera.scale) * camLerp;

    // Amortiguacion de viento e inclinacion
    windForce += (windVelocity - windForce * 0.08) * Math.min(1, dtScale);
    windVelocity *= Math.pow(0.92, dtScale);
    bankTilt += (bankTiltTarget - bankTilt) * Math.min(1, 0.12 * dtScale);
    bankTiltTarget *= Math.pow(0.9, dtScale);
    flapBoost *= Math.pow(0.955, dtScale);

    // Avance de fase del batir de alas
    if (!isPaused && isRevealed) {
      elapsedMotion += dt;
      const cadenceMod = 1 + 0.15 * Math.sin(elapsedMotion * 0.45);
      const omega = 2.3 * cadenceMod + flapBoost * 1.65;
      flapPhase += omega * dt;
    }

    ctx.clearRect(0, 0, mainStage.width, mainStage.height);

    // Particulas traseras
    for (let i = 0; i < 24; i++) {
      if (!prefersReducedMotion) embers[i].update(dtScale);
      embers[i].draw(ctx);
    }

    if (isRevealed && bodyCanvas) {
      const theme = THEMES[currentThemeIndex];
      const easeUnfurl = getUnfurlEase(now);
      const boostAmp = Math.min(0.28, flapBoost * 0.16);
      const bodyLiftY = Math.sin(flapPhase - 0.65) * 4.5 * easeUnfurl;
      const strokeIntensity = 0.5 + 0.5 * Math.sin(flapPhase);

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.translate(camera.x, camera.y);
      ctx.scale(camera.scale, camera.scale);

      // 1. Matriz de fondo tenue
      if (bgCanvas) {
        ctx.drawImage(bgCanvas, 0, 0, bgCanvas.width, bgCanvas.height, -camera.artW / 2, -camera.artH / 2, camera.artW, camera.artH);
      }

      // 2. Halo calido pulsante tras las alas
      drawWingAuraHalo(theme, easeUnfurl, bodyLiftY, strokeIntensity);

      // 3. Alas animadas DETRAS del cuerpo (Pase Bloom + Pase Primario)
      const wingBloomAlpha = (0.34 + 0.14 * strokeIntensity) * easeUnfurl;
      drawWingsLayer(wingBloomAlpha, 'screen', easeUnfurl, bodyLiftY, boostAmp);
      drawWingsLayer(Math.min(1, 0.15 + 0.85 * easeUnfurl), 'source-over', easeUnfurl, bodyLiftY, boostAmp);

      // 4. Cuerpo monocromatico ENCIMA de la costura de las alas
      ctx.save();
      ctx.globalAlpha = Math.min(1, easeUnfurl * 1.35);
      ctx.drawImage(
        bodyCanvas,
        0, 0, bodyCanvas.width, bodyCanvas.height,
        -camera.artW / 2, -camera.artH / 2 + bodyLiftY, camera.artW, camera.artH
      );
      ctx.restore();

      ctx.restore();
    }

    // Particulas delanteras y chispas interactivas
    for (let i = 24; i < embers.length; i++) {
      if (!prefersReducedMotion) embers[i].update(dtScale);
      embers[i].draw(ctx);
    }

    for (let i = sparkles.length - 1; i >= 0; i--) {
      sparkles[i].update(dtScale);
      if (sparkles[i].alpha <= 0) {
        sparkles.splice(i, 1);
      } else {
        sparkles[i].draw(ctx);
      }
    }

    if (!isBackgroundSuspended) {
      rafId = requestAnimationFrame(renderFrame);
    }
  }

  function startLoop() {
    if (isBackgroundSuspended || rafId !== null) return;
    lastFrameTime = 0;
    rafId = requestAnimationFrame(renderFrame);
  }

  function stopLoop() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function updateSuspensionState() {
    if (isBackgroundSuspended) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  document.addEventListener('visibilitychange', () => {
    isBackgroundSuspended = document.hidden;
    updateSuspensionState();
  });

  if (stageContainer) {
    stageContainer.addEventListener('contentvisibilityautostatechange', (event) => {
      isBackgroundSuspended = Boolean(event.skipped);
      updateSuspensionState();
    });
  }

  reducedMotionQuery.addEventListener('change', (event) => {
    prefersReducedMotion = event.matches;
    if (prefersReducedMotion) {
      isPaused = true;
    }
    syncPauseButtonUI();
  });

  // ========================================================
  // 8. GESTOS TACTILES, RATON Y TECLADO
  // ========================================================
  let touchStartDist = 0;
  let touchStartScale = 1;
  let isDragging = false;
  let pointerStartX = 0;
  let pointerStartY = 0;
  let lastX = 0;
  let lastY = 0;
  let dragMovedDist = 0;
  let lastTapTime = 0;

  function getDistance(t1, t2) {
    return Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
  }

  mainStage.addEventListener('touchstart', (e) => {
    if (e.touches.length === 1) {
      const now = performance.now();
      if (now - lastTapTime < 280) {
        camera.targetScale = camera.fitScale;
        camera.targetX = viewportWidth / 2;
        camera.targetY = viewportHeight / 2;
        lastTapTime = 0;
        triggerWingImpulse(e.touches[0].clientX, e.touches[0].clientY);
        return;
      }
      lastTapTime = now;
      isDragging = true;
      pointerStartX = e.touches[0].clientX;
      pointerStartY = e.touches[0].clientY;
      lastX = pointerStartX;
      lastY = pointerStartY;
      dragMovedDist = 0;
    } else if (e.touches.length === 2) {
      isDragging = false;
      touchStartDist = getDistance(e.touches[0], e.touches[1]);
      touchStartScale = camera.targetScale;
    }
  }, { passive: true });

  mainStage.addEventListener('touchmove', (e) => {
    if (e.touches.length === 1 && isDragging) {
      const cx = e.touches[0].clientX;
      const cy = e.touches[0].clientY;
      const dx = cx - lastX;
      const dy = cy - lastY;
      dragMovedDist += Math.hypot(dx, dy);
      camera.targetX += dx;
      camera.targetY += dy;
      windVelocity += dx * 0.14;
      bankTiltTarget = Math.max(-1, Math.min(1, bankTiltTarget + dx * 0.015));
      if (dragMovedDist > 8) {
        spawnSparkles(cx, cy, 2);
      }
      lastX = cx;
      lastY = cy;
    } else if (e.touches.length === 2 && touchStartDist > 0) {
      const currentDist = getDistance(e.touches[0], e.touches[1]);
      const factor = currentDist / touchStartDist;
      camera.targetScale = Math.min(Math.max(touchStartScale * factor, camera.fitScale * 0.5), camera.fitScale * 5.0);
    }
  }, { passive: true });

  mainStage.addEventListener('touchend', (e) => {
    if (e.touches.length === 0) {
      if (isDragging && dragMovedDist < 8) {
        triggerWingImpulse(lastX, lastY);
      }
      isDragging = false;
    } else if (e.touches.length === 1) {
      isDragging = true;
      lastX = e.touches[0].clientX;
      lastY = e.touches[0].clientY;
    }
  });

  mainStage.addEventListener('mousedown', (e) => {
    isDragging = true;
    pointerStartX = e.clientX;
    pointerStartY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
    dragMovedDist = 0;
  });

  window.addEventListener('mousemove', (e) => {
    if (!isDragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    dragMovedDist += Math.hypot(dx, dy);
    camera.targetX += dx;
    camera.targetY += dy;
    windVelocity += dx * 0.14;
    bankTiltTarget = Math.max(-1, Math.min(1, bankTiltTarget + dx * 0.015));
    if (dragMovedDist > 8) {
      spawnSparkles(e.clientX, e.clientY, 2);
    }
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener('mouseup', (e) => {
    if (isDragging && dragMovedDist < 8) {
      triggerWingImpulse(e.clientX, e.clientY);
    }
    isDragging = false;
  });

  mainStage.addEventListener('wheel', (e) => {
    e.preventDefault();
    const zoomDelta = e.deltaY < 0 ? 1.14 : 0.88;
    camera.targetScale = Math.min(Math.max(camera.targetScale * zoomDelta, camera.fitScale * 0.5), camera.fitScale * 5.0);
  }, { passive: false });

  // ========================================================
  // 9. SINTETIZADOR AMBIENTAL ETEREO (RE FRIGIO / MENOR)
  // ========================================================
  class WingedSoundtrack {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.filter = null;
      this.delay = null;
      this.delayFeedback = null;
      this.isPlaying = false;
      this.isMuted = false;
      this.chordStep = 0;
      this.loopTimer = null;
      this.chimeTimer = null;

      // Progresion nocturna en Re menor / frigio
      this.progression = [
        [146.83, 220.00, 261.63, 349.23], // Dm7
        [116.54, 174.61, 220.00, 293.66], // Bbmaj7
        [155.56, 233.08, 293.66, 392.00], // Ebmaj7
        [130.81, 196.00, 246.94, 329.63]  // Cmaj7/E
      ];

      this.chimes = [587.33, 698.46, 880.00, 1046.50, 1318.51];
    }

    init() {
      if (this.ctx) return;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.master = this.ctx.createGain();
      this.master.gain.setValueAtTime(0.001, this.ctx.currentTime);

      this.filter = this.ctx.createBiquadFilter();
      this.filter.type = 'lowpass';
      this.filter.frequency.setValueAtTime(760, this.ctx.currentTime);
      this.filter.Q.setValueAtTime(1.6, this.ctx.currentTime);

      this.delay = this.ctx.createDelay();
      this.delay.delayTime.setValueAtTime(0.52, this.ctx.currentTime);
      this.delayFeedback = this.ctx.createGain();
      this.delayFeedback.gain.setValueAtTime(0.36, this.ctx.currentTime);

      this.filter.connect(this.master);
      this.filter.connect(this.delay);
      this.delay.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delay);
      this.delay.connect(this.master);
      this.master.connect(this.ctx.destination);
    }

    start() {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      if (this.isPlaying) return;

      this.isPlaying = true;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(0.22, t + 3.0);

      this.playChord();
      this.scheduleChimes();
    }

    playChord() {
      if (this.loopTimer) {
        clearTimeout(this.loopTimer);
        this.loopTimer = null;
      }
      if (!this.isPlaying || !this.ctx || this.isMuted) return;

      const chord = this.progression[this.chordStep];
      this.chordStep = (this.chordStep + 1) % this.progression.length;

      chord.forEach((freq, idx) => {
        setTimeout(() => {
          if (!this.isPlaying || !this.ctx || this.isMuted) return;
          const now = this.ctx.currentTime;
          const osc1 = this.ctx.createOscillator();
          const osc2 = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc1.type = 'sine';
          osc1.frequency.setValueAtTime(freq, now);

          osc2.type = 'triangle';
          osc2.frequency.setValueAtTime(freq * 1.004, now);

          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.075, now + 2.2);
          gain.gain.linearRampToValueAtTime(0.001, now + 6.4);

          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(this.filter);

          osc1.start(now);
          osc2.start(now);
          osc1.stop(now + 6.6);
          osc2.stop(now + 6.6);
        }, idx * 140);
      });

      this.loopTimer = setTimeout(() => {
        this.playChord();
      }, 5600);
    }

    scheduleChimes() {
      if (this.chimeTimer) {
        clearTimeout(this.chimeTimer);
        this.chimeTimer = null;
      }
      if (!this.isPlaying) return;
      const delayTime = 3400 + Math.random() * 4400;
      this.chimeTimer = setTimeout(() => {
        if (this.ctx && !this.isMuted && this.isPlaying) {
          const note = this.chimes[Math.floor(Math.random() * this.chimes.length)];
          const now = this.ctx.currentTime;
          const chimeOsc = this.ctx.createOscillator();
          const chimeGain = this.ctx.createGain();

          chimeOsc.type = 'sine';
          chimeOsc.frequency.setValueAtTime(note, now);

          chimeGain.gain.setValueAtTime(0.001, now);
          chimeGain.gain.linearRampToValueAtTime(0.028, now + 0.12);
          chimeGain.gain.linearRampToValueAtTime(0.001, now + 3.2);

          chimeOsc.connect(chimeGain);
          chimeGain.connect(this.filter);

          chimeOsc.start(now);
          chimeOsc.stop(now + 3.4);
        }
        this.scheduleChimes();
      }, delayTime);
    }

    toggleMute() {
      if (!this.ctx) return false;
      this.isMuted = !this.isMuted;
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(this.isMuted ? 0.001 : 0.22, t + 0.35);
      if (this.isMuted) {
        if (this.loopTimer) {
          clearTimeout(this.loopTimer);
          this.loopTimer = null;
        }
      } else {
        this.playChord();
      }
      return !this.isMuted;
    }
  }

  const soundtrack = new WingedSoundtrack();

  // ========================================================
  // 10. EVENTOS DE INTERFAZ Y CONTROLES
  // ========================================================
  function hideIntroImmediatelyOrAfterTransition() {
    const finishHide = () => {
      introScreen.hidden = true;
    };
    if (prefersReducedMotion) {
      finishHide();
      return;
    }
    requestAnimationFrame(() => {
      if (introScreen.getAnimations().length === 0) {
        finishHide();
      } else {
        introScreen.addEventListener('transitionend', finishHide, { once: true });
        setTimeout(finishHide, 1400);
      }
    });
  }

  function startExperience() {
    if (isRevealed) return;
    soundtrack.start();
    introScreen.classList.add('screen-hidden');
    introScreen.setAttribute('aria-hidden', 'true');
    introScreen.tabIndex = -1;
    hideIntroImmediatelyOrAfterTransition();
    triggerReveal();

    setTimeout(() => {
      controlDock.inert = false;
      controlDock.classList.remove('dock-hidden');
      gestureHint.classList.remove('hint-hidden');

      setTimeout(() => {
        gestureHint.classList.add('hint-hidden');
      }, 4200);
    }, 1200);
  }

  introScreen.addEventListener('click', startExperience);

  pauseBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    isPaused = !isPaused;
    syncPauseButtonUI();
  });

  themeBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    currentThemeIndex = (currentThemeIndex + 1) % THEMES.length;
    applyTheme(THEMES[currentThemeIndex]);
  });

  resetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    camera.targetScale = camera.fitScale;
    camera.targetX = viewportWidth / 2;
    camera.targetY = viewportHeight / 2;
  });

  audioBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const isNowPlaying = soundtrack.toggleMute();
    if (isNowPlaying) {
      iconAudioOn.classList.remove('hidden');
      iconAudioOff.classList.add('hidden');
      audioBtn.setAttribute('aria-label', 'Silenciar sonido');
    } else {
      iconAudioOn.classList.add('hidden');
      iconAudioOff.classList.remove('hidden');
      audioBtn.setAttribute('aria-label', 'Activar sonido');
    }
  });

  window.addEventListener('resize', () => {
    resizeStage();
    updateFitScale();
  });

  window.addEventListener('orientationchange', () => {
    setTimeout(() => {
      resizeStage();
      updateFitScale();
    }, 250);
  });

  // Inicializacion
  resizeStage();
  applyTheme(THEMES[currentThemeIndex]);
  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => {
      applyTheme(THEMES[currentThemeIndex]);
    });
  }
  updateFitScale();
  syncPauseButtonUI();
  startLoop();
})();
