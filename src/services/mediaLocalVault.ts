/**
 * IndexedDB Local Media Vault (`film-studio-media-vault`).
 * Stores full binary blobs locally when Google Drive is not connected yet
 * or as an instant preview/offline cache without hitting the 5MB localStorage cap.
 */

const DB_NAME = 'film-studio-media-vault';
const DB_VERSION = 1;
const STORE_NAME = 'media_blobs';

interface StoredBlobEntry {
  key: string;
  blob: Blob;
  fileName: string;
  mimeType: string;
  size: number;
  savedAtIso: string;
}

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

const SERVER_VAULT_MAX_BYTES = 34 * 1024 * 1024;

async function putIndexedDbBlob(entry: StoredBlobEntry): Promise<boolean> {
  const db = await openVaultDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(entry);
      tx.oncomplete = () => {
        db.close();
        resolve(true);
      };
      tx.onerror = () => {
        db.close();
        resolve(false);
      };
    } catch {
      db.close();
      resolve(false);
    }
  });
}

async function putServerMediaVaultBlob(
  key: string,
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<boolean> {
  if (typeof fetch === 'undefined' || blob.size > SERVER_VAULT_MAX_BYTES) return false;
  try {
    const res = await fetch(`/api/media-vault/${encodeURIComponent(key)}`, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType || blob.type || 'application/octet-stream',
        'X-Media-File-Name': encodeURIComponent(fileName || 'file'),
      },
      body: blob,
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function deleteServerMediaVaultBlob(key: string): Promise<boolean> {
  if (!key || typeof fetch === 'undefined') return false;
  try {
    const res = await fetch(`/api/media-vault/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function putLocalMediaBlob(
  key: string,
  blob: Blob,
  fileName: string,
  mimeType: string
): Promise<boolean> {
  const resolvedMime = mimeType || blob.type || 'application/octet-stream';
  const entry: StoredBlobEntry = {
    key,
    blob,
    fileName,
    mimeType: resolvedMime,
    size: blob.size,
    savedAtIso: new Date().toISOString(),
  };
  const [savedLocal, savedServer] = await Promise.all([
    putIndexedDbBlob(entry),
    putServerMediaVaultBlob(key, blob, fileName, resolvedMime),
  ]);
  return savedLocal || savedServer;
}

export async function getLocalMediaBlob(key: string): Promise<StoredBlobEntry | null> {
  const db = await openVaultDb();
  if (db) {
    const localResult = await new Promise<StoredBlobEntry | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get(key);
        req.onsuccess = () => {
          db.close();
          resolve((req.result as StoredBlobEntry | undefined) || null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (localResult?.blob) return localResult;
  }

  // Fallback: pull from server staging vault (enables Push & preview across browsers/devices)
  if (typeof fetch !== 'undefined' && key) {
    try {
      const res = await fetch(`/api/media-vault/${encodeURIComponent(key)}`);
      if (res.status === 200) {
        const blob = await res.blob();
        const mimeType =
          res.headers.get('Content-Type') || blob.type || 'application/octet-stream';
        const rawName = res.headers.get('X-Media-File-Name') || '';
        let fileName = 'file';
        try {
          fileName = rawName ? decodeURIComponent(rawName) : 'file';
        } catch {
          fileName = rawName || 'file';
        }
        const entry: StoredBlobEntry = {
          key,
          blob,
          fileName,
          mimeType,
          size: blob.size,
          savedAtIso: new Date().toISOString(),
        };
        // Warm local IndexedDB cache for instant subsequent access
        void putIndexedDbBlob(entry);
        return entry;
      }
    } catch {
      // Ignore server staging fallback errors
    }
  }

  return null;
}

export async function deleteLocalMediaBlob(key: string): Promise<boolean> {
  const db = await openVaultDb();
  let deletedLocal = false;
  if (db) {
    deletedLocal = await new Promise<boolean>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(key);
        tx.oncomplete = () => {
          db.close();
          resolve(true);
        };
        tx.onerror = () => {
          db.close();
          resolve(false);
        };
      } catch {
        db.close();
        resolve(false);
      }
    });
  }
  const deletedServer = await deleteServerMediaVaultBlob(key);
  return deletedLocal || deletedServer;
}

export async function checkLocalMediaBlobsAvailability(
  keys: string[]
): Promise<Record<string, boolean>> {
  const uniqueKeys = Array.from(
    new Set(keys.map((k) => String(k || '').trim()).filter(Boolean))
  );
  const result: Record<string, boolean> = {};
  if (uniqueKeys.length === 0) return result;
  uniqueKeys.forEach((k) => {
    result[k] = false;
  });

  // 1. Check local IndexedDB keys in a single read transaction
  const db = await openVaultDb();
  if (db) {
    const localKeySet = await new Promise<Set<string>>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAllKeys();
        req.onsuccess = () => {
          db.close();
          const set = new Set<string>(
            ((req.result as IDBValidKey[]) || []).map((k) => String(k))
          );
          resolve(set);
        };
        req.onerror = () => {
          db.close();
          resolve(new Set());
        };
      } catch {
        db.close();
        resolve(new Set());
      }
    });
    uniqueKeys.forEach((k) => {
      if (localKeySet.has(k)) {
        result[k] = true;
      }
    });
  }

  // 2. Check remaining keys against the server staging vault in a single batch call
  const remaining = uniqueKeys.filter((k) => !result[k]);
  if (remaining.length > 0 && typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/media-vault/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ keys: remaining }),
      });
      if (res.ok) {
        const data = (await res.json()) as { available?: string[] };
        if (Array.isArray(data.available)) {
          data.available.forEach((k) => {
            if (k in result) result[k] = true;
          });
        }
      }
    } catch {
      // Ignore server staging check errors
    }
  }

  return result;
}

export async function getLocalVaultUsageBytes(): Promise<number> {
  const db = await openVaultDb();
  if (!db) return 0;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        db.close();
        const items = (req.result as StoredBlobEntry[]) || [];
        const total = items.reduce((acc, it) => acc + (it?.size || 0), 0);
        resolve(total);
      };
      req.onerror = () => {
        db.close();
        resolve(0);
      };
    } catch {
      db.close();
      resolve(0);
    }
  });
}

export interface MediaVaultSummaryStats {
  localFileCount: number;
  localBytes: number;
  serverFileCount: number;
  serverBytes: number;
  fileCount: number;
  totalBytes: number;
}

export async function getLocalVaultSummary(): Promise<MediaVaultSummaryStats> {
  let localFileCount = 0;
  let localBytes = 0;
  const db = await openVaultDb();
  if (db) {
    const localStats = await new Promise<{ count: number; bytes: number }>((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.getAll();
        req.onsuccess = () => {
          db.close();
          const items = (req.result as StoredBlobEntry[]) || [];
          resolve({
            count: items.length,
            bytes: items.reduce((acc, it) => acc + (it?.size || 0), 0),
          });
        };
        req.onerror = () => {
          db.close();
          resolve({ count: 0, bytes: 0 });
        };
      } catch {
        db.close();
        resolve({ count: 0, bytes: 0 });
      }
    });
    localFileCount = localStats.count;
    localBytes = localStats.bytes;
  }

  let serverFileCount = 0;
  let serverBytes = 0;
  if (typeof fetch !== 'undefined') {
    try {
      const res = await fetch('/api/media-vault/stats');
      if (res.ok) {
        const data = (await res.json()) as { fileCount?: number; totalBytes?: number };
        serverFileCount = Math.max(0, Number(data.fileCount || 0));
        serverBytes = Math.max(0, Number(data.totalBytes || 0));
      }
    } catch {
      // Ignore server staging stats errors
    }
  }

  return {
    localFileCount,
    localBytes,
    serverFileCount,
    serverBytes,
    fileCount: Math.max(localFileCount, serverFileCount),
    totalBytes: Math.max(localBytes, serverBytes),
  };
}

export async function clearAllLocalMediaVaultBlobs(): Promise<{
  clearedLocalFiles: number;
  clearedLocalBytes: number;
}> {
  const db = await openVaultDb();
  if (!db) return { clearedLocalFiles: 0, clearedLocalBytes: 0 };
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.getAll();
      let clearedLocalFiles = 0;
      let clearedLocalBytes = 0;
      getReq.onsuccess = () => {
        const items = (getReq.result as StoredBlobEntry[]) || [];
        clearedLocalFiles = items.length;
        clearedLocalBytes = items.reduce((acc, it) => acc + (it?.size || 0), 0);
        store.clear();
      };
      tx.oncomplete = () => {
        db.close();
        resolve({ clearedLocalFiles, clearedLocalBytes });
      };
      tx.onerror = () => {
        db.close();
        resolve({ clearedLocalFiles: 0, clearedLocalBytes: 0 });
      };
    } catch {
      db.close();
      resolve({ clearedLocalFiles: 0, clearedLocalBytes: 0 });
    }
  });
}
