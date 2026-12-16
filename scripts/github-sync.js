/**
 * github-sync.js
 * Cliente REST para publicar archivos cifrados (media/*.bin y data/vault.json)
 * directamente en GitHub desde el navegador usando un Fine-Grained Token local.
 */

import { bytesToBase64 } from './crypto-vault.js';

const STORAGE_KEY = 'nosotros_gh_config';
const encoder = new TextEncoder();

export function loadGitHubConfig() {
  const defaults = {
    owner: 'MaximilianoAntonio',
    repo: 'nosotros',
    branch: 'main',
    token: ''
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    return { ...defaults, ...JSON.parse(raw) };
  } catch {
    return defaults;
  }
}

export function saveGitHubConfig(config) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({
    owner: (config.owner || 'MaximilianoAntonio').trim(),
    repo: (config.repo || 'nosotros').trim(),
    branch: (config.branch || 'main').trim(),
    token: (config.token || '').trim()
  }));
}

function buildHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28'
  };
}

/**
 * Verifica que el token tenga permiso de escritura en el repositorio configurado.
 */
export async function verifyConnection(config) {
  if (!config.token) {
    throw new Error('Ingresa tu token de GitHub para probar la conexion.');
  }
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}`;
  const res = await fetch(url, {
    method: 'GET',
    headers: buildHeaders(config.token),
    cache: 'no-store'
  });

  if (res.status === 401) {
    throw new Error('El token es invalido o expiro.');
  }
  if (res.status === 404) {
    throw new Error(`No se encontro el repositorio ${config.owner}/${config.repo} o el token no tiene acceso.`);
  }
  if (!res.ok) {
    throw new Error(`Error de GitHub (${res.status}).`);
  }

  const data = await res.json();
  const canPush = Boolean(data.permissions && data.permissions.push);
  return {
    fullName: data.full_name,
    defaultBranch: data.default_branch,
    canPush
  };
}

/**
 * Sube o actualiza un archivo en el repositorio consultando primero su SHA actual.
 */
export async function putRepoFile(config, repoPath, uint8Bytes, commitMessage) {
  const cleanPath = repoPath.replace(/^\.?\//, '');
  const apiBase = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${cleanPath}`;
  const headers = buildHeaders(config.token);

  let existingSha = null;
  const checkRes = await fetch(`${apiBase}?ref=${encodeURIComponent(config.branch)}`, {
    method: 'GET',
    headers,
    cache: 'no-store'
  });

  if (checkRes.ok) {
    const info = await checkRes.json();
    if (info && info.sha) {
      existingSha = info.sha;
    }
  } else if (checkRes.status !== 404) {
    throw new Error(`No se pudo consultar ${cleanPath} (${checkRes.status}).`);
  }

  const body = {
    message: commitMessage,
    content: bytesToBase64(uint8Bytes),
    branch: config.branch
  };
  if (existingSha) {
    body.sha = existingSha;
  }

  const putRes = await fetch(apiBase, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body)
  });

  if (!putRes.ok) {
    let detail = `Error ${putRes.status}`;
    try {
      const errJson = await putRes.json();
      if (errJson.message) detail = errJson.message;
    } catch {
      // ignore json parse error
    }
    throw new Error(`Fallo al subir ${cleanPath}: ${detail}`);
  }

  return putRes.json();
}

/**
 * Publica todos los archivos multimedia pendientes y luego data/vault.json en GitHub.
 */
export async function publishVaultToGitHub(config, vaultEnvelope, pendingMediaMap, onProgress) {
  if (!config.token) {
    throw new Error('Primero configura tu token personal de GitHub en esta pestana.');
  }

  const mediaEntries = Array.from(pendingMediaMap.entries());
  const totalSteps = mediaEntries.length + 1;
  let completed = 0;

  for (const [repoPath, bytes] of mediaEntries) {
    completed += 1;
    if (onProgress) {
      onProgress(`Subiendo archivo cifrado ${completed} de ${mediaEntries.length}...`, completed / totalSteps);
    }
    await putRepoFile(
      config,
      repoPath,
      bytes,
      `chore(media): agregar recurso cifrado ${repoPath}`
    );
  }

  if (onProgress) {
    onProgress('Publicando indice cifrado data/vault.json en la nube...', 0.92);
  }

  const vaultBytes = encoder.encode(JSON.stringify(vaultEnvelope, null, 2));
  await putRepoFile(
    config,
    'data/vault.json',
    vaultBytes,
    `feat(archivo): actualizar herbario digital (${new Date().toISOString().slice(0, 10)})`
  );

  if (onProgress) {
    onProgress('Publicado en GitHub. En 30 a 60 segundos estara vivo en la nube.', 1);
  }
}

/**
 * Optimiza fotos grandes en el navegador antes de cifrarlas (max 1920px, WebP/JPEG).
 */
export async function compressImageFile(file, maxDim = 1920, quality = 0.86) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') {
    return {
      buffer: await file.arrayBuffer(),
      mime: file.type || 'image/jpeg'
    };
  }

  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();

  const tryEncode = (mime) => new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mime, quality);
  });

  let blob = await tryEncode('image/webp');
  if (!blob || blob.type !== 'image/webp') {
    blob = await tryEncode('image/jpeg');
  }
  if (!blob) {
    return {
      buffer: await file.arrayBuffer(),
      mime: file.type || 'image/jpeg'
    };
  }

  return {
    buffer: await blob.arrayBuffer(),
    mime: blob.type
  };
}
