/**
 * app.js
 * Orquestador principal del herbario digital "Nosotros":
 * umbral cifrado, cronometro vivo, fase lunar, filtros, rituales de apertura,
 * particulas atmosfericas y Modo Creador con sincronizacion directa a GitHub.
 */

import {
  clearLocalDraftState,
  decryptVaultEnvelope,
  encryptMediaBinary,
  encryptVaultEnvelope,
  generateMasterMediaKeyBase64,
  getAllPendingMedia,
  loadLocalDraftState,
  resolveMediaUrl,
  revokeCachedMediaUrls,
  saveLocalDraftEnvelope,
  savePendingMediaBlob
} from './crypto-vault.js';

import {
  compressImageFile,
  loadGitHubConfig,
  publishVaultToGitHub,
  saveGitHubConfig,
  verifyConnection
} from './github-sync.js';

import {
  formatDuration,
  NocturnalAmbience,
  RitualAudioVisualizer,
  VoiceRecorder
} from './ambient-audio.js';

/* ==================== CONSTANTES Y ESTADO ==================== */

const CATEGORY_META = {
  all: { label: 'Todos', icon: 'ph-squares-four' },
  carta: { label: 'Cartas', icon: 'ph-envelope-simple' },
  poema: { label: 'Poemas', icon: 'ph-feather' },
  retrato: { label: 'Retratos de ella', icon: 'ph-aperture' },
  historia: { label: 'Historia', icon: 'ph-compass-rose' },
  audio: { label: 'Audios', icon: 'ph-waveform' }
};

const SESSION_KEY = 'nosotros_session_pass';
const FAVS_KEY = 'nosotros_favorites';

const state = {
  envelope: null,
  payload: null,
  passphrase: '',
  isDirty: false,
  activeCategory: 'all',
  onlyFavorites: false,
  sortOrder: 'desc',
  favorites: new Set(),
  currentEntryId: null,
  filteredEntries: [],
  particlesPaused: false,
  composeDirty: false,
  composeImages: [],
  composeAudio: null,
  chronoTimer: null,
  activeVisualizer: null,
  activeRitualAudio: null,
  activeAtmoStop: null,
  voiceRecorder: new VoiceRecorder(),
  isRecording: false,
  recTimerId: null,
  recSeconds: 0,
  ambience: new NocturnalAmbience()
};

/* ==================== UTILIDADES ==================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatRichInline(text) {
  const safe = escapeHtml(text);
  return safe.replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function formatDateEs(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('es-CL', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(dt);
}

let toastTimer = null;
function showToast(msg, duration = 3600) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, duration);
}

function runViewTransition(updateDom, focusSelector) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!document.startViewTransition || reduced) {
    updateDom();
    if (focusSelector) $(focusSelector)?.focus();
    return;
  }
  const vt = document.startViewTransition(() => {
    updateDom();
  });
  vt.finished.finally(() => {
    if (focusSelector) $(focusSelector)?.focus();
  });
}

function loadFavorites() {
  try {
    const arr = JSON.parse(localStorage.getItem(FAVS_KEY) || '[]');
    state.favorites = new Set(Array.isArray(arr) ? arr : []);
  } catch {
    state.favorites = new Set();
  }
}

function saveFavorites() {
  localStorage.setItem(FAVS_KEY, JSON.stringify(Array.from(state.favorites)));
}

/* ==================== CARGA DE VAULT ==================== */

async function loadInitialEnvelope() {
  const localDraft = await loadLocalDraftState();
  if (localDraft.envelope) {
    state.isDirty = localDraft.isDirty;
    return localDraft.envelope;
  }

  try {
    const res = await fetch(`./data/vault.json?v=${Date.now()}`, { cache: 'no-cache' });
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Fallback al script embebido cuando se abre sin servidor
  }

  const bootstrapEl = $('#vault-bootstrap');
  if (bootstrapEl && bootstrapEl.textContent.trim()) {
    return JSON.parse(bootstrapEl.textContent);
  }
  throw new Error('No se pudo cargar el archivo cifrado del herbario.');
}

async function persistVaultLocally(newPassphrase = null) {
  const pass = newPassphrase || state.passphrase;
  const envelope = await encryptVaultEnvelope(state.payload, pass, {
    publicTitle: state.envelope?.publicTitle || 'Nosotros',
    hint: state.envelope?.hint || 'La palabra que abre nuestro herbario'
  });
  state.envelope = envelope;
  state.passphrase = pass;
  state.isDirty = true;
  sessionStorage.setItem(SESSION_KEY, pass);
  await saveLocalDraftEnvelope(envelope);
  updateDirtyIndicator();
}

function updateDirtyIndicator() {
  const badge = $('#dirty-badge');
  if (badge) badge.hidden = !state.isDirty;
  const colMeta = $('#colophon-meta');
  if (colMeta) {
    colMeta.textContent = state.isDirty
      ? 'Hay cambios locales pendientes de subir en Modo Creador · Nube'
      : 'Custodiado en la nube · Cifrado de extremo a extremo';
  }
}

/* ==================== CRONOMETRO Y FASE LUNAR ==================== */

function calculateMoonPhase(date = new Date()) {
  const synodicMonth = 29.530588853;
  const knownNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
  const diffDays = (date.getTime() - knownNewMoon) / 86400000;
  const cycle = ((diffDays % synodicMonth) + synodicMonth) % synodicMonth;
  const ratio = cycle / synodicMonth;
  const illumination = Math.round(((1 - Math.cos(ratio * 2 * Math.PI)) / 2) * 100);

  let name = 'Luna nueva';
  if (ratio >= 0.03 && ratio < 0.22) name = 'Luna creciente';
  else if (ratio >= 0.22 && ratio < 0.28) name = 'Cuarto creciente';
  else if (ratio >= 0.28 && ratio < 0.47) name = 'Gibosa creciente';
  else if (ratio >= 0.47 && ratio < 0.53) name = 'Luna llena';
  else if (ratio >= 0.53 && ratio < 0.72) name = 'Gibosa menguante';
  else if (ratio >= 0.72 && ratio < 0.78) name = 'Cuarto menguante';
  else if (ratio >= 0.78 && ratio < 0.97) name = 'Luna menguante';

  return { ratio, illumination, name };
}

function renderMoonPhase() {
  const moon = calculateMoonPhase(new Date());
  $('#lunar-name').textContent = moon.name;
  $('#lunar-illum').textContent = `Iluminacion ${moon.illumination}%`;
  const discLit = $('#moon-disc-lit');
  if (discLit) {
    const pct = Math.max(4, moon.illumination);
    const waxing = moon.ratio <= 0.5;
    discLit.style.clipPath = waxing
      ? `inset(0 0 0 ${100 - pct}%)`
      : `inset(0 ${100 - pct}% 0 0)`;
  }
}

function startChronometer() {
  if (state.chronoTimer) clearInterval(state.chronoTimer);
  const update = () => {
    const startStr = state.payload?.settings?.relationshipStart || '2024-06-15T20:00:00';
    const start = new Date(startStr);
    const now = new Date();
    const diffMs = Math.max(0, now.getTime() - start.getTime());
    const totalSec = Math.floor(diffMs / 1000);
    const days = Math.floor(totalSec / 86400);
    const years = Math.floor(days / 365);
    const remDays = days % 365;
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    const pad = (n) => String(n).padStart(2, '0');
    const yearPrefix = years > 0 ? `${years}a ` : '';
    $('#chrono-readout').textContent = `${yearPrefix}${remDays}d · ${pad(hours)}h ${pad(mins)}m ${pad(secs)}s`;
  };
  update();
  state.chronoTimer = window.setInterval(update, 1000);
}

/* ==================== PARTICULAS AMBIENTALES ==================== */

function initAmbientSpores() {
  const canvas = $('#ambient-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) {
    state.particlesPaused = true;
    $('#btn-particles-label').textContent = 'Activar esporas';
  }

  let width = 0;
  let height = 0;
  const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener('resize', resize);

  const spores = Array.from({ length: 28 }, () => ({
    x: Math.random() * width,
    y: Math.random() * height,
    r: 0.9 + Math.random() * 1.8,
    vx: (Math.random() - 0.5) * 0.18,
    vy: -0.08 - Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2
  }));

  const loop = () => {
    ctx.clearRect(0, 0, width, height);
    if (!state.particlesPaused) {
      for (const p of spores) {
        p.x += p.vx + Math.sin(p.phase) * 0.12;
        p.y += p.vy;
        p.phase += 0.012;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        const alpha = 0.12 + (Math.sin(p.phase) * 0.5 + 0.5) * 0.26;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(156, 196, 178, ${alpha.toFixed(3)})`;
        ctx.fill();
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

function startRitualAtmosphere(effect) {
  if (state.activeAtmoStop) {
    state.activeAtmoStop();
    state.activeAtmoStop = null;
  }

  const dialog = $('#ritual-dialog');
  const canvas = $('#ritual-atmosphere');
  if (!canvas || !dialog) return;

  dialog.classList.toggle('atmo-heartbeat', effect === 'heartbeat');
  const ctx = canvas.getContext('2d');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (effect === 'none' || effect === 'heartbeat' || reduced || state.particlesPaused) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  let rafId = null;
  let running = true;

  const resize = () => {
    const rect = dialog.getBoundingClientRect();
    canvas.width = Math.max(300, Math.round(rect.width));
    canvas.height = Math.max(300, Math.round(rect.height));
  };
  resize();

  const count = effect === 'rain' ? 46 : effect === 'stardust' ? 42 : 24;
  const items = Array.from({ length: count }, () => ({
    x: Math.random() * canvas.width,
    y: Math.random() * canvas.height,
    size: effect === 'petals' ? 4 + Math.random() * 5 : 1 + Math.random() * 2.2,
    vx: effect === 'rain' ? -0.35 : (Math.random() - 0.5) * 0.45,
    vy: effect === 'rain' ? 2.6 + Math.random() * 2.2 : effect === 'spores' ? -0.35 - Math.random() * 0.3 : 0.45 + Math.random() * 0.55,
    angle: Math.random() * Math.PI * 2,
    spin: (Math.random() - 0.5) * 0.025
  }));

  const tick = () => {
    if (!running) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const p of items) {
      p.x += p.vx;
      p.y += p.vy;
      p.angle += p.spin;
      if (p.y > canvas.height + 16) { p.y = -12; p.x = Math.random() * canvas.width; }
      if (p.y < -16) { p.y = canvas.height + 12; p.x = Math.random() * canvas.width; }
      if (p.x > canvas.width + 16) p.x = -12;
      if (p.x < -16) p.x = canvas.width + 12;

      if (effect === 'rain') {
        ctx.strokeStyle = 'rgba(156, 196, 178, 0.24)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - 1.5, p.y + 11);
        ctx.stroke();
      } else if (effect === 'petals') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = 'rgba(224, 231, 227, 0.26)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * 0.46, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (effect === 'stardust') {
        const twinkle = 0.16 + Math.abs(Math.sin(p.angle * 2.5)) * 0.55;
        ctx.fillStyle = `rgba(224, 231, 227, ${twinkle.toFixed(3)})`;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      } else {
        const glow = 0.22 + Math.abs(Math.sin(p.angle * 1.4)) * 0.45;
        ctx.fillStyle = `rgba(156, 196, 178, ${glow.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    rafId = requestAnimationFrame(tick);
  };
  tick();

  state.activeAtmoStop = () => {
    running = false;
    cancelAnimationFrame(rafId);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };
}

/* ==================== RENDER DE BIBLIOTECA ==================== */

async function applySettingsToUi() {
  const s = state.payload.settings;
  $('#brand-title').textContent = state.envelope?.publicTitle || 'Nosotros';
  $('#brand-for').textContent = s.herName ? `Para ${s.herName}` : '';
  $('#hero-eyebrow').textContent = s.heroEyebrow || 'HERBARIO NOCTURNO · ARCHIVO VIVO';
  $('#hero-headline').innerHTML = formatRichInline(
    s.heroHeadline || 'Para que lo nuestro *perdure*, siempre va a estar en la *nube*.'
  );
  $('#hero-subtext').textContent = s.heroSubtext || '';
  $('#chrono-note').textContent = s.chronometerNote || '';
  $('#colophon-sig').textContent = s.hisSignature || 'Con todo mi amor';
  $('#tally-num').textContent = String(state.payload.entries.length);

  if (s.ambientMode === 'custom' && s.ambientMedia) {
    try {
      const url = await resolveMediaUrl(s.ambientMedia, state.payload.masterMediaKey);
      state.ambience.setMode('custom', url);
    } catch {
      state.ambience.setMode('generative', null);
    }
  } else {
    state.ambience.setMode('generative', null);
  }

  startChronometer();
  renderMoonPhase();
  updateDirtyIndicator();
}

function renderFilterStrip() {
  const strip = $('#filter-strip');
  const entries = state.payload.entries;
  const counts = { all: entries.length };
  for (const key of Object.keys(CATEGORY_META)) {
    if (key !== 'all') {
      counts[key] = entries.filter((e) => e.type === key).length;
    }
  }

  strip.innerHTML = Object.entries(CATEGORY_META)
    .map(([key, meta]) => {
      const active = state.activeCategory === key;
      return `
        <button type="button" class="filter-btn" data-cat="${key}" aria-pressed="${active}">
          <i class="ph ${meta.icon}" aria-hidden="true"></i>
          <span>${meta.label}</span>
          <span class="filter-count">${counts[key] ?? 0}</span>
        </button>
      `;
    })
    .join('');

  $$('.filter-btn', strip).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.activeCategory = btn.dataset.cat;
      renderFilterStrip();
      renderSpecimenGrid();
    });
  });
}

function getFilteredEntries() {
  let list = [...state.payload.entries];
  if (state.activeCategory !== 'all') {
    list = list.filter((e) => e.type === state.activeCategory);
  }
  if (state.onlyFavorites) {
    list = list.filter((e) => state.favorites.has(e.id));
  }
  list.sort((a, b) => {
    const da = a.date || '';
    const db = b.date || '';
    return state.sortOrder === 'desc' ? db.localeCompare(da) : da.localeCompare(db);
  });
  return list;
}

function buildCardVisualHtml(entry) {
  if (entry.images && entry.images.length > 0) {
    return `<img data-lazy-entry="${escapeHtml(entry.id)}" alt="${escapeHtml(entry.images[0].caption || entry.title)}" src="" loading="lazy">`;
  }
  if (entry.type === 'carta') {
    return `
      <div class="visual-envelope">
        <div class="envelope-flap-line" aria-hidden="true"></div>
        <div class="wax-crest" aria-hidden="true"><i class="ph ph-seal"></i></div>
      </div>
    `;
  }
  if (entry.type === 'poema') {
    const lines = (entry.body || '').split('\n').filter((l) => l.trim()).slice(0, 2);
    return `
      <div class="visual-poem">
        <p class="visual-poem-line">${formatRichInline(lines[0] || 'Versos guardados en silencio')}</p>
        <p class="visual-poem-line faded">${formatRichInline(lines[1] || 'Toca para revelar cada linea')}</p>
      </div>
    `;
  }
  if (entry.type === 'audio' || entry.audio) {
    const heights = [12, 22, 34, 18, 40, 26, 16, 36, 28, 14, 30, 20, 38, 16, 24, 12];
    const bars = heights.map((h) => `<span style="height:${h}px"></span>`).join('');
    return `
      <div class="visual-audio">
        <div class="static-wave" aria-hidden="true">${bars}</div>
      </div>
    `;
  }
  return `
    <div class="visual-poem">
      <p class="visual-poem-line">${escapeHtml(entry.title)}</p>
    </div>
  `;
}

async function hydrateCardImages(grid) {
  const imgs = $$('img[data-lazy-entry]', grid);
  for (const img of imgs) {
    const entry = state.payload.entries.find((e) => e.id === img.dataset.lazyEntry);
    if (!entry || !entry.images || !entry.images[0]) continue;
    try {
      const url = await resolveMediaUrl(entry.images[0], state.payload.masterMediaKey);
      img.src = url;
    } catch {
      img.alt = 'Imagen cifrada no disponible';
    }
  }
}

function renderSpecimenGrid() {
  const grid = $('#specimen-grid');
  const entries = getFilteredEntries();
  state.filteredEntries = entries;

  if (entries.length === 0) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>Aun no hay piezas en esta seccion</h3>
        <p>Puedes escribir una carta, subir fotos de ella o grabar una nota de voz desde Modo Creador.</p>
        <button type="button" class="btn btn-primary btn-sm" id="btn-empty-add">Crear primera pieza</button>
      </div>
    `;
    $('#btn-empty-add')?.addEventListener('click', () => openCreatorDialog());
    return;
  }

  grid.innerHTML = entries
    .map((entry) => {
      const cat = CATEGORY_META[entry.type] || CATEGORY_META.historia;
      const isFav = state.favorites.has(entry.id);
      const hasAudio = Boolean(entry.audio);
      const photoCount = entry.images ? entry.images.length : 0;

      return `
        <button type="button" class="specimen-card ${entry.featured ? 'is-featured' : ''}" data-open-id="${escapeHtml(entry.id)}">
          <div class="specimen-visual">
            ${buildCardVisualHtml(entry)}
          </div>
          <div class="specimen-body">
            <div class="specimen-meta">
              <span class="specimen-kind">${escapeHtml(entry.code || 'ESP')} · ${escapeHtml(cat.label)}</span>
              <span>${escapeHtml(formatDateEs(entry.date))}</span>
            </div>
            <h3 class="specimen-title">${escapeHtml(entry.title)}</h3>
            <p class="specimen-teaser">${escapeHtml(entry.teaser || '')}</p>
            <div class="specimen-foot">
              <span>Entrar al recuerdo</span>
              <span class="specimen-badges">
                ${photoCount > 1 ? `<i class="ph ph-images" title="${photoCount} fotos" aria-hidden="true"></i>` : ''}
                ${hasAudio ? '<i class="ph ph-waveform" title="Incluye audio" aria-hidden="true"></i>' : ''}
                ${isFav ? '<i class="ph-fill ph-heart is-fav" title="Guardado" aria-hidden="true"></i>' : ''}
                <i class="ph ph-arrow-up-right" aria-hidden="true"></i>
              </span>
            </div>
          </div>
        </button>
      `;
    })
    .join('');

  $$('.specimen-card', grid).forEach((card) => {
    card.addEventListener('click', () => {
      const entry = state.payload.entries.find((e) => e.id === card.dataset.openId);
      if (entry) openRitualDialog(entry);
    });
  });

  hydrateCardImages(grid);
}

/* ==================== RITUALES DE APERTURA (<dialog>) ==================== */

function teardownRitualMedia() {
  if (state.activeRitualAudio) {
    state.activeRitualAudio.pause();
    state.activeRitualAudio = null;
  }
  if (state.activeVisualizer) {
    state.activeVisualizer.destroy();
    state.activeVisualizer = null;
  }
  if (state.activeAtmoStop) {
    state.activeAtmoStop();
    state.activeAtmoStop = null;
  }
}

function renderProseBlock(bodyText) {
  if (!bodyText || !bodyText.trim()) return '';
  const paragraphs = bodyText.split(/\n{2,}/).filter((p) => p.trim());
  return `
    <div class="prose-body">
      ${paragraphs
        .map((p) => `<p>${formatRichInline(p).replace(/\n/g, '<br>')}</p>`)
        .join('')}
    </div>
  `;
}

function renderPoemBlock(bodyText) {
  const stanzas = (bodyText || '').split(/\n{2,}/).filter((s) => s.trim());
  let verseIdx = 0;
  const html = stanzas
    .map((stanza) => {
      const lines = stanza.split('\n').filter((l) => l.trim());
      return `
        <div class="poem-stanza">
          ${lines
            .map((line) => {
              const delay = verseIdx * 240;
              verseIdx += 1;
              return `<p class="poem-verse anim-verse" style="--verse-delay:${delay}ms">${formatRichInline(line)}</p>`;
            })
            .join('')}
        </div>
      `;
    })
    .join('');

  return `
    <div style="display:flex; justify-content:flex-end; margin-bottom:1rem;">
      <button type="button" id="btn-poem-all" class="btn btn-subtle btn-sm">Mostrar completo ahora</button>
    </div>
    <div id="poem-stanzas" class="poem-stanzas">${html}</div>
  `;
}

async function mountGallerySection(container, entry, isDarkroom) {
  if (!entry.images || entry.images.length === 0) return;
  const resolved = [];
  for (const img of entry.images) {
    try {
      const url = await resolveMediaUrl(img, state.payload.masterMediaKey);
      resolved.push({ ...img, url });
    } catch {
      // skip broken image
    }
  }
  if (resolved.length === 0) return;

  let activeIdx = 0;
  const galleryEl = document.createElement('div');
  galleryEl.className = 'ritual-gallery';

  const renderPhoto = (develop = false) => {
    const current = resolved[activeIdx];
    const thumbsHtml = resolved.length > 1
      ? `<div class="gallery-thumbs">
          ${resolved
            .map(
              (item, idx) => `
              <button type="button" class="gallery-thumb ${idx === activeIdx ? 'active' : ''}" data-thumb="${idx}" aria-label="Ver foto ${idx + 1}">
                <img src="${escapeHtml(item.url)}" alt="${escapeHtml(item.caption || entry.title)}">
              </button>`
            )
            .join('')}
        </div>`
      : '';

    galleryEl.innerHTML = `
      <div class="darkroom-frame ${develop ? 'developing' : ''}" id="darkroom-frame">
        <img src="${escapeHtml(current.url)}" alt="${escapeHtml(current.caption || entry.title)}">
      </div>
      <div class="gallery-bar">
        <p class="gallery-caption">${escapeHtml(current.caption || '')}</p>
        <button type="button" id="btn-silver-toggle" class="btn btn-subtle btn-sm" aria-pressed="false">
          <i class="ph ph-moon-stars" aria-hidden="true"></i>
          <span>Tono plata nocturna</span>
        </button>
      </div>
      ${thumbsHtml}
    `;

    $('#btn-silver-toggle', galleryEl)?.addEventListener('click', (e) => {
      const btn = e.currentTarget;
      const frame = $('#darkroom-frame', galleryEl);
      const next = btn.getAttribute('aria-pressed') !== 'true';
      btn.setAttribute('aria-pressed', String(next));
      frame.classList.toggle('silver-tone', next);
    });

    $$('.gallery-thumb', galleryEl).forEach((tBtn) => {
      tBtn.addEventListener('click', () => {
        activeIdx = Number(tBtn.dataset.thumb);
        renderPhoto(false);
      });
    });
  };

  renderPhoto(isDarkroom);
  container.appendChild(galleryEl);
}

async function mountAudioSection(container, entry) {
  if (!entry.audio) return;
  let audioUrl = '';
  try {
    audioUrl = await resolveMediaUrl(entry.audio, state.payload.masterMediaKey);
  } catch {
    const err = document.createElement('p');
    err.className = 'field-error';
    err.textContent = 'No se pudo descifrar el audio adjunto.';
    container.appendChild(err);
    return;
  }

  const box = document.createElement('div');
  box.className = 'audio-ritual-box';
  box.innerHTML = `
    <div class="audio-ritual-top">
      <p class="audio-ritual-title">${escapeHtml(entry.audio.title || 'Nota de voz')}</p>
      <span class="audio-time" id="ritual-audio-time">0:00 / ${formatDuration(entry.audio.durationSec || 0)}</span>
    </div>
    <canvas id="ritual-wave-canvas" class="audio-wave-canvas" width="680" height="76" aria-hidden="true"></canvas>
    <div class="audio-controls-row">
      <button type="button" id="btn-audio-play" class="btn btn-primary btn-sm">
        <i class="ph ph-play" aria-hidden="true"></i>
        <span>Reproducir</span>
      </button>
      <input type="range" id="ritual-audio-scrub" class="audio-scrubber" min="0" max="100" value="0" aria-label="Posicion del audio">
    </div>
  `;
  container.appendChild(box);

  const audioEl = new Audio(audioUrl);
  state.activeRitualAudio = audioEl;
  const canvas = $('#ritual-wave-canvas', box);
  const visualizer = new RitualAudioVisualizer(audioEl, canvas);
  state.activeVisualizer = visualizer;

  const playBtn = $('#btn-audio-play', box);
  const scrub = $('#ritual-audio-scrub', box);
  const timeEl = $('#ritual-audio-time', box);

  const updateTime = () => {
    const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : (entry.audio.durationSec || 0);
    timeEl.textContent = `${formatDuration(audioEl.currentTime)} / ${formatDuration(dur)}`;
    if (dur > 0) {
      scrub.value = String(Math.round((audioEl.currentTime / dur) * 100));
    }
  };

  audioEl.addEventListener('timeupdate', updateTime);
  audioEl.addEventListener('loadedmetadata', updateTime);
  audioEl.addEventListener('ended', () => {
    visualizer.stop();
    playBtn.innerHTML = '<i class="ph ph-play" aria-hidden="true"></i><span>Reproducir</span>';
  });

  scrub.addEventListener('input', () => {
    const dur = Number.isFinite(audioEl.duration) ? audioEl.duration : 0;
    if (dur > 0) {
      audioEl.currentTime = (Number(scrub.value) / 100) * dur;
    }
  });

  playBtn.addEventListener('click', async () => {
    if (audioEl.paused) {
      try {
        await audioEl.play();
        visualizer.start();
        playBtn.innerHTML = '<i class="ph ph-pause" aria-hidden="true"></i><span>Pausar</span>';
      } catch {
        showToast('No se pudo reproducir el audio.');
      }
    } else {
      audioEl.pause();
      visualizer.stop();
      playBtn.innerHTML = '<i class="ph ph-play" aria-hidden="true"></i><span>Reproducir</span>';
    }
  });
}

async function openRitualDialog(entry, isPreview = false) {
  teardownRitualMedia();
  const dialog = $('#ritual-dialog');
  state.currentEntryId = entry.id;

  const cat = CATEGORY_META[entry.type] || CATEGORY_META.historia;
  $('#ritual-meta-line').textContent = `${entry.code || 'ESP'} · ${cat.label}`;
  $('#ritual-title').textContent = entry.title || 'Sin titulo';
  $('#ritual-submeta').textContent = [formatDateEs(entry.date), entry.place].filter(Boolean).join(' · ');

  const stage = $('#ritual-stage');
  stage.innerHTML = '';

  const renderContentInside = async (target, isDarkroom, isVerses) => {
    if (entry.images && entry.images.length > 0) {
      await mountGallerySection(target, entry, isDarkroom);
    }
    if (entry.audio) {
      await mountAudioSection(target, entry);
    }
    const textWrap = document.createElement('div');
    textWrap.innerHTML = isVerses ? renderPoemBlock(entry.body) : renderProseBlock(entry.body);
    target.appendChild(textWrap);

    if (isVerses) {
      $('#btn-poem-all', textWrap)?.addEventListener('click', (e) => {
        $('#poem-stanzas', textWrap)?.classList.add('reveal-all');
        e.currentTarget.hidden = true;
      });
    }
  };

  if (entry.ritual === 'envelope') {
    const env = document.createElement('div');
    env.className = 'envelope-stage';
    env.innerHTML = `
      <button type="button" id="btn-break-seal" class="envelope-seal-btn" aria-label="Romper el sello y desplegar carta">
        <i class="ph ph-seal" aria-hidden="true"></i>
      </button>
      <p style="font-family:var(--serif); font-size:1.35rem; color:var(--silver);">Esta carta esta sellada para ti</p>
      <p style="color:var(--silver-soft); font-size:0.9rem;">Toca el sello plateado para desplegar el papel.</p>
    `;
    stage.appendChild(env);

    $('#btn-break-seal', env).addEventListener('click', async () => {
      stage.innerHTML = '';
      const sheet = document.createElement('div');
      sheet.className = 'letter-sheet unfolding';
      stage.appendChild(sheet);
      await renderContentInside(sheet, false, false);
    });
  } else {
    await renderContentInside(
      stage,
      entry.ritual === 'darkroom',
      entry.ritual === 'verses'
    );
  }

  // Boton favorito y navegacion secuencial
  const favBtn = $('#btn-ritual-fav');
  const isFav = state.favorites.has(entry.id);
  favBtn.setAttribute('aria-pressed', String(isFav));
  favBtn.hidden = isPreview;
  favBtn.innerHTML = isFav
    ? '<i class="ph-fill ph-heart" aria-hidden="true"></i><span>Guardado junto al corazon</span>'
    : '<i class="ph ph-heart" aria-hidden="true"></i><span>Guardar junto al corazon</span>';

  const navGroup = $('.ritual-nav-group');
  navGroup.hidden = isPreview || state.filteredEntries.length < 2;
  if (!navGroup.hidden) {
    const idx = state.filteredEntries.findIndex((e) => e.id === entry.id);
    $('#btn-ritual-prev').disabled = idx <= 0;
    $('#btn-ritual-next').disabled = idx < 0 || idx >= state.filteredEntries.length - 1;
  }

  if (!dialog.open) {
    dialog.showModal();
  }
  $('#ritual-scroll').scrollTop = 0;
  startRitualAtmosphere(entry.atmosphere || 'spores');
}

/* ==================== MODO CREADOR ==================== */

function setCreatorTab(tabId) {
  const tabs = $$('.creator-tab');
  tabs.forEach((tab) => {
    const active = tab.id === tabId;
    tab.setAttribute('aria-selected', String(active));
    const panel = $(`#${tab.getAttribute('aria-controls')}`);
    if (panel) panel.hidden = !active;
  });
}

function resetComposeForm() {
  $('#c-id').value = '';
  $('#c-type').value = 'carta';
  $('#c-date').value = new Date().toISOString().slice(0, 10);
  $('#c-title').value = '';
  $('#c-place').value = '';
  $('#c-teaser').value = '';
  $('#c-ritual').value = 'envelope';
  $('#c-atmosphere').value = 'spores';
  $('#c-body').value = '';
  $('#c-featured').checked = false;
  $('#c-images').value = '';
  $('#c-audio-file').value = '';
  $('#c-audio-title').value = '';
  state.composeImages = [];
  state.composeAudio = null;
  state.composeDirty = false;
  renderComposeImagesPreview();
  renderComposeAudioPreview();
}

async function loadEntryIntoCompose(entry) {
  resetComposeForm();
  $('#c-id').value = entry.id;
  $('#c-type').value = entry.type;
  $('#c-date').value = entry.date || '';
  $('#c-title').value = entry.title || '';
  $('#c-place').value = entry.place || '';
  $('#c-teaser').value = entry.teaser || '';
  $('#c-ritual').value = entry.ritual || 'dream';
  $('#c-atmosphere').value = entry.atmosphere || 'spores';
  $('#c-body').value = entry.body || '';
  $('#c-featured').checked = Boolean(entry.featured);

  state.composeImages = [];
  for (const img of entry.images || []) {
    let previewUrl = '';
    try {
      previewUrl = await resolveMediaUrl(img, state.payload.masterMediaKey);
    } catch {
      previewUrl = '';
    }
    state.composeImages.push({ ...img, previewUrl });
  }

  if (entry.audio) {
    let previewUrl = '';
    try {
      previewUrl = await resolveMediaUrl(entry.audio, state.payload.masterMediaKey);
    } catch {
      previewUrl = '';
    }
    state.composeAudio = { ...entry.audio, previewUrl };
    $('#c-audio-title').value = entry.audio.title || '';
  }

  renderComposeImagesPreview();
  renderComposeAudioPreview();
  setCreatorTab('tab-compose');
}

function renderComposeImagesPreview() {
  const wrap = $('#c-images-preview');
  if (state.composeImages.length === 0) {
    wrap.innerHTML = '';
    return;
  }
  wrap.innerHTML = state.composeImages
    .map(
      (img, i) => `
      <div class="media-preview-item">
        <img src="${escapeHtml(img.previewUrl || img.path)}" alt="Vista previa ${i + 1}">
        <input type="text" class="input" data-img-cap="${i}" value="${escapeHtml(img.caption || '')}" placeholder="Pie de foto">
        <button type="button" class="btn btn-danger btn-sm" data-img-del="${i}">Quitar</button>
      </div>
    `
    )
    .join('');

  $$('[data-img-cap]', wrap).forEach((inp) => {
    inp.addEventListener('input', () => {
      state.composeImages[Number(inp.dataset.imgCap)].caption = inp.value;
      state.composeDirty = true;
    });
  });
  $$('[data-img-del]', wrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.composeImages.splice(Number(btn.dataset.imgDel), 1);
      state.composeDirty = true;
      renderComposeImagesPreview();
    });
  });
}

function renderComposeAudioPreview() {
  const statusEl = $('#c-audio-status');
  const audioEl = $('#c-audio-preview');
  const clearBtn = $('#btn-audio-clear');
  if (!state.composeAudio) {
    statusEl.textContent = 'Sin audio adjunto.';
    audioEl.hidden = true;
    audioEl.src = '';
    clearBtn.hidden = true;
    return;
  }
  statusEl.textContent = `Audio listo (${formatDuration(state.composeAudio.durationSec || 0)})`;
  audioEl.src = state.composeAudio.previewUrl || '';
  audioEl.hidden = !state.composeAudio.previewUrl;
  clearBtn.hidden = false;
}

function renderManageTab() {
  const list = $('#manage-list');
  list.innerHTML = state.payload.entries
    .map(
      (e) => `
      <div class="manage-row">
        <div class="manage-row-info">
          <span class="manage-row-title">${escapeHtml(e.title)}</span>
          <span class="manage-row-sub">${escapeHtml(e.code || 'ESP')} · ${escapeHtml(e.type)} · ${escapeHtml(e.date || '')}</span>
        </div>
        <div class="manage-row-actions">
          <button type="button" class="btn btn-ghost btn-sm" data-edit="${escapeHtml(e.id)}">Editar</button>
          <button type="button" class="btn btn-danger btn-sm" data-delete="${escapeHtml(e.id)}">Eliminar</button>
        </div>
      </div>
    `
    )
    .join('');

  $$('[data-edit]', list).forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = state.payload.entries.find((item) => item.id === btn.dataset.edit);
      if (entry) loadEntryIntoCompose(entry);
    });
  });

  $$('[data-delete]', list).forEach((btn) => {
    btn.addEventListener('click', async () => {
      if (btn.dataset.armed !== 'true') {
        btn.dataset.armed = 'true';
        btn.textContent = 'Confirmar borrado';
        return;
      }
      state.payload.entries = state.payload.entries.filter((item) => item.id !== btn.dataset.delete);
      await persistVaultLocally();
      renderManageTab();
      renderFilterStrip();
      renderSpecimenGrid();
      $('#tally-num').textContent = String(state.payload.entries.length);
      showToast('Pieza eliminada localmente. Publica en Nube para sincronizar.');
    });
  });

  // Rellenar formulario de ajustes
  const s = state.payload.settings;
  $('#s-her-name').value = s.herName || '';
  $('#s-signature').value = s.hisSignature || '';
  $('#s-headline').value = s.heroHeadline || '';
  $('#s-subtext').value = s.heroSubtext || '';
  $('#s-start-date').value = (s.relationshipStart || '').slice(0, 16);
  $('#s-chrono-note').value = s.chronometerNote || '';
  $('#s-gate-hint').value = state.envelope?.hint || '';
  $('#s-new-pass').value = '';
  $('#s-ambient-status').textContent = s.ambientMode === 'custom' && s.ambientMedia
    ? `Usando pista propia cifrada (${s.ambientMedia.path}).`
    : 'Actualmente usando paisaje nocturno generativo.';
}

function renderCloudTab() {
  const cfg = loadGitHubConfig();
  $('#gh-owner').value = cfg.owner;
  $('#gh-repo').value = cfg.repo;
  $('#gh-branch').value = cfg.branch;
  $('#gh-token').value = cfg.token;
}

function openCreatorDialog() {
  resetComposeForm();
  renderManageTab();
  renderCloudTab();
  setCreatorTab('tab-compose');
  $('#unsaved-guard').classList.remove('visible');
  $('#btn-creator-discard').hidden = true;
  $('#creator-dialog').showModal();
}

function attemptCloseCreator() {
  const dialog = $('#creator-dialog');
  if (state.composeDirty) {
    $('#unsaved-guard').classList.add('visible');
    const discardBtn = $('#btn-creator-discard');
    discardBtn.hidden = false;
    discardBtn.focus();
    return;
  }
  dialog.close();
}

function nextSpecimenCode() {
  const nextNum = state.payload.entries.length + 1;
  return `ESP · ${String(nextNum).padStart(3, '0')}`;
}

/* ==================== DESBLOQUEO Y EVENTOS ==================== */

async function unlockWithPassphrase(passphrase, silent = false) {
  const payload = await decryptVaultEnvelope(state.envelope, passphrase);
  if (!payload.masterMediaKey) {
    payload.masterMediaKey = generateMasterMediaKeyBase64();
  }
  state.payload = payload;
  state.passphrase = passphrase;
  sessionStorage.setItem(SESSION_KEY, passphrase);

  await applySettingsToUi();
  renderFilterStrip();
  renderSpecimenGrid();

  const reveal = () => {
    $('#threshold-view').hidden = true;
    $('#library-view').hidden = false;
  };
  if (silent) {
    reveal();
  } else {
    runViewTransition(reveal, '#hero-headline');
  }
}

function lockLibrary() {
  state.ambience.stop();
  $('#btn-ambient').setAttribute('aria-pressed', 'false');
  $('#btn-ambient').classList.remove('is-playing');
  sessionStorage.removeItem(SESSION_KEY);
  revokeCachedMediaUrls();
  state.payload = null;
  state.passphrase = '';
  $('#gate-key-input').value = '';
  $('#gate-error').textContent = '';

  runViewTransition(() => {
    $('#library-view').hidden = true;
    $('#threshold-view').hidden = false;
  }, '#gate-key-input');
}

function wireDialogFallbacks() {
  // Fallback obligatorio de Modern Web Guidance para closedby="any" (Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of $$('dialog[closedby="any"]')) {
      let pressedOutside = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressedOutside = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e, dialog)) dialog.close();
      });
    }
  }

  $('#ritual-dialog').addEventListener('close', () => {
    teardownRitualMedia();
    $('#ritual-dialog').returnValue = '';
  });

  $('#creator-dialog').addEventListener('cancel', (e) => {
    if (state.composeDirty) {
      e.preventDefault();
      attemptCloseCreator();
    }
  });
}

function wireEvents() {
  // Puerta secreta
  $('#gate-toggle-vis').addEventListener('click', (e) => {
    const input = $('#gate-key-input');
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    e.currentTarget.setAttribute('aria-pressed', String(show));
    e.currentTarget.innerHTML = show
      ? '<i class="ph ph-eye-slash" aria-hidden="true"></i>'
      : '<i class="ph ph-eye" aria-hidden="true"></i>';
  });

  $('#threshold-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const keyInput = $('#gate-key-input');
    const errEl = $('#gate-error');
    const card = $('#threshold-card');
    const val = keyInput.value.trim();

    if (!val) {
      errEl.textContent = 'Escribe la palabra clave para abrir el archivo.';
      keyInput.focus();
      return;
    }

    errEl.textContent = '';
    const submitBtn = $('#gate-submit');
    submitBtn.disabled = true;

    try {
      await unlockWithPassphrase(val, false);
    } catch {
      errEl.textContent = 'Esa llave aun no abre esta cerradura. Intenta nuevamente.';
      card.classList.remove('shake');
      void card.offsetWidth;
      card.classList.add('shake');
      keyInput.select();
    } finally {
      submitBtn.disabled = false;
    }
  });

  // Controles de cabecera
  $('#btn-ambient').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    try {
      const active = await state.ambience.toggle();
      btn.setAttribute('aria-pressed', String(active));
      btn.classList.toggle('is-playing', active);
      $('#btn-ambient-label').textContent = active ? 'Sonando' : 'Ambiente';
    } catch {
      showToast('No se pudo activar el sonido ambiental.');
    }
  });

  $('#btn-particles').addEventListener('click', () => {
    state.particlesPaused = !state.particlesPaused;
    $('#btn-particles-label').textContent = state.particlesPaused ? 'Activar esporas' : 'Pausar esporas';
    $('#btn-particles').setAttribute(
      'aria-label',
      state.particlesPaused ? 'Activar esporas flotantes' : 'Pausar esporas flotantes'
    );
  });

  $('#btn-creator').addEventListener('click', () => openCreatorDialog());
  $('#btn-lock').addEventListener('click', () => lockLibrary());

  // Hero: abrir recuerdo al azar
  $('#btn-random-memory').addEventListener('click', () => {
    const list = state.payload?.entries || [];
    if (list.length === 0) return;
    const pick = list[Math.floor(Math.random() * list.length)];
    openRitualDialog(pick);
  });

  // Toolbar archivo
  $('#btn-only-favs').addEventListener('click', (e) => {
    state.onlyFavorites = !state.onlyFavorites;
    e.currentTarget.setAttribute('aria-pressed', String(state.onlyFavorites));
    renderSpecimenGrid();
  });

  $('#btn-sort').addEventListener('click', () => {
    state.sortOrder = state.sortOrder === 'desc' ? 'asc' : 'desc';
    $('#btn-sort-label').textContent = state.sortOrder === 'desc' ? 'Mas recientes' : 'Desde el origen';
    renderSpecimenGrid();
  });

  // Dialogo ritual: favorito y navegacion
  $('#btn-ritual-fav').addEventListener('click', () => {
    if (!state.currentEntryId) return;
    if (state.favorites.has(state.currentEntryId)) {
      state.favorites.delete(state.currentEntryId);
    } else {
      state.favorites.add(state.currentEntryId);
    }
    saveFavorites();
    const isFav = state.favorites.has(state.currentEntryId);
    const favBtn = $('#btn-ritual-fav');
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.innerHTML = isFav
      ? '<i class="ph-fill ph-heart" aria-hidden="true"></i><span>Guardado junto al corazon</span>'
      : '<i class="ph ph-heart" aria-hidden="true"></i><span>Guardar junto al corazon</span>';
    renderSpecimenGrid();
  });

  const navigateRitual = (delta) => {
    const idx = state.filteredEntries.findIndex((e) => e.id === state.currentEntryId);
    const next = state.filteredEntries[idx + delta];
    if (next) openRitualDialog(next);
  };
  $('#btn-ritual-prev').addEventListener('click', () => navigateRitual(-1));
  $('#btn-ritual-next').addEventListener('click', () => navigateRitual(1));

  // Modo Creador: tabs y cierre
  $$('.creator-tab').forEach((tab) => {
    tab.addEventListener('click', () => setCreatorTab(tab.id));
  });
  $('#btn-creator-close').addEventListener('click', attemptCloseCreator);
  $('#btn-creator-done').addEventListener('click', attemptCloseCreator);
  $('#btn-creator-discard').addEventListener('click', () => {
    state.composeDirty = false;
    $('#creator-dialog').close();
  });

  // Marcar cambios en formulario compositor
  $('#compose-form').addEventListener('input', () => {
    state.composeDirty = true;
  });

  // Sugerir ritual acorde a categoria
  $('#c-type').addEventListener('change', (e) => {
    const map = {
      carta: 'envelope',
      poema: 'verses',
      retrato: 'darkroom',
      historia: 'dream',
      audio: 'waveform'
    };
    $('#c-ritual').value = map[e.target.value] || 'dream';
  });

  // Subir fotos (optimizar y cifrar en memoria/IndexedDB)
  $('#c-images').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      try {
        const optimized = await compressImageFile(file);
        const encryptedBytes = await encryptMediaBinary(optimized.buffer, state.payload.masterMediaKey);
        const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const repoPath = `media/${id}.bin`;
        await savePendingMediaBlob(repoPath, encryptedBytes);
        const previewUrl = URL.createObjectURL(new Blob([optimized.buffer], { type: optimized.mime }));
        state.composeImages.push({
          id,
          srcType: 'encrypted',
          path: repoPath,
          mime: optimized.mime,
          caption: '',
          previewUrl
        });
        state.composeDirty = true;
      } catch {
        showToast(`No se pudo procesar la foto ${file.name}.`);
      }
    }
    e.target.value = '';
    renderComposeImagesPreview();
  });

  // Subir audio
  $('#c-audio-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const encryptedBytes = await encryptMediaBinary(buffer, state.payload.masterMediaKey);
      const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const repoPath = `media/${id}.bin`;
      await savePendingMediaBlob(repoPath, encryptedBytes);
      const previewUrl = URL.createObjectURL(new Blob([buffer], { type: file.type || 'audio/mpeg' }));
      state.composeAudio = {
        id,
        srcType: 'encrypted',
        path: repoPath,
        mime: file.type || 'audio/mpeg',
        durationSec: 0,
        title: $('#c-audio-title').value.trim() || file.name.replace(/\.[^.]+$/, ''),
        previewUrl
      };
      if (!$('#c-audio-title').value.trim()) {
        $('#c-audio-title').value = state.composeAudio.title;
      }
      state.composeDirty = true;
      renderComposeAudioPreview();
    } catch {
      showToast('No se pudo cifrar el archivo de audio.');
    }
  });

  // Grabadora de voz en vivo
  $('#btn-rec-toggle').addEventListener('click', async () => {
    const label = $('#btn-rec-label');
    const timerEl = $('#rec-timer');
    if (!state.isRecording) {
      try {
        await state.voiceRecorder.start();
        state.isRecording = true;
        state.recSeconds = 0;
        label.textContent = 'Detener grabacion';
        timerEl.textContent = '0:00';
        state.recTimerId = window.setInterval(() => {
          state.recSeconds += 1;
          timerEl.textContent = formatDuration(state.recSeconds);
        }, 1000);
      } catch (err) {
        showToast(err.message || 'No se pudo acceder al microfono.');
      }
    } else {
      clearInterval(state.recTimerId);
      state.isRecording = false;
      label.textContent = 'Grabar nota de voz';
      timerEl.textContent = '';
      try {
        const result = await state.voiceRecorder.stop();
        const encryptedBytes = await encryptMediaBinary(result.buffer, state.payload.masterMediaKey);
        const id = `aud-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const repoPath = `media/${id}.bin`;
        await savePendingMediaBlob(repoPath, encryptedBytes);
        const previewUrl = URL.createObjectURL(result.blob);
        state.composeAudio = {
          id,
          srcType: 'encrypted',
          path: repoPath,
          mime: result.mime,
          durationSec: result.durationSec,
          title: $('#c-audio-title').value.trim() || 'Nota de voz',
          previewUrl
        };
        state.composeDirty = true;
        renderComposeAudioPreview();
        showToast('Nota de voz grabada y cifrada.');
      } catch {
        showToast('Error al finalizar la grabacion.');
      }
    }
  });

  $('#btn-audio-clear').addEventListener('click', () => {
    state.composeAudio = null;
    $('#c-audio-file').value = '';
    state.composeDirty = true;
    renderComposeAudioPreview();
  });

  $('#btn-compose-reset').addEventListener('click', () => resetComposeForm());

  const buildDraftEntryFromForm = () => {
    const existingId = $('#c-id').value.trim();
    const existing = state.payload.entries.find((e) => e.id === existingId);
    return {
      id: existingId || `esp-${Date.now().toString(36)}`,
      code: existing?.code || nextSpecimenCode(),
      type: $('#c-type').value,
      title: $('#c-title').value.trim() || 'Recuerdo sin titulo',
      date: $('#c-date').value || new Date().toISOString().slice(0, 10),
      place: $('#c-place').value.trim(),
      teaser: $('#c-teaser').value.trim() || 'Toca para abrir este recuerdo guardado para ti.',
      body: $('#c-body').value.trim(),
      ritual: $('#c-ritual').value,
      atmosphere: $('#c-atmosphere').value,
      featured: $('#c-featured').checked,
      images: state.composeImages.map(({ previewUrl, ...rest }) => rest),
      audio: state.composeAudio
        ? (() => {
            const { previewUrl, ...rest } = state.composeAudio;
            return { ...rest, title: $('#c-audio-title').value.trim() || rest.title || 'Nota de voz' };
          })()
        : null
    };
  };

  $('#btn-compose-preview').addEventListener('click', () => {
    const draft = buildDraftEntryFromForm();
    openRitualDialog(draft, true);
  });

  $('#compose-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!$('#c-title').value.trim()) {
      showToast('Escribe un titulo para guardar la pieza.');
      $('#c-title').focus();
      return;
    }

    const entry = buildDraftEntryFromForm();
    const idx = state.payload.entries.findIndex((item) => item.id === entry.id);
    if (idx >= 0) {
      state.payload.entries[idx] = entry;
    } else {
      state.payload.entries.unshift(entry);
    }

    await persistVaultLocally();
    state.composeDirty = false;
    resetComposeForm();
    renderManageTab();
    renderFilterStrip();
    renderSpecimenGrid();
    $('#tally-num').textContent = String(state.payload.entries.length);
    showToast('Pieza guardada y cifrada. Ve a Nube (GitHub) para publicarla.');
  });

  // Ajustes generales y cambio de llave
  $('#s-ambient-file').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const buffer = await file.arrayBuffer();
      const encryptedBytes = await encryptMediaBinary(buffer, state.payload.masterMediaKey);
      const id = `ambient-${Date.now()}`;
      const repoPath = `media/${id}.bin`;
      await savePendingMediaBlob(repoPath, encryptedBytes);
      state.payload.settings.ambientMode = 'custom';
      state.payload.settings.ambientMedia = {
        id,
        srcType: 'encrypted',
        path: repoPath,
        mime: file.type || 'audio/mpeg'
      };
      $('#s-ambient-status').textContent = `Pista lista para guardar: ${file.name}`;
    } catch {
      showToast('No se pudo cifrar la pista ambiental.');
    }
  });

  $('#btn-ambient-reset').addEventListener('click', () => {
    state.payload.settings.ambientMode = 'generative';
    state.payload.settings.ambientMedia = null;
    $('#s-ambient-status').textContent = 'Vuelto a paisaje nocturno generativo. Guarda los ajustes.';
  });

  $('#settings-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const s = state.payload.settings;
    s.herName = $('#s-her-name').value.trim();
    s.hisSignature = $('#s-signature').value.trim();
    s.heroHeadline = $('#s-headline').value.trim() || s.heroHeadline;
    s.heroSubtext = $('#s-subtext').value.trim();
    s.relationshipStart = $('#s-start-date').value || s.relationshipStart;
    s.chronometerNote = $('#s-chrono-note').value.trim();
    state.envelope.hint = $('#s-gate-hint').value.trim() || state.envelope.hint;

    const newPass = $('#s-new-pass').value.trim();
    await persistVaultLocally(newPass || null);
    await applySettingsToUi();
    $('#s-new-pass').value = '';
    showToast(
      newPass
        ? 'Ajustes y nueva llave secreta re-cifrados. Publica en Nube para aplicarlos en GitHub.'
        : 'Ajustes guardados localmente. Publica en Nube para sincronizar.'
    );
  });

  // Nube GitHub
  const readGhForm = () => {
    const cfg = {
      owner: $('#gh-owner').value.trim() || 'MaximilianoAntonio',
      repo: $('#gh-repo').value.trim() || 'nosotros',
      branch: $('#gh-branch').value.trim() || 'main',
      token: $('#gh-token').value.trim()
    };
    saveGitHubConfig(cfg);
    return cfg;
  };

  $('#btn-gh-test').addEventListener('click', async () => {
    const cfg = readGhForm();
    const prog = $('#gh-progress');
    prog.textContent = 'Verificando conexion con GitHub...';
    try {
      const info = await verifyConnection(cfg);
      prog.textContent = info.canPush
        ? `Conectado con ${info.fullName} (permiso de escritura activo).`
        : `Conectado con ${info.fullName}, pero el token no tiene permiso Contents: Write.`;
    } catch (err) {
      prog.textContent = err.message;
    }
  });

  $('#btn-gh-publish').addEventListener('click', async () => {
    const cfg = readGhForm();
    const prog = $('#gh-progress');
    const btn = $('#btn-gh-publish');
    btn.disabled = true;
    try {
      const pendingMedia = await getAllPendingMedia();
      await publishVaultToGitHub(cfg, state.envelope, pendingMedia, (msg) => {
        prog.textContent = msg;
      });
      await clearLocalDraftState();
      state.isDirty = false;
      updateDirtyIndicator();
      showToast('Cambios publicados en la nube de GitHub.');
    } catch (err) {
      prog.textContent = err.message;
      showToast(err.message);
    } finally {
      btn.disabled = false;
    }
  });

  $('#btn-export-backup').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state.envelope, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nosotros-vault-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });
}

/* ==================== ARRANQUE ==================== */

async function bootstrap() {
  loadFavorites();
  initAmbientSpores();
  wireDialogFallbacks();
  wireEvents();

  if (!window.crypto || !window.crypto.subtle) {
    $('#threshold-hint').textContent = 'Abre esta pagina mediante HTTPS o servidor local (localhost) para activar el cifrado Web Crypto.';
    $('#gate-submit').disabled = true;
    return;
  }

  try {
    state.envelope = await loadInitialEnvelope();
    $('#threshold-title').textContent = state.envelope.publicTitle || 'Nosotros';
    $('#threshold-hint').textContent = state.envelope.hint || 'Ingresa nuestra llave secreta para abrir el herbario.';

    const savedPass = sessionStorage.getItem(SESSION_KEY);
    if (savedPass) {
      try {
        await unlockWithPassphrase(savedPass, true);
      } catch {
        sessionStorage.removeItem(SESSION_KEY);
      }
    }
  } catch (err) {
    $('#threshold-hint').textContent = err.message || 'No se pudo inicializar el herbario.';
  }
}

bootstrap();
