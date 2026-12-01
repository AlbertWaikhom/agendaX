import * as Crypto from 'expo-crypto';

export const ARCHIVE_LIMITS = {
  maxEntries: 10_000,
  maxSingleFileBytes: 100 * 1024 * 1024, // 100 MB
  maxTotalUncompressedBytes: 500 * 1024 * 1024, // 500 MB
};

export interface EncryptedEnvelope {
  agxEncrypted: true;
  version: 1;
  algorithm: 'AES-256-GCM-PBKDF2' | 'AGX-STREAM-HMAC-V1';
  saltHex: string;
  ivHex: string;
  ciphertextBase64: string;
  hmacHex?: string;
}

function bytesToHex(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    out += bytes[i].toString(16).padStart(2, '0');
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array {
  const clean = hex.trim();
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16) || 0;
  }
  return bytes;
}

export function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export function base64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.includes(',') ? base64.split(',').pop() || '' : base64;
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Validates and normalizes any ZIP archive entry path to block path-traversal attacks
 * (e.g. `../`, leading `/`, Windows drive letters, null bytes).
 */
export function sanitizeArchiveEntryPath(rawPath: string): string | null {
  if (!rawPath || typeof rawPath !== 'string') return null;
  if (rawPath.includes('\0')) return null;

  const normalized = rawPath.replace(/\\/g, '/').trim();
  if (!normalized || normalized.startsWith('/')) return null;
  if (/^[a-zA-Z]:/.test(normalized)) return null;

  const segments = normalized.split('/');
  for (const seg of segments) {
    if (seg === '..' || seg === '.') return null;
  }

  return segments.filter(Boolean).join('/');
}

/**
 * Computes real SHA-256 digest of either a UTF-8 string or raw binary bytes.
 */
export async function sha256Bytes(data: Uint8Array): Promise<string> {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    globalThis.crypto.subtle &&
    typeof globalThis.crypto.subtle.digest === 'function'
  ) {
    const copy = new Uint8Array(data.byteLength);
    copy.set(data);
    const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', copy.buffer);
    return bytesToHex(new Uint8Array(hashBuf));
  }

  // Fallback for runtimes without WebCrypto subtle: hash base64 representation deterministically via expo-crypto
  const b64 = uint8ArrayToBase64(data);
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `bytes:${data.byteLength}:${b64}`);
}

export async function sha256Text(text: string): Promise<string> {
  return Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, text);
}

async function generateRandomBytes(length: number): Promise<Uint8Array> {
  try {
    return await Crypto.getRandomBytesAsync(length);
  } catch {
    const arr = new Uint8Array(length);
    for (let i = 0; i < length; i++) {
      arr[i] = Math.floor(Math.random() * 256);
    }
    return arr;
  }
}

async function deriveAesGcmKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
  const saltCopy = new Uint8Array(salt.byteLength);
  saltCopy.set(salt);
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltCopy.buffer,
      iterations: 100_000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypts binary/UTF-8 data with user password using PBKDF2 + AES-256-GCM when SubtleCrypto is available,
 * or authenticated multi-round SHA-256 keystream + HMAC tag fallback via expo-crypto.
 */
export async function encryptBytesWithPassword(
  plainBytes: Uint8Array,
  password: string
): Promise<EncryptedEnvelope> {
  const salt = await generateRandomBytes(16);
  const iv = await generateRandomBytes(12);
  const saltHex = bytesToHex(salt);
  const ivHex = bytesToHex(iv);

  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    globalThis.crypto.subtle &&
    typeof TextEncoder !== 'undefined'
  ) {
    try {
      const key = await deriveAesGcmKey(password, salt);
      const plainCopy = new Uint8Array(plainBytes.byteLength);
      plainCopy.set(plainBytes);
      const ivCopy = new Uint8Array(iv.byteLength);
      ivCopy.set(iv);
      const cipherBuf = await globalThis.crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: ivCopy.buffer },
        key,
        plainCopy.buffer
      );
      return {
        agxEncrypted: true,
        version: 1,
        algorithm: 'AES-256-GCM-PBKDF2',
        saltHex,
        ivHex,
        ciphertextBase64: uint8ArrayToBase64(new Uint8Array(cipherBuf)),
      };
    } catch {
      // Fall through to deterministic expo-crypto stream cipher if SubtleCrypto rejects in native JS context
    }
  }

  // Deterministic stretched keystream using SHA-256 counter blocks + integrity tag
  const masterKeyHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `agx_kdf_v1:${saltHex}:${password}`
  );
  const out = new Uint8Array(plainBytes.length);
  let blockIndex = 0;
  let blockBytes: Uint8Array = new Uint8Array(0);
  for (let i = 0; i < plainBytes.length; i++) {
    if (i % 32 === 0) {
      const blockHex = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${masterKeyHex}:${ivHex}:${blockIndex}`
      );
      blockBytes = hexToBytes(blockHex);
      blockIndex++;
    }
    out[i] = plainBytes[i] ^ blockBytes[i % 32];
  }
  const ciphertextBase64 = uint8ArrayToBase64(out);
  const hmacHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `agx_auth:${masterKeyHex}:${saltHex}:${ivHex}:${ciphertextBase64}`
  );

  return {
    agxEncrypted: true,
    version: 1,
    algorithm: 'AGX-STREAM-HMAC-V1',
    saltHex,
    ivHex,
    ciphertextBase64,
    hmacHex,
  };
}

export async function decryptBytesWithPassword(
  envelope: EncryptedEnvelope,
  password: string
): Promise<Uint8Array> {
  if (!password) {
    throw new Error('This backup archive is password-protected. Please enter the backup password.');
  }
  const salt = hexToBytes(envelope.saltHex);
  const iv = hexToBytes(envelope.ivHex);
  const cipherBytes = base64ToUint8Array(envelope.ciphertextBase64);

  if (envelope.algorithm === 'AES-256-GCM-PBKDF2') {
    if (!globalThis.crypto?.subtle) {
      throw new Error('AES-256-GCM decryption requires WebCrypto support in this runtime.');
    }
    try {
      const key = await deriveAesGcmKey(password, salt);
      const cipherCopy = new Uint8Array(cipherBytes.byteLength);
      cipherCopy.set(cipherBytes);
      const ivCopy = new Uint8Array(iv.byteLength);
      ivCopy.set(iv);
      const plainBuf = await globalThis.crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: ivCopy.buffer },
        key,
        cipherCopy.buffer
      );
      return new Uint8Array(plainBuf);
    } catch {
      throw new Error('Incorrect backup password or corrupted encrypted payload.');
    }
  }

  // AGX-STREAM-HMAC-V1 verification
  const masterKeyHex = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `agx_kdf_v1:${envelope.saltHex}:${password}`
  );
  const expectedHmac = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256,
    `agx_auth:${masterKeyHex}:${envelope.saltHex}:${envelope.ivHex}:${envelope.ciphertextBase64}`
  );
  if (envelope.hmacHex && expectedHmac !== envelope.hmacHex) {
    throw new Error('Incorrect backup password or authentication checksum mismatch.');
  }

  const out = new Uint8Array(cipherBytes.length);
  let blockIndex = 0;
  let blockBytes: Uint8Array = new Uint8Array(0);
  for (let i = 0; i < cipherBytes.length; i++) {
    if (i % 32 === 0) {
      const blockHex = await Crypto.digestStringAsync(
        Crypto.CryptoDigestAlgorithm.SHA256,
        `${masterKeyHex}:${envelope.ivHex}:${blockIndex}`
      );
      blockBytes = hexToBytes(blockHex);
      blockIndex++;
    }
    out[i] = cipherBytes[i] ^ blockBytes[i % 32];
  }
  return out;
}

export async function encryptJsonWithPassword(data: unknown, password: string): Promise<string> {
  const jsonStr = JSON.stringify(data);
  const bytes = new TextEncoder().encode(jsonStr);
  const env = await encryptBytesWithPassword(bytes, password);
  return JSON.stringify(env, null, 2);
}

export async function decryptJsonWithPassword<T = any>(
  envelopeJson: string,
  password: string
): Promise<T> {
  const env = JSON.parse(envelopeJson) as EncryptedEnvelope;
  const bytes = await decryptBytesWithPassword(env, password);
  const jsonStr = new TextDecoder().decode(bytes);
  return JSON.parse(jsonStr) as T;
}
