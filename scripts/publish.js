/**
 * publish.js
 * Publicacion directa de cartas, fotos y notas de voz en GitHub (MaximilianoAntonio/nosotros),
 * optimizador de fotos en navegador y grabadora de voz.
 */

const CONFIG_KEY = 'nosotros_author_cfg';
const LOCAL_DRAFT_KEY = 'nosotros_local_entries';
const encoder = new TextEncoder();

export function bytesToBase64(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < arr.length; i += chunkSize) {
    const slice = arr.subarray(i, Math.min(i + chunkSize, arr.length));
    binary += String.fromCharCode.apply(null, slice);
  }
  return btoa(binary);
}

export function loadAuthorConfig() {
  const defaults = {
    owner: 'MaximilianoAntonio',
    repo: 'nosotros',
    branch: 'main',
    token: ''
  };
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

export function saveAuthorConfig(cfg) {
  localStorage.setItem(CONFIG_KEY, JSON.stringify({
    owner: (cfg.owner || 'MaximilianoAntonio').trim(),
    repo: (cfg.repo || 'nosotros').trim(),
    branch: (cfg.branch || 'main').trim(),
    token: (cfg.token || '').trim()
  }));
}

export function isAuthorConnected() {
  return Boolean(loadAuthorConfig().token);
}

export function saveLocalBackup(dataObj) {
  try {
    localStorage.setItem(LOCAL_DRAFT_KEY, JSON.stringify(dataObj));
  } catch {
    // ignore storage quota errors
  }
}

export function loadLocalBackup() {
  try {
    const raw = localStorage.getItem(LOCAL_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearLocalBackup() {
  localStorage.removeItem(LOCAL_DRAFT_KEY);
}

function buildHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

export async function putFileToGitHub(cfg, repoPath, uint8Bytes, message) {
  const cleanPath = repoPath.replace(/^\.?\//, '');
  const url = `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}/contents/${cleanPath}`;
  const headers = buildHeaders(cfg.token);

  let sha = null;
  const check = await fetch(`${url}?ref=${encodeURIComponent(cfg.branch)}`, {
    method: 'GET',
    headers,
    cache: 'no-store'
  });
  if (check.ok) {
    const info = await check.json();
    if (info && info.sha) sha = info.sha;
  } else if (check.status !== 404) {
    throw new Error(`No se pudo leer ${cleanPath} (${check.status})`);
  }

  const body = {
    message,
    content: bytesToBase64(uint8Bytes),
    branch: cfg.branch
  };
  if (sha) body.sha = sha;

  const res = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body)
  });

  if (!res.ok) {
    let errText = `Error ${res.status}`;
    try {
      const json = await res.json();
      if (json.message) errText = json.message;
    } catch {
      // ignore
    }
    throw new Error(errText);
  }
  return res.json();
}

export async function publishEntriesToGitHub(cfg, dataObj, pendingFiles, onStatus) {
  if (!cfg.token) {
    throw new Error('Falta conectar tu llave de GitHub para publicar en la nube');
  }

  let idx = 0;
  for (const fileItem of pendingFiles) {
    idx += 1;
    if (onStatus) onStatus(`Subiendo archivo ${idx} de ${pendingFiles.length}...`);
    await putFileToGitHub(
      cfg,
      fileItem.repoPath,
      fileItem.bytes,
      `feat(media): agregar ${fileItem.repoPath}`
    );
  }

  if (onStatus) onStatus('Guardando carta en la nube...');
  const jsonBytes = encoder.encode(JSON.stringify(dataObj, null, 2));
  await putFileToGitHub(
    cfg,
    'data/entries.json',
    jsonBytes,
    `feat(cartas): actualizar baul (${new Date().toISOString().slice(0, 10)})`
  );
  clearLocalBackup();
}

export async function compressImageFile(file, maxDim = 1600, quality = 0.86) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    const buf = await file.arrayBuffer();
    return {
      bytes: new Uint8Array(buf),
      mime: file.type || 'image/jpeg',
      ext: file.type === 'image/gif' ? 'gif' : 'jpg'
    };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  canvas.getContext('2d').drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const toBlob = (mime) => new Promise((res) => canvas.toBlob(res, mime, quality));
  let blob = await toBlob('image/webp');
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') {
    blob = await toBlob('image/jpeg');
    ext = 'jpg';
  }
  const buf = await blob.arrayBuffer();
  return {
    bytes: new Uint8Array(buf),
    mime: blob.type,
    ext
  };
}

export class SimpleVoiceRecorder {
  constructor() {
    this.recorder = null;
    this.stream = null;
    this.chunks = [];
    this.startedAt = 0;
  }

  async start() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('Tu navegador no permite grabar audio');
    }
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
    const mimeType = types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
    this.chunks = [];
    this.recorder = mimeType ? new MediaRecorder(this.stream, { mimeType }) : new MediaRecorder(this.stream);
    this.recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) this.chunks.push(e.data);
    };
    this.startedAt = Date.now();
    this.recorder.start(250);
  }

  stop() {
    return new Promise((resolve, reject) => {
      if (!this.recorder) {
        reject(new Error('No hay grabacion activa'));
        return;
      }
      const durationSec = Math.max(1, Math.round((Date.now() - this.startedAt) / 1000));
      const mime = this.recorder.mimeType || 'audio/webm';
      const ext = mime.includes('mp4') ? 'm4a' : mime.includes('ogg') ? 'ogg' : 'webm';
      this.recorder.onstop = async () => {
        const blob = new Blob(this.chunks, { type: mime });
        const buf = await blob.arrayBuffer();
        if (this.stream) {
          this.stream.getTracks().forEach((t) => t.stop());
          this.stream = null;
        }
        this.recorder = null;
        resolve({
          blob,
          bytes: new Uint8Array(buf),
          mime,
          ext,
          durationSec
        });
      };
      this.recorder.stop();
    });
  }
}
