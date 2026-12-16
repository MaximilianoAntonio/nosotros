/**
 * crypto-vault.js
 * Cifrado PBKDF2 + AES-256-GCM en navegador (Web Crypto API) para el archivo "Nosotros".
 * Incluye cifrado binario para medios (media/<id>.bin) y persistencia local en IndexedDB.
 */

const KDF_ITERATIONS = 150000;
const DB_NAME = 'nosotros-draft-db';
const DB_VERSION = 1;
const STORE_STATE = 'state';
const STORE_MEDIA = 'media';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

/**
 * Convierte Uint8Array a Base64 en bloques de 32 KB para evitar desbordamiento de pila.
 */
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

/**
 * Convierte Base64 a Uint8Array.
 */
export function base64ToBytes(base64) {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Genera una clave maestra aleatoria de 256 bits para cifrar archivos multimedia.
 */
export function generateMasterMediaKeyBase64() {
  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  return bytesToBase64(raw);
}

async function derivePassphraseKey(passphrase, saltBytes, iterations = KDF_ITERATIONS) {
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

async function importMediaKey(masterMediaKeyBase64) {
  const raw = base64ToBytes(masterMediaKeyBase64);
  return crypto.subtle.importKey(
    'raw',
    raw,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Cifra el objeto payload del herbario dentro del sobre publico vault.json.
 */
export async function encryptVaultEnvelope(payloadObj, passphrase, meta = {}) {
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(salt);
  crypto.getRandomValues(iv);

  const key = await derivePassphraseKey(passphrase, salt, KDF_ITERATIONS);
  const plainBytes = encoder.encode(JSON.stringify(payloadObj));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plainBytes
  );

  return {
    version: 1,
    encrypted: true,
    publicTitle: meta.publicTitle || 'Nosotros',
    hint: meta.hint || 'La palabra que abre nuestro herbario',
    updatedAt: new Date().toISOString(),
    kdf: {
      salt: bytesToBase64(salt),
      iterations: KDF_ITERATIONS
    },
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(cipherBuffer))
  };
}

/**
 * Descifra el sobre vault.json usando la palabra clave secreta.
 * Lanza error si la llave no coincide o el archivo fue alterado.
 */
export async function decryptVaultEnvelope(envelope, passphrase) {
  if (!envelope || !envelope.encrypted) {
    throw new Error('Formato de archivo invalido.');
  }
  const salt = base64ToBytes(envelope.kdf.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);
  const iterations = envelope.kdf.iterations || KDF_ITERATIONS;

  const key = await derivePassphraseKey(passphrase, salt, iterations);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );

  return JSON.parse(decoder.decode(plainBuffer));
}

/**
 * Cifra un archivo binario (foto o audio) con la clave maestra del herbario.
 * Formato resultante: [12 bytes IV || ciphertext + authTag].
 */
export async function encryptMediaBinary(arrayBuffer, masterMediaKeyBase64) {
  const key = await importMediaKey(masterMediaKeyBase64);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);

  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    arrayBuffer
  );

  const cipherBytes = new Uint8Array(cipherBuffer);
  const combined = new Uint8Array(iv.length + cipherBytes.length);
  combined.set(iv, 0);
  combined.set(cipherBytes, iv.length);
  return combined;
}

/**
 * Descifra un archivo binario [12 bytes IV || ciphertext + authTag].
 */
export async function decryptMediaBinary(combinedBuffer, masterMediaKeyBase64) {
  const bytes = combinedBuffer instanceof Uint8Array
    ? combinedBuffer
    : new Uint8Array(combinedBuffer);
  if (bytes.length < 28) {
    throw new Error('Archivo multimedia cifrado incompleto.');
  }
  const iv = bytes.subarray(0, 12);
  const ciphertext = bytes.subarray(12);
  const key = await importMediaKey(masterMediaKeyBase64);

  return crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    ciphertext
  );
}

/* ==================== INDEXEDDB BORRADOR LOCAL ==================== */

function openDraftDb() {
  return new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB no disponible en este navegador.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_STATE)) {
        db.createObjectStore(STORE_STATE);
      }
      if (!db.objectStoreNames.contains(STORE_MEDIA)) {
        db.createObjectStore(STORE_MEDIA);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function txRequest(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveLocalDraftEnvelope(envelope) {
  const db = await openDraftDb();
  const tx = db.transaction(STORE_STATE, 'readwrite');
  const store = tx.objectStore(STORE_STATE);
  await txRequest(store.put(envelope, 'vaultEnvelope'));
  await txRequest(store.put(true, 'isDirty'));
  db.close();
}

export async function loadLocalDraftState() {
  try {
    const db = await openDraftDb();
    const tx = db.transaction(STORE_STATE, 'readonly');
    const store = tx.objectStore(STORE_STATE);
    const envelope = await txRequest(store.get('vaultEnvelope'));
    const isDirty = Boolean(await txRequest(store.get('isDirty')));
    db.close();
    return { envelope: envelope || null, isDirty };
  } catch {
    return { envelope: null, isDirty: false };
  }
}

export async function savePendingMediaBlob(repoPath, encryptedBytes) {
  const db = await openDraftDb();
  const tx = db.transaction(STORE_MEDIA, 'readwrite');
  await txRequest(tx.objectStore(STORE_MEDIA).put(encryptedBytes, repoPath));
  db.close();
}

export async function getPendingMediaBlob(repoPath) {
  try {
    const db = await openDraftDb();
    const tx = db.transaction(STORE_MEDIA, 'readonly');
    const data = await txRequest(tx.objectStore(STORE_MEDIA).get(repoPath));
    db.close();
    return data || null;
  } catch {
    return null;
  }
}

export async function getAllPendingMedia() {
  const db = await openDraftDb();
  const tx = db.transaction(STORE_MEDIA, 'readonly');
  const store = tx.objectStore(STORE_MEDIA);
  const keys = await txRequest(store.getAllKeys());
  const map = new Map();
  for (const key of keys) {
    const val = await txRequest(store.get(key));
    if (val) {
      map.set(key, val instanceof Uint8Array ? val : new Uint8Array(val));
    }
  }
  db.close();
  return map;
}

export async function clearLocalDraftState() {
  try {
    const db = await openDraftDb();
    const tx = db.transaction([STORE_STATE, STORE_MEDIA], 'readwrite');
    tx.objectStore(STORE_STATE).clear();
    tx.objectStore(STORE_MEDIA).clear();
    await new Promise((resolve, reject) => {
      tx.oncomplete = resolve;
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Sin impacto si IndexedDB no esta disponible
  }
}

/* ==================== CARGA Y CACHE DE MEDIOS ==================== */

const objectUrlCache = new Map();

export function revokeCachedMediaUrls() {
  for (const url of objectUrlCache.values()) {
    URL.revokeObjectURL(url);
  }
  objectUrlCache.clear();
}

/**
 * Resuelve un recurso multimedia (publico o cifrado en media/*.bin / IndexedDB)
 * y devuelve una URL lista para <img> o <audio>.
 */
export async function resolveMediaUrl(mediaItem, masterMediaKeyBase64) {
  if (!mediaItem || !mediaItem.path) return '';
  if (mediaItem.srcType === 'public') {
    return mediaItem.path;
  }
  const cacheKey = mediaItem.path;
  if (objectUrlCache.has(cacheKey)) {
    return objectUrlCache.get(cacheKey);
  }

  let encryptedBytes = await getPendingMediaBlob(mediaItem.path);
  if (!encryptedBytes) {
    const normalizedPath = mediaItem.path.startsWith('./')
      ? mediaItem.path
      : `./${mediaItem.path}`;
    const res = await fetch(normalizedPath, { cache: 'no-cache' });
    if (!res.ok) {
      throw new Error(`No se pudo cargar el archivo ${mediaItem.path}`);
    }
    encryptedBytes = new Uint8Array(await res.arrayBuffer());
  }

  const decryptedBuffer = await decryptMediaBinary(encryptedBytes, masterMediaKeyBase64);
  const blob = new Blob([decryptedBuffer], {
    type: mediaItem.mime || 'application/octet-stream'
  });
  const url = URL.createObjectURL(blob);
  objectUrlCache.set(cacheKey, url);
  return url;
}
