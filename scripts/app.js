/**
 * app.js
 * Baul minimalista de cartas y recuerdos sobre fondo negro con figuras ASCII flotantes,
 * "Alas" como primera entrada y compositor directo a GitHub.
 */

import { initAsciiWorld, renderImageToAsciiCanvas } from './ascii-world.js';
import { renderEnvelopeNature } from './nature-frame.js';
import {
  compressImageFile,
  isAuthorConnected,
  loadAuthorConfig,
  loadLocalBackup,
  publishEntriesToGitHub,
  saveAuthorConfig,
  saveLocalBackup,
  SimpleVoiceRecorder
} from './publish.js';

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

const SEAL_GLYPHS = ['✦', '❖', '✽', '✶'];

const state = {
  data: null,
  currentId: null,
  asciiWorld: null,
  floatPaused: false,
  isOpening: false,
  activeAudio: null,
  draftImages: [],
  draftAudio: null,
  draftPdf: null,
  pendingFiles: [],
  recorder: new SimpleVoiceRecorder(),
  recording: false
};

function escapeHtml(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatDateEs(iso) {
  if (!iso) return '';
  const parts = iso.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return new Intl.DateTimeFormat('es-CL', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  }).format(d);
}

function formatTime(sec) {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

let toastTimer = null;
function showToast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    el.hidden = true;
  }, 3200);
}

/* ==================== CARGA Y ORDEN DE DATOS ==================== */

function sortEntriesNewestFirst(entries) {
  return [...(entries || [])].sort((a, b) => {
    const da = a.date || '';
    const db = b.date || '';
    return db.localeCompare(da);
  });
}

async function loadData() {
  let remote = null;
  try {
    const res = await fetch(`./data/entries.json?v=${Date.now()}`, { cache: 'no-cache' });
    if (res.ok) remote = await res.json();
  } catch {
    // fallback inline
  }

  if (!remote) {
    const boot = $('#entries-bootstrap');
    if (boot && boot.textContent.trim()) {
      remote = JSON.parse(boot.textContent);
    }
  }

  const local = loadLocalBackup();
  if (local && Array.isArray(local.entries)) {
    const remoteList = remote && Array.isArray(remote.entries) ? remote.entries : [];
    const remoteById = new Map(remoteList.map((e) => [e.id, e]));
    // Conservar solo borradores nuevos creados localmente que no existan en remoto
    const extraLocal = local.entries.filter((e) => e.id !== 'primera-carta' && !remoteById.has(e.id));
    if (extraLocal.length > 0 && remoteList.length > 0) {
      return {
        ...remote,
        entries: sortEntriesNewestFirst([...extraLocal, ...remoteList])
      };
    }
    if (remoteList.length > 0) {
      return { ...remote, entries: sortEntriesNewestFirst(remoteList) };
    }
    return { ...local, entries: sortEntriesNewestFirst(local.entries) };
  }

  const fallback = remote || {
    message: 'Para que lo nuestro perdure, siempre va a estar en la nube',
    entries: []
  };
  return { ...fallback, entries: sortEntriesNewestFirst(fallback.entries) };
}

/* ==================== RENDER DE LISTA DE CARTAS ==================== */

function renderLetters() {
  const list = $('#letters-list');
  state.data.entries = sortEntriesNewestFirst(state.data.entries || []);
  const entries = state.data.entries;
  $('#main-message').textContent =
    state.data.message || 'Para que lo nuestro perdure, siempre va a estar en la nube';

  if (entries.length === 0) {
    list.innerHTML = '<div class="empty-note">Todavia no hay cartas guardadas aqui.</div>';
    return;
  }

  list.innerHTML = entries
    .map((entry, idx) => {
      const tags = [];
      if (entry.embedUrl) tags.push('ascii');
      if (entry.images && entry.images.length > 0) {
        tags.push(entry.images.length === 1 ? 'foto' : `${entry.images.length} fotos`);
      }
      if (entry.pdf) tags.push('pdf');
      if (entry.audio) tags.push('audio');
      const excerpt = entry.excerpt || (entry.body || '').split('\n')[0] || '';
      const sealGlyph = SEAL_GLYPHS[idx % SEAL_GLYPHS.length];

      return `
        <button type="button" class="envelope-card" data-id="${escapeHtml(entry.id)}" data-idx="${idx}">
          <canvas class="envelope-nature-back" aria-hidden="true"></canvas>
          <span class="envelope-shell">
            <span class="envelope-paper" aria-hidden="true">
              <span class="envelope-paper-line"></span>
              <span class="envelope-paper-line short"></span>
            </span>

            <span class="envelope-front">
              <svg class="envelope-fold-svg" viewBox="0 0 460 260" preserveAspectRatio="none" aria-hidden="true">
                <polygon points="0,0 212,134 0,260" fill="#e7dcc6"/>
                <polygon points="460,0 248,134 460,260" fill="#e4d8c0"/>
                <polygon points="0,260 202,126 258,126 460,260" fill="#ece2ce"/>
                <polyline points="0,0 212,134 0,260" fill="none" stroke="rgba(164,145,118,0.48)" stroke-width="1"/>
                <polyline points="460,0 248,134 460,260" fill="none" stroke="rgba(164,145,118,0.48)" stroke-width="1"/>
                <polyline points="0,260 202,126 258,126 460,260" fill="none" stroke="rgba(154,134,106,0.58)" stroke-width="1.1"/>
              </svg>
              <span class="envelope-content">
                <span class="envelope-meta">
                  <span>${escapeHtml(formatDateEs(entry.date))}</span>
                  ${tags.length ? `<span>· ${escapeHtml(tags.join(' · '))}</span>` : ''}
                </span>
                <span class="envelope-title">${escapeHtml(entry.title)}</span>
                ${excerpt ? `<span class="envelope-excerpt">${escapeHtml(excerpt)}</span>` : ''}
              </span>
            </span>

            <span class="envelope-flap" aria-hidden="true">
              <svg viewBox="0 0 460 124" preserveAspectRatio="none">
                <polygon points="0,2 460,2 230,122" fill="rgba(72,54,36,0.16)"/>
                <polygon points="0,0 460,0 230,116" fill="#f4ecdd"/>
                <polyline points="0,0 230,116 460,0" fill="none" stroke="rgba(168,148,120,0.65)" stroke-width="1.2"/>
              </svg>
            </span>

            <span class="envelope-seal" aria-hidden="true">${sealGlyph}</span>
          </span>
          <canvas class="envelope-nature-front" aria-hidden="true"></canvas>
        </button>
      `;
    })
    .join('');

  const cards = $$('.envelope-card', list);
  cards.forEach((btn, idx) => {
    renderEnvelopeNature(btn, idx);
    btn.addEventListener('click', () => {
      if (state.isOpening) return;
      const entry = entries.find((e) => e.id === btn.dataset.id);
      if (!entry) return;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        openLetter(entry);
        return;
      }

      state.isOpening = true;
      btn.classList.add('is-opening');
      window.setTimeout(() => {
        openLetter(entry);
        window.setTimeout(() => {
          btn.classList.remove('is-opening');
          state.isOpening = false;
        }, 160);
      }, 340);
    });
  });
}

/* ==================== ABRIR CARTA O ALAS ==================== */

function stopReaderAudio() {
  if (state.activeAudio) {
    state.activeAudio.pause();
    state.activeAudio = null;
  }
}

let pdfjsPromise = null;
async function loadPdfJs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.min.mjs')
      .then((mod) => {
        mod.GlobalWorkerOptions.workerSrc =
          'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.8.69/build/pdf.worker.min.mjs';
        return mod;
      });
  }
  return pdfjsPromise;
}

function mountPdfDeck(container, pdfObj) {
  const src = pdfObj.previewUrl || pdfObj.path;
  const deck = document.createElement('div');
  deck.className = 'pdf-deck';
  deck.innerHTML = `
    <div class="pdf-stage" id="pdf-stage">
      <canvas id="pdf-canvas" aria-label="${escapeHtml(pdfObj.title || 'Presentacion')}"></canvas>
    </div>
    <div class="pdf-bar">
      <div class="pdf-nav">
        <button type="button" class="btn btn-secondary" id="pdf-prev" disabled>Anterior</button>
        <span class="pdf-counter" id="pdf-counter">Cargando...</span>
        <button type="button" class="btn btn-secondary" id="pdf-next" disabled>Siguiente</button>
      </div>
      <a class="btn btn-ghost" href="${escapeHtml(src)}" target="_blank" rel="noopener noreferrer">Abrir PDF</a>
    </div>
  `;
  container.appendChild(deck);

  const stage = $('#pdf-stage', deck);
  const canvas = $('#pdf-canvas', deck);
  const prevBtn = $('#pdf-prev', deck);
  const nextBtn = $('#pdf-next', deck);
  const counter = $('#pdf-counter', deck);

  (async () => {
    try {
      const pdfjs = await loadPdfJs();
      const doc = await pdfjs.getDocument(src).promise;
      let pageNum = 1;
      const total = doc.numPages;

      const renderPage = async (num) => {
        const page = await doc.getPage(num);
        const baseViewport = page.getViewport({ scale: 1 });
        const measured = stage.clientWidth || Math.min(window.innerWidth - 48, 540);
        const targetWidth = Math.max(260, Math.min(760, measured));
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (targetWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport }).promise;

        counter.textContent = `${num} / ${total}`;
        prevBtn.disabled = num <= 1;
        nextBtn.disabled = num >= total;
      };

      const goDelta = (delta) => {
        const next = pageNum + delta;
        if (next >= 1 && next <= total) {
          pageNum = next;
          renderPage(pageNum);
        }
      };

      prevBtn.addEventListener('click', () => goDelta(-1));
      nextBtn.addEventListener('click', () => goDelta(1));

      // Gesto swipe tactil en telefono para cambiar laminas
      let touchStartX = 0;
      stage.addEventListener('touchstart', (e) => {
        touchStartX = e.touches[0]?.clientX || 0;
      }, { passive: true });
      stage.addEventListener('touchend', (e) => {
        const endX = e.changedTouches[0]?.clientX || 0;
        const diff = endX - touchStartX;
        if (Math.abs(diff) > 42) goDelta(diff < 0 ? 1 : -1);
      }, { passive: true });

      await new Promise((r) => requestAnimationFrame(r));
      await renderPage(1);
    } catch {
      stage.innerHTML = `<iframe class="pdf-fallback-frame" src="${escapeHtml(src)}" title="${escapeHtml(pdfObj.title || 'Documento PDF')}"></iframe>`;
      counter.textContent = pdfObj.title || 'Documento PDF';
      prevBtn.hidden = true;
      nextBtn.hidden = true;
    }
  })();
}

function openLetter(entry) {
  stopReaderAudio();
  state.currentId = entry.id;

  const dialog = $('#letter-dialog');
  const isAlas = Boolean(entry.embedUrl);
  dialog.classList.toggle('is-alas', isAlas);

  $('#sheet-date').textContent = formatDateEs(entry.date);
  $('#sheet-title').textContent = entry.title;

  const canEdit = isAuthorConnected() || Boolean(loadLocalBackup());
  $('#btn-edit-entry').hidden = !canEdit || entry.id === 'alas';
  const delBtn = $('#btn-delete-entry');
  delBtn.hidden = !canEdit || entry.id === 'alas';
  delBtn.dataset.armed = '';
  delBtn.textContent = 'Borrar';

  const content = $('#sheet-content');
  content.innerHTML = '';

  // 1. Si es Alas (embed interactivo ASCII)
  if (isAlas) {
    const wrap = document.createElement('div');
    wrap.className = 'alas-stage-wrap';
    wrap.innerHTML = `
      <iframe class="alas-frame" src="${escapeHtml(entry.embedUrl)}" title="${escapeHtml(entry.title)}" allow="autoplay"></iframe>
      <div class="alas-bar">
        <a href="${escapeHtml(entry.embedUrl)}" target="_blank" rel="noopener noreferrer">Abrir en pantalla completa</a>
      </div>
    `;
    content.appendChild(wrap);
  }

  // 2. Fotos (con toggle opcional "ver en ascii")
  if (entry.images && entry.images.length > 0) {
    const stack = document.createElement('div');
    stack.className = 'photo-stack';

    entry.images.forEach((imgObj, idx) => {
      const item = document.createElement('figure');
      item.className = 'photo-item';
      const src = imgObj.previewUrl || imgObj.path;

      item.innerHTML = `
        <img src="${escapeHtml(src)}" alt="${escapeHtml(imgObj.caption || entry.title)}" loading="lazy" crossorigin="anonymous">
        <canvas hidden aria-label="Version ASCII de la foto"></canvas>
        <figcaption class="photo-bar">
          <span class="photo-caption">${escapeHtml(imgObj.caption || '')}</span>
          <button type="button" class="btn btn-ghost" data-ascii-toggle="${idx}">Ver en ascii</button>
        </figcaption>
      `;

      const imgEl = $('img', item);
      const canvasEl = $('canvas', item);
      const toggleBtn = $('[data-ascii-toggle]', item);

      let asciiRendered = false;
      toggleBtn.addEventListener('click', async () => {
        const showAscii = canvasEl.hidden;
        if (showAscii) {
          if (!asciiRendered) {
            if (imgObj.asciiPath) {
              toggleBtn.textContent = 'Cargando...';
              const maskImg = new Image();
              maskImg.crossOrigin = 'anonymous';
              await new Promise((resolve) => {
                maskImg.onload = resolve;
                maskImg.onerror = resolve;
                maskImg.src = imgObj.asciiPath;
              });
              renderImageToAsciiCanvas(maskImg.naturalWidth ? maskImg : imgEl, canvasEl);
            } else {
              renderImageToAsciiCanvas(imgEl, canvasEl);
            }
            asciiRendered = true;
          }
          imgEl.hidden = true;
          canvasEl.hidden = false;
          toggleBtn.textContent = 'Ver foto';
        } else {
          canvasEl.hidden = true;
          imgEl.hidden = false;
          toggleBtn.textContent = 'Ver en ascii';
        }
      });

      stack.appendChild(item);
    });
    content.appendChild(stack);
  }

  // 2.5 Presentacion o documento PDF (visor de laminas en canvas con fallback)
  if (entry.pdf && (entry.pdf.previewUrl || entry.pdf.path)) {
    mountPdfDeck(content, entry.pdf);
  }

  // 3. Audio minimalista
  if (entry.audio && (entry.audio.previewUrl || entry.audio.path)) {
    const audioSrc = entry.audio.previewUrl || entry.audio.path;
    const strip = document.createElement('div');
    strip.className = 'audio-strip';
    strip.innerHTML = `
      <button type="button" class="btn btn-secondary" id="reader-audio-btn">Escuchar</button>
      <input type="range" class="audio-range" id="reader-audio-range" min="0" max="100" value="0" aria-label="Progreso del audio">
      <span class="audio-time" id="reader-audio-time">0:00</span>
    `;
    content.appendChild(strip);

    const audio = new Audio(audioSrc);
    state.activeAudio = audio;
    const playBtn = $('#reader-audio-btn', strip);
    const range = $('#reader-audio-range', strip);
    const timeEl = $('#reader-audio-time', strip);

    const sync = () => {
      const dur = Number.isFinite(audio.duration) ? audio.duration : (entry.audio.durationSec || 0);
      timeEl.textContent = `${formatTime(audio.currentTime)} / ${formatTime(dur)}`;
      if (dur > 0) range.value = String(Math.round((audio.currentTime / dur) * 100));
    };

    audio.addEventListener('timeupdate', sync);
    audio.addEventListener('loadedmetadata', sync);
    audio.addEventListener('ended', () => {
      playBtn.textContent = 'Escuchar';
    });

    range.addEventListener('input', () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        audio.currentTime = (Number(range.value) / 100) * audio.duration;
      }
    });

    playBtn.addEventListener('click', async () => {
      if (audio.paused) {
        try {
          await audio.play();
          playBtn.textContent = 'Pausar';
        } catch {
          showToast('No se pudo reproducir el audio');
        }
      } else {
        audio.pause();
        playBtn.textContent = 'Escuchar';
      }
    });
  }

  // 4. Texto de la carta
  if (entry.body && entry.body.trim()) {
    const prose = document.createElement('div');
    prose.className = 'sheet-prose';
    const paragraphs = entry.body.split(/\n{2,}/).filter((p) => p.trim());
    prose.innerHTML = paragraphs
      .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
      .join('');
    content.appendChild(prose);
  }

  // Navegacion anterior / siguiente
  const entries = state.data.entries;
  const idx = entries.findIndex((e) => e.id === entry.id);
  $('#btn-prev-letter').disabled = idx <= 0;
  $('#btn-next-letter').disabled = idx < 0 || idx >= entries.length - 1;

  if (state.asciiWorld) state.asciiWorld.setPaused(true);
  if (!dialog.open) dialog.showModal();
  $('#sheet-body').scrollTop = 0;
}

/* ==================== COMPOSITOR DE CARTAS ==================== */

function renderAttachments() {
  const wrap = $('#w-attachments');
  const chips = [];

  state.draftImages.forEach((img, idx) => {
    chips.push(`
      <span class="attach-chip">
        <span>foto ${idx + 1}</span>
        <button type="button" data-rm-img="${idx}" aria-label="Quitar foto">x</button>
      </span>
    `);
  });

  if (state.draftPdf) {
    chips.push(`
      <span class="attach-chip">
        <span>pdf</span>
        <button type="button" id="btn-rm-pdf" aria-label="Quitar PDF">x</button>
      </span>
    `);
  }

  if (state.draftAudio) {
    chips.push(`
      <span class="attach-chip">
        <span>audio (${formatTime(state.draftAudio.durationSec || 0)})</span>
        <button type="button" id="btn-rm-audio" aria-label="Quitar audio">x</button>
      </span>
    `);
  }

  wrap.innerHTML = chips.join('');
  $$('[data-rm-img]', wrap).forEach((btn) => {
    btn.addEventListener('click', () => {
      state.draftImages.splice(Number(btn.dataset.rmImg), 1);
      renderAttachments();
    });
  });
  $('#btn-rm-pdf', wrap)?.addEventListener('click', () => {
    state.draftPdf = null;
    renderAttachments();
  });
  $('#btn-rm-audio', wrap)?.addEventListener('click', () => {
    state.draftAudio = null;
    renderAttachments();
  });
}

function openWriteDialog(entryToEdit = null) {
  const cfg = loadAuthorConfig();
  $('#gh-token').value = cfg.token || '';
  $('#connect-details').open = !cfg.token;
  $('#connect-summary').textContent = cfg.token
    ? 'Conectado con GitHub (cambiar llave)'
    : 'Conectar con GitHub para publicar en la nube';

  state.draftImages = [];
  state.draftAudio = null;
  state.draftPdf = null;
  state.pendingFiles = [];
  $('#write-status').textContent = '';

  if (entryToEdit) {
    $('#write-title').textContent = 'Editar carta';
    $('#w-id').value = entryToEdit.id;
    $('#w-title').value = entryToEdit.title || '';
    $('#w-date').value = entryToEdit.date || new Date().toISOString().slice(0, 10);
    $('#w-body').value = entryToEdit.body || '';
    state.draftImages = (entryToEdit.images || []).map((i) => ({ ...i }));
    state.draftAudio = entryToEdit.audio ? { ...entryToEdit.audio } : null;
    state.draftPdf = entryToEdit.pdf ? { ...entryToEdit.pdf } : null;
  } else {
    $('#write-title').textContent = 'Nueva carta';
    $('#w-id').value = '';
    $('#w-title').value = '';
    $('#w-date').value = new Date().toISOString().slice(0, 10);
    $('#w-body').value = '';
  }

  renderAttachments();
  if (state.asciiWorld) state.asciiWorld.setPaused(true);
  $('#write-dialog').showModal();
}

/* ==================== FALLBACK DE DIALOGOS Y EVENTOS ==================== */

function setupDialogFallbacks() {
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e, dialog) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    for (const dialog of $$('dialog[closedby="any"]')) {
      let pressed = false;
      dialog.addEventListener('pointerdown', (e) => {
        pressed = outside(e, dialog);
      });
      dialog.addEventListener('pointerup', (e) => {
        if (pressed && outside(e, dialog)) dialog.close();
      });
    }
  }

  $('#letter-dialog').addEventListener('close', () => {
    stopReaderAudio();
    $('#sheet-content').innerHTML = '';
    $('#letter-dialog').returnValue = '';
    if (state.asciiWorld && !state.floatPaused) state.asciiWorld.setPaused(false);
  });

  $('#write-dialog').addEventListener('close', () => {
    $('#write-dialog').returnValue = '';
    if (state.asciiWorld && !state.floatPaused) state.asciiWorld.setPaused(false);
  });

  $('#explicacion-dialog').addEventListener('close', () => {
    $('#explicacion-dialog').returnValue = '';
    if (state.asciiWorld && !state.floatPaused) state.asciiWorld.setPaused(false);
  });
}

function wireEvents() {
  $('#btn-explicacion').addEventListener('click', () => {
    if (state.asciiWorld) state.asciiWorld.setPaused(true);
    $('#explicacion-dialog').showModal();
  });

  $('#btn-toggle-float').addEventListener('click', (e) => {
    state.floatPaused = !state.floatPaused;
    if (state.asciiWorld) state.asciiWorld.setPaused(state.floatPaused);
    e.currentTarget.textContent = state.floatPaused ? 'activar fondo' : 'pausar fondo';
  });

  $('#btn-open-write').addEventListener('click', () => openWriteDialog(null));
  $('#btn-write-cancel').addEventListener('click', () => $('#write-dialog').close());

  $('#btn-prev-letter').addEventListener('click', () => {
    const idx = state.data.entries.findIndex((e) => e.id === state.currentId);
    if (idx > 0) openLetter(state.data.entries[idx - 1]);
  });

  $('#btn-next-letter').addEventListener('click', () => {
    const idx = state.data.entries.findIndex((e) => e.id === state.currentId);
    if (idx >= 0 && idx < state.data.entries.length - 1) openLetter(state.data.entries[idx + 1]);
  });

  $('#btn-edit-entry').addEventListener('click', () => {
    const entry = state.data.entries.find((e) => e.id === state.currentId);
    $('#letter-dialog').close();
    if (entry) openWriteDialog(entry);
  });

  $('#btn-delete-entry').addEventListener('click', async (e) => {
    const btn = e.currentTarget;
    if (btn.dataset.armed !== 'true') {
      btn.dataset.armed = 'true';
      btn.textContent = 'Confirmar';
      return;
    }
    state.data.entries = state.data.entries.filter((item) => item.id !== state.currentId);
    $('#letter-dialog').close();
    renderLetters();
    const cfg = loadAuthorConfig();
    if (cfg.token) {
      try {
        await publishEntriesToGitHub(cfg, state.data, [], null);
        showToast('Carta borrada de la nube');
      } catch (err) {
        saveLocalBackup(state.data);
        showToast(err.message);
      }
    } else {
      saveLocalBackup(state.data);
      showToast('Carta borrada localmente');
    }
  });

  // Fotos en compositor
  $('#w-photos').addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []);
    for (const file of files) {
      const opt = await compressImageFile(file);
      const repoPath = `media/img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${opt.ext}`;
      const previewUrl = URL.createObjectURL(new Blob([opt.bytes], { type: opt.mime }));
      state.pendingFiles.push({ repoPath, bytes: opt.bytes });
      state.draftImages.push({ path: `./${repoPath}`, caption: '', previewUrl });
    }
    e.target.value = '';
    renderAttachments();
  });

  // PDF archivo
  $('#w-pdf').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const repoPath = `media/doc-${Date.now()}.pdf`;
    const previewUrl = URL.createObjectURL(file);
    state.pendingFiles.push({ repoPath, bytes });
    state.draftPdf = {
      path: `./${repoPath}`,
      title: file.name.replace(/\.pdf$/i, ''),
      previewUrl
    };
    e.target.value = '';
    renderAttachments();
  });

  // Audio archivo
  $('#w-audio').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    const ext = (file.name.split('.').pop() || 'mp3').toLowerCase();
    const repoPath = `media/aud-${Date.now()}.${ext}`;
    const previewUrl = URL.createObjectURL(file);
    state.pendingFiles.push({ repoPath, bytes });
    state.draftAudio = { path: `./${repoPath}`, durationSec: 0, previewUrl };
    e.target.value = '';
    renderAttachments();
  });

  // Grabar voz
  $('#btn-record').addEventListener('click', async () => {
    const label = $('#btn-record-label');
    if (!state.recording) {
      try {
        await state.recorder.start();
        state.recording = true;
        label.textContent = 'Detener';
      } catch (err) {
        showToast(err.message || 'No se pudo usar el microfono');
      }
    } else {
      state.recording = false;
      label.textContent = 'Grabar voz';
      try {
        const res = await state.recorder.stop();
        const repoPath = `media/aud-${Date.now()}.${res.ext}`;
        const previewUrl = URL.createObjectURL(res.blob);
        state.pendingFiles.push({ repoPath, bytes: res.bytes });
        state.draftAudio = { path: `./${repoPath}`, durationSec: res.durationSec, previewUrl };
        renderAttachments();
      } catch {
        showToast('Error al guardar la grabacion');
      }
    }
  });

  // Publicar carta
  $('#write-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = $('#w-title').value.trim();
    const date = $('#w-date').value || new Date().toISOString().slice(0, 10);
    const body = $('#w-body').value.trim();
    const statusEl = $('#write-status');

    if (!title) {
      statusEl.textContent = 'Escribe un titulo para la carta';
      $('#w-title').focus();
      return;
    }

    const tokenInput = $('#gh-token').value.trim();
    const cfg = loadAuthorConfig();
    if (tokenInput !== cfg.token) {
      cfg.token = tokenInput;
      saveAuthorConfig(cfg);
    }

    const existingId = $('#w-id').value.trim();
    const firstLine = body.split('\n').find((l) => l.trim()) || '';
    const cleanImages = state.draftImages.map(({ previewUrl, ...rest }) => rest);
    const cleanAudio = state.draftAudio
      ? (() => {
          const { previewUrl, ...rest } = state.draftAudio;
          return rest;
        })()
      : null;
    const cleanPdf = state.draftPdf
      ? (() => {
          const { previewUrl, ...rest } = state.draftPdf;
          return rest;
        })()
      : null;

    const entryForJson = {
      id: existingId || `carta-${Date.now().toString(36)}`,
      title,
      date,
      kind: 'carta',
      excerpt: firstLine.slice(0, 90),
      body,
      images: cleanImages,
      pdf: cleanPdf,
      audio: cleanAudio
    };

    const entryForLocalView = {
      ...entryForJson,
      images: state.draftImages.map((i) => ({ ...i })),
      pdf: state.draftPdf ? { ...state.draftPdf } : null,
      audio: state.draftAudio ? { ...state.draftAudio } : null
    };

    const existingIdx = state.data.entries.findIndex((item) => item.id === entryForJson.id);
    if (existingIdx >= 0) {
      state.data.entries[existingIdx] = entryForLocalView;
    } else {
      state.data.entries.unshift(entryForLocalView);
    }
    state.data.entries = sortEntriesNewestFirst(state.data.entries);

    const cleanDataForCloud = {
      ...state.data,
      entries: state.data.entries.map((item) => ({
        ...item,
        images: (item.images || []).map(({ previewUrl, ...rest }) => rest),
        pdf: item.pdf
          ? (() => {
              const { previewUrl, ...rest } = item.pdf;
              return rest;
            })()
          : null,
        audio: item.audio
          ? (() => {
              const { previewUrl, ...rest } = item.audio;
              return rest;
            })()
          : null
      }))
    };

    const submitBtn = $('#btn-write-submit');
    submitBtn.disabled = true;

    try {
      if (cfg.token) {
        await publishEntriesToGitHub(cfg, cleanDataForCloud, state.pendingFiles, (msg) => {
          statusEl.textContent = msg;
        });
        renderLetters();
        $('#write-dialog').close();
        showToast('Carta publicada en la nube');
      } else {
        saveLocalBackup(cleanDataForCloud);
        renderLetters();
        $('#write-dialog').close();
        showToast('Guardada en este navegador. Conecta GitHub en + escribir para subirla a la nube');
      }
    } catch (err) {
      statusEl.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
    }
  });
}

async function init() {
  setupDialogFallbacks();
  wireEvents();
  state.data = await loadData();
  renderLetters();
  state.asciiWorld = initAsciiWorld($('#ascii-bg'));
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      $$('.envelope-card').forEach((card, idx) => renderEnvelopeNature(card, idx));
    }, 150);
  });
}

init();
