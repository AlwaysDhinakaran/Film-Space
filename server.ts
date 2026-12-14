import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const portArgIdx = process.argv.indexOf('--port');
const cliPort =
  portArgIdx !== -1 && process.argv[portArgIdx + 1]
    ? Number(process.argv[portArgIdx + 1])
    : NaN;
const PORT =
  Number.isFinite(cliPort) && cliPort > 0
    ? cliPort
    : process.env.NODE_ENV === 'production' && Number(process.env.PORT)
      ? Number(process.env.PORT)
      : 3000;
const distDir = path.resolve(__dirname, 'dist');
const DATA_DIR = path.resolve(__dirname, 'data');

try {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
} catch {
  // Ignore mkdir error
}

const USERS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_team_users.json');
const KEYS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_team_keys.json');
const DELETED_KEYS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_deleted_keys.json');
const DELETED_USERS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_deleted_users.json');
const PRESETS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_permission_presets.json');
const DELETED_PRESETS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_deleted_presets.json');
const WORKSPACE_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_workspace.json');
const PRESENCE_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_presence.json');
const AUDIT_LOGS_STORE_PATH = path.resolve(DATA_DIR, 'filmstudio_audit_logs.json');
const MEDIA_VAULT_DIR = path.resolve(DATA_DIR, 'media_vault');

try {
  if (!fs.existsSync(MEDIA_VAULT_DIR)) {
    fs.mkdirSync(MEDIA_VAULT_DIR, { recursive: true });
  }
} catch {
  // Ignore mkdir error
}

// Automatic migration from ephemeral /tmp directory if files exist there
function migrateFromTmpIfPresent() {
  const migrations = [
    { tmp: '/tmp/filmstudio_team_users.json', target: USERS_STORE_PATH },
    { tmp: '/tmp/filmstudio_team_keys.json', target: KEYS_STORE_PATH },
    { tmp: '/tmp/filmstudio_deleted_keys.json', target: DELETED_KEYS_STORE_PATH },
    { tmp: '/tmp/filmstudio_deleted_users.json', target: DELETED_USERS_STORE_PATH },
    { tmp: '/tmp/filmstudio_permission_presets.json', target: PRESETS_STORE_PATH },
    { tmp: '/tmp/filmstudio_deleted_presets.json', target: DELETED_PRESETS_STORE_PATH },
    { tmp: '/tmp/filmstudio_workspace.json', target: WORKSPACE_STORE_PATH },
    { tmp: '/tmp/filmstudio_presence.json', target: PRESENCE_STORE_PATH },
    { tmp: '/tmp/filmstudio_audit_logs.json', target: AUDIT_LOGS_STORE_PATH },
  ];
  migrations.forEach(({ tmp, target }) => {
    try {
      if (fs.existsSync(tmp) && !fs.existsSync(target)) {
        fs.copyFileSync(tmp, target);
      }
    } catch {
      // Ignore migration errors
    }
  });
}
migrateFromTmpIfPresent();

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

function readStoredUsers(): any[] {
  try {
    if (fs.existsSync(USERS_STORE_PATH)) {
      const raw = fs.readFileSync(USERS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    // Fallback to /tmp if primary file empty
    const tmpPath = '/tmp/filmstudio_team_users.json';
    if (fs.existsSync(tmpPath)) {
      const raw = fs.readFileSync(tmpPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        writeStoredUsers(parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeStoredUsers(users: any[]): void {
  try {
    fs.writeFileSync(USERS_STORE_PATH, JSON.stringify(users, null, 2), 'utf-8');
    // Mirror write to /tmp as secondary backup
    fs.writeFileSync('/tmp/filmstudio_team_users.json', JSON.stringify(users, null, 2), 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readDeletedUsers(): string[] {
  try {
    if (fs.existsSync(DELETED_USERS_STORE_PATH)) {
      const raw = fs.readFileSync(DELETED_USERS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeDeletedUsers(ids: string[]): void {
  try {
    const data = JSON.stringify(Array.from(new Set(ids)), null, 2);
    fs.writeFileSync(DELETED_USERS_STORE_PATH, data, 'utf-8');
    fs.writeFileSync('/tmp/filmstudio_deleted_users.json', data, 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readStoredKeys(): any[] {
  try {
    if (fs.existsSync(KEYS_STORE_PATH)) {
      const raw = fs.readFileSync(KEYS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const tmpPath = '/tmp/filmstudio_team_keys.json';
    if (fs.existsSync(tmpPath)) {
      const raw = fs.readFileSync(tmpPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        writeStoredKeys(parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeStoredKeys(keys: any[]): void {
  try {
    const data = JSON.stringify(keys, null, 2);
    fs.writeFileSync(KEYS_STORE_PATH, data, 'utf-8');
    fs.writeFileSync('/tmp/filmstudio_team_keys.json', data, 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readDeletedKeys(): string[] {
  try {
    if (fs.existsSync(DELETED_KEYS_STORE_PATH)) {
      const raw = fs.readFileSync(DELETED_KEYS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.map((k: any) => String(k || '').trim().toUpperCase()).filter(Boolean);
      }
    }
    const tmpPath = '/tmp/filmstudio_deleted_keys.json';
    if (fs.existsSync(tmpPath)) {
      const raw = fs.readFileSync(tmpPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const clean = parsed.map((k: any) => String(k || '').trim().toUpperCase()).filter(Boolean);
        writeDeletedKeys(clean);
        return clean;
      }
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeDeletedKeys(codes: string[]): void {
  try {
    const clean = Array.from(
      new Set(codes.map((c) => String(c || '').trim().toUpperCase()).filter(Boolean))
    );
    const data = JSON.stringify(clean, null, 2);
    fs.writeFileSync(DELETED_KEYS_STORE_PATH, data, 'utf-8');
    fs.writeFileSync('/tmp/filmstudio_deleted_keys.json', data, 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readStoredPresets(): any[] {
  try {
    if (fs.existsSync(PRESETS_STORE_PATH)) {
      const raw = fs.readFileSync(PRESETS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    const tmpPath = '/tmp/filmstudio_permission_presets.json';
    if (fs.existsSync(tmpPath)) {
      const raw = fs.readFileSync(tmpPath, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        writeStoredPresets(parsed);
        return parsed;
      }
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeStoredPresets(presets: any[]): void {
  try {
    const serialized = JSON.stringify(presets, null, 2);
    fs.writeFileSync(PRESETS_STORE_PATH, serialized, 'utf-8');
    fs.writeFileSync('/tmp/filmstudio_permission_presets.json', serialized, 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readDeletedPresets(): string[] {
  try {
    if (fs.existsSync(DELETED_PRESETS_STORE_PATH)) {
      const raw = fs.readFileSync(DELETED_PRESETS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeDeletedPresets(ids: string[]): void {
  try {
    const data = JSON.stringify(Array.from(new Set(ids)), null, 2);
    fs.writeFileSync(DELETED_PRESETS_STORE_PATH, data, 'utf-8');
    fs.writeFileSync('/tmp/filmstudio_deleted_presets.json', data, 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readStoredWorkspace(): any | null {
  try {
    if (fs.existsSync(WORKSPACE_STORE_PATH)) {
      const raw = fs.readFileSync(WORKSPACE_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        const healed = offloadInlineHeicMediaInWorkspaceServer(parsed);
        if (healed) {
          try {
            fs.writeFileSync(WORKSPACE_STORE_PATH, JSON.stringify(parsed, null, 2), 'utf-8');
          } catch {
            // Ignore write errors
          }
        }
        return parsed;
      }
    }
  } catch {
    // Ignore read errors
  }
  return null;
}

function offloadInlineHeicMediaInWorkspaceServer(workspace: any): boolean {
  const chats = workspace?.teamChatsArchive;
  if (!chats || !chats.messagesByChannel || typeof chats.messagesByChannel !== 'object') {
    return false;
  }
  try {
    if (!fs.existsSync(MEDIA_VAULT_DIR)) {
      fs.mkdirSync(MEDIA_VAULT_DIR, { recursive: true });
    }
    let changed = false;
    if (
      chats.cleanedAt &&
      chats.restoredAt &&
      Number(chats.restoredAt) > Number(chats.cleanedAt)
    ) {
      delete chats.cleanedAt;
      changed = true;
    }
    for (const list of Object.values(chats.messagesByChannel)) {
      if (!Array.isArray(list)) continue;
      for (const msg of list as any[]) {
        if (!msg || typeof msg !== 'object') continue;
        const rawImgs: string[] = Array.isArray(msg.images)
          ? msg.images
          : msg.imageUrl
          ? [msg.imageUrl]
          : [];
        if (rawImgs.length === 0) continue;
        const kept: string[] = [];
        let msgHadHeic = false;
        for (let i = 0; i < rawImgs.length; i++) {
          const src = String(rawImgs[i] || '');
          const match = /^data:(image\/(?:heic|heif));base64,(.+)$/i.exec(src);
          if (match) {
            msgHadHeic = true;
            changed = true;
            const mime = match[1].toLowerCase();
            const safeKey = `chat-media-${String(msg.id || Date.now()).replace(/[^a-zA-Z0-9_-]/g, '_')}-${i}`;
            const binPath = path.resolve(MEDIA_VAULT_DIR, `${safeKey}.bin`);
            const metaPath = path.resolve(MEDIA_VAULT_DIR, `${safeKey}.meta.json`);
            const buf = Buffer.from(match[2], 'base64');
            if (!fs.existsSync(binPath)) {
              fs.writeFileSync(binPath, buf);
              fs.writeFileSync(
                metaPath,
                JSON.stringify({
                  key: safeKey,
                  fileName: `chat-photo-${i + 1}.heic`,
                  mimeType: mime,
                  size: buf.length,
                  savedAtIso: new Date().toISOString(),
                }),
                'utf-8'
              );
            }
            if (!msg.attachmentUrl) {
              msg.attachmentUrl = `/api/media-vault/${safeKey}`;
              msg.attachmentLabel = `chat-photo-${i + 1}.heic (${(buf.length / (1024 * 1024)).toFixed(2)} MB · HEIC)`;
            }
          } else {
            kept.push(src);
          }
        }
        if (msgHadHeic) {
          if (kept.length > 0) {
            msg.images = kept;
          } else {
            delete msg.images;
          }
          delete msg.imageUrl;
        }
      }
    }
    const existingRelay = Array.isArray(workspace.moduleRecords)
      ? workspace.moduleRecords.find((r: any) => isChatRelayModuleRecordServer(r))
      : null;
    const relayHasInlineData =
      typeof existingRelay?.details === 'string' &&
      (existingRelay.details.includes('data:image/') ||
        existingRelay.details.includes('data:audio/') ||
        existingRelay.details.length > 400_000);
    if ((changed || relayHasInlineData) && Array.isArray(workspace.moduleRecords)) {
      workspace.moduleRecords = [
        ...workspace.moduleRecords.filter((r: any) => !isChatRelayModuleRecordServer(r)),
        buildCompactRelayRecordServer(chats),
      ];
      changed = true;
    }
    return changed;
  } catch {
    return false;
  }
}

function writeStoredWorkspace(workspace: any): void {
  try {
    offloadInlineHeicMediaInWorkspaceServer(workspace);
    fs.writeFileSync(WORKSPACE_STORE_PATH, JSON.stringify(workspace, null, 2), 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function mergeScreenplayArrays(curList: any[] = [], incList: any[] = []): any[] {
  const byId = new Map<number, any>();
  const order: number[] = [];

  (Array.isArray(curList) ? curList : []).forEach((sp) => {
    if (!sp || typeof sp.id !== 'number') return;
    byId.set(sp.id, sp);
    order.push(sp.id);
  });

  (Array.isArray(incList) ? incList : []).forEach((inc) => {
    if (!inc || typeof inc.id !== 'number') return;
    const existing = byId.get(inc.id);
    if (!existing) {
      byId.set(inc.id, inc);
      order.push(inc.id);
      return;
    }
    const incTime = Number(inc.updatedAt ?? inc.createdAt ?? 0);
    const curTime = Number(existing.updatedAt ?? existing.createdAt ?? 0);
    if (incTime >= curTime) {
      byId.set(inc.id, inc);
    }
  });

  return order.map((id) => byId.get(id)).filter(Boolean);
}

function mergeProjectArrays(
  curList: any[] = [],
  incList: any[] = [],
  deletedProjectIdsSet: Set<string> = new Set()
): any[] {
  const byId = new Map<string, any>();
  const order: string[] = [];

  (Array.isArray(curList) ? curList : []).forEach((p) => {
    if (!p || !p.id) return;
    const pid = String(p.id).trim();
    if (deletedProjectIdsSet.has(pid)) return;
    byId.set(pid, p);
    order.push(pid);
  });

  (Array.isArray(incList) ? incList : []).forEach((inc) => {
    if (!inc || !inc.id) return;
    const pid = String(inc.id).trim();
    if (deletedProjectIdsSet.has(pid)) return;
    const cur = byId.get(pid);
    if (!cur) {
      byId.set(pid, inc);
      order.push(pid);
      return;
    }

    const curTime = Math.max(Number(cur.lastEditedAt || 0), Number(cur.thumbnailUpdatedAt || 0));
    const incTime = Math.max(Number(inc.lastEditedAt || 0), Number(inc.thumbnailUpdatedAt || 0));
    const curThumbTime = Number(cur.thumbnailUpdatedAt || 0);
    const incThumbTime = Number(inc.thumbnailUpdatedAt || 0);

    const baseWinner = incTime >= curTime ? inc : cur;
    let resolvedThumbnailUrl = baseWinner.thumbnailUrl;
    let resolvedThumbBy = baseWinner.thumbnailUpdatedBy;
    let resolvedThumbAt = baseWinner.thumbnailUpdatedAt;

    if (curThumbTime > incThumbTime) {
      resolvedThumbnailUrl = cur.thumbnailUrl;
      resolvedThumbBy = cur.thumbnailUpdatedBy;
      resolvedThumbAt = cur.thumbnailUpdatedAt;
    } else if (incThumbTime > curThumbTime) {
      resolvedThumbnailUrl = inc.thumbnailUrl;
      resolvedThumbBy = inc.thumbnailUpdatedBy;
      resolvedThumbAt = inc.thumbnailUpdatedAt;
    } else if (!resolvedThumbnailUrl && (cur.thumbnailUrl || inc.thumbnailUrl)) {
      resolvedThumbnailUrl = inc.thumbnailUrl ?? cur.thumbnailUrl;
      resolvedThumbBy = inc.thumbnailUpdatedBy ?? cur.thumbnailUpdatedBy;
      resolvedThumbAt = inc.thumbnailUpdatedAt ?? cur.thumbnailUpdatedAt;
    }

    byId.set(pid, {
      ...cur,
      ...baseWinner,
      thumbnailUrl: resolvedThumbnailUrl,
      thumbnailUpdatedBy: resolvedThumbBy,
      thumbnailUpdatedAt: resolvedThumbAt,
    });
  });

  return order.map((id) => byId.get(id)).filter(Boolean);
}

function mergeActivityArrays(curList: any[] = [], incList: any[] = []): any[] {
  const byId = new Map<string, any>();

  (Array.isArray(curList) ? curList : []).forEach((item) => {
    if (!item || !item.id) return;
    byId.set(String(item.id), item);
  });

  (Array.isArray(incList) ? incList : []).forEach((inc) => {
    if (!inc || !inc.id) return;
    const id = String(inc.id);
    const cur = byId.get(id);
    if (!cur) {
      byId.set(id, inc);
      return;
    }
    const curUpd = Number(cur.updatedAtMs || cur.startTimeMs || 0);
    const incUpd = Number(inc.updatedAtMs || inc.startTimeMs || 0);
    if (incUpd >= curUpd) {
      byId.set(id, inc);
    }
  });

  return Array.from(byId.values()).sort(
    (a, b) => Number(b.startTimeMs || 0) - Number(a.startTimeMs || 0)
  );
}

function mergeModuleRecordArrays(
  storedList: any[],
  incomingList: any[],
  deletedIdsSet: Set<string> = new Set()
): any[] {
  const byId = new Map<string, any>();
  (storedList || []).forEach((r) => {
    if (!r || !r.id) return;
    const id = String(r.id);
    if (deletedIdsSet.has(id)) return;
    byId.set(id, r);
  });
  (incomingList || []).forEach((inc) => {
    if (!inc || !inc.id) return;
    const id = String(inc.id);
    if (deletedIdsSet.has(id)) return;
    byId.set(id, inc);
  });
  return Array.from(byId.values());
}

function collectArchiveIdsServer(archive: any): {
  channelIds: Set<string>;
  messageIds: Set<string>;
} {
  const channelIds = new Set<string>();
  const messageIds = new Set<string>();
  if (!archive || typeof archive !== 'object') return { channelIds, messageIds };
  for (const ch of Array.isArray(archive.channels) ? archive.channels : []) {
    if (ch && ch.id) channelIds.add(String(ch.id));
  }
  const msgMap =
    archive.messagesByChannel && typeof archive.messagesByChannel === 'object'
      ? archive.messagesByChannel
      : {};
  for (const [cid, list] of Object.entries(msgMap)) {
    if (Array.isArray(list) && list.length > 0) {
      channelIds.add(String(cid));
      for (const m of list as any[]) {
        if (m && m.id) messageIds.add(String(m.id));
      }
    }
  }
  return { channelIds, messageIds };
}

function mergeTeamChatArchivesServer(
  storedArchive: any,
  incomingArchive: any,
  options?: { restoreMode?: boolean }
): any {
  if (!storedArchive && !incomingArchive) return undefined;
  if (!storedArchive || !Array.isArray(storedArchive.channels)) return incomingArchive;
  if (!incomingArchive || !Array.isArray(incomingArchive.channels)) return storedArchive;

  const storedRestoredAt = Number(storedArchive.restoredAt || 0);
  const rawIncomingRestoredAt = Number(incomingArchive.restoredAt || 0);
  const storedCleanedAt = Number(storedArchive.cleanedAt || 0);
  const incomingCleanedAt = Number(incomingArchive.cleanedAt || 0);

  const incomingRestoredAt = options?.restoreMode
    ? Math.max(
        rawIncomingRestoredAt,
        storedRestoredAt + 1,
        storedCleanedAt + 1,
        incomingCleanedAt + 1,
        Date.now()
      )
    : rawIncomingRestoredAt;
  const mergedRestoredAt = Math.max(storedRestoredAt, incomingRestoredAt) || undefined;
  const mergedCleanedAt = Math.max(storedCleanedAt, incomingCleanedAt) || undefined;

  const storedCleanupCutoff =
    !options?.restoreMode &&
    storedCleanedAt > Math.max(incomingCleanedAt, incomingRestoredAt) &&
    storedCleanedAt >= storedRestoredAt
      ? storedCleanedAt
      : 0;
  const incomingCleanupCutoff =
    !options?.restoreMode &&
    incomingCleanedAt > Math.max(storedCleanedAt, storedRestoredAt) &&
    incomingCleanedAt >= incomingRestoredAt
      ? incomingCleanedAt
      : 0;

  const storedPresent =
    storedRestoredAt > Math.max(incomingRestoredAt, incomingCleanedAt)
      ? collectArchiveIdsServer(storedArchive)
      : null;
  const incomingPresent =
    options?.restoreMode ||
    incomingRestoredAt > Math.max(storedRestoredAt, storedCleanedAt)
      ? collectArchiveIdsServer(incomingArchive)
      : null;

  const storedChannelIdsSet = new Set<string>(
    (storedArchive.channels || []).map((c: any) => String(c?.id || ''))
  );
  const incomingChannelIdsSet = new Set<string>(
    (incomingArchive.channels || []).map((c: any) => String(c?.id || ''))
  );

  const mergedDeletedChannelTimestamps: Record<string, number> = {};
  const mergedRecreatedChannelTimestamps: Record<string, number> = {};
  for (const [cid, ts] of Object.entries(storedArchive.deletedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedDeletedChannelTimestamps[cid] = Math.max(mergedDeletedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(incomingArchive.deletedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedDeletedChannelTimestamps[cid] = Math.max(mergedDeletedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(storedArchive.recreatedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedRecreatedChannelTimestamps[cid] = Math.max(mergedRecreatedChannelTimestamps[cid] || 0, n);
  }
  for (const [cid, ts] of Object.entries(incomingArchive.recreatedChannelTimestamps || {})) {
    const n = Number(ts || 0);
    if (n > 0) mergedRecreatedChannelTimestamps[cid] = Math.max(mergedRecreatedChannelTimestamps[cid] || 0, n);
  }

  const isRecreatedAfterDelete = (id: string): boolean => {
    const recreatedTs = Number(mergedRecreatedChannelTimestamps[id] || 0);
    if (recreatedTs <= 0) return false;
    const deletedTs = Number(mergedDeletedChannelTimestamps[id] || 0);
    return recreatedTs > deletedTs;
  };

  const deletedChannelsSet = new Set<string>([
    ...(Array.isArray(storedArchive.deletedChannelIds)
      ? storedArchive.deletedChannelIds
          .map((id: any) => String(id))
          .filter(
            (id: string) =>
              !(incomingPresent && incomingPresent.channelIds.has(id)) &&
              !(incomingChannelIdsSet.has(id) && isRecreatedAfterDelete(id))
          )
      : []),
    ...(Array.isArray(incomingArchive.deletedChannelIds)
      ? incomingArchive.deletedChannelIds
          .map((id: any) => String(id))
          .filter(
            (id: string) =>
              !(storedPresent && storedPresent.channelIds.has(id)) &&
              !(options?.restoreMode && incomingPresent && incomingPresent.channelIds.has(id)) &&
              !(storedChannelIdsSet.has(id) && isRecreatedAfterDelete(id))
          )
      : []),
  ]);

  const channelMap = new Map<string, any>();
  for (const ch of storedArchive.channels || []) {
    if (!ch || !ch.id || deletedChannelsSet.has(String(ch.id))) continue;
    const chEffectiveCreatedAt = Math.max(
      Number(ch.createdAt || 0),
      Number(mergedRecreatedChannelTimestamps[String(ch.id)] || 0)
    );
    if (
      incomingCleanupCutoff > 0 &&
      (ch.type === 'custom' || ch.type === 'dm') &&
      !incomingChannelIdsSet.has(String(ch.id)) &&
      chEffectiveCreatedAt <= incomingCleanupCutoff
    ) {
      continue;
    }
    channelMap.set(String(ch.id), ch);
  }
  for (const ch of incomingArchive.channels || []) {
    if (!ch || !ch.id || deletedChannelsSet.has(String(ch.id))) continue;
    const chEffectiveCreatedAt = Math.max(
      Number(ch.createdAt || 0),
      Number(mergedRecreatedChannelTimestamps[String(ch.id)] || 0)
    );
    if (
      storedCleanupCutoff > 0 &&
      (ch.type === 'custom' || ch.type === 'dm') &&
      !storedChannelIdsSet.has(String(ch.id)) &&
      chEffectiveCreatedAt <= storedCleanupCutoff
    ) {
      continue;
    }
    const prev = channelMap.get(String(ch.id));
    if (!prev || Number(ch.updatedAt || 0) >= Number(prev.updatedAt || 0)) {
      channelMap.set(String(ch.id), ch);
    }
  }

  const mergedChannels = Array.from(channelMap.values()).sort(
    (a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)
  );

  const deletedSet = new Set<string>([
    ...(Array.isArray(storedArchive.deletedMessageIds)
      ? storedArchive.deletedMessageIds
          .map((id: any) => String(id))
          .filter((id: string) => !(incomingPresent && incomingPresent.messageIds.has(id)))
      : []),
    ...(Array.isArray(incomingArchive.deletedMessageIds)
      ? incomingArchive.deletedMessageIds
          .map((id: any) => String(id))
          .filter(
            (id: string) =>
              !(storedPresent && storedPresent.messageIds.has(id)) &&
              !(options?.restoreMode && incomingPresent && incomingPresent.messageIds.has(id))
          )
      : []),
  ]);

  const allChannelIds = new Set<string>(
    [
      ...Object.keys(storedArchive.messagesByChannel || {}),
      ...Object.keys(incomingArchive.messagesByChannel || {}),
      ...mergedChannels.map((c) => String(c.id)),
    ].filter((cid) => !deletedChannelsSet.has(cid))
  );

  const mergedMessagesByChannel: Record<string, any[]> = {};
  for (const cid of allChannelIds) {
    if (!channelMap.has(cid)) continue;
    const listA = Array.isArray(storedArchive.messagesByChannel?.[cid])
      ? storedArchive.messagesByChannel[cid]
      : [];
    const listB = Array.isArray(incomingArchive.messagesByChannel?.[cid])
      ? incomingArchive.messagesByChannel[cid]
      : [];
    const msgMap = new Map<string, any>();

    for (const m of listA) {
      if (!m || !m.id || deletedSet.has(String(m.id))) continue;
      if (incomingCleanupCutoff > 0 && Number(m.createdAt || 0) <= incomingCleanupCutoff) {
        continue;
      }
      msgMap.set(String(m.id), m);
    }
    for (const m of listB) {
      if (!m || !m.id || deletedSet.has(String(m.id))) continue;
      if (storedCleanupCutoff > 0 && Number(m.createdAt || 0) <= storedCleanupCutoff) {
        continue;
      }
      const prev = msgMap.get(String(m.id));
      if (!prev) {
        msgMap.set(String(m.id), m);
      } else {
        const newer =
          Number(m.updatedAt || m.createdAt || 0) >=
          Number(prev.updatedAt || prev.createdAt || 0)
            ? m
            : prev;
        const mergedSeen = Array.from(
          new Set([
            ...(Array.isArray(prev.seenBy) ? prev.seenBy : []),
            ...(Array.isArray(m.seenBy) ? m.seenBy : []),
          ])
        );
        const mergedSeenTimestamps = {
          ...(prev.seenByTimestamps || {}),
          ...(m.seenByTimestamps || {}),
        };
        const mergedReminders = {
          ...(prev.remindersByUser || {}),
          ...(m.remindersByUser || {}),
        };
        const resolvedImages =
          Array.isArray(newer.images) && newer.images.length > 0
            ? newer.images
            : Array.isArray(prev.images) && prev.images.length > 0
            ? prev.images
            : undefined;
        const resolvedVoiceNote = newer.voiceNote
          ? {
              ...(prev.voiceNote || {}),
              ...newer.voiceNote,
              dataUrl: newer.voiceNote.dataUrl || prev.voiceNote?.dataUrl || '',
            }
          : prev.voiceNote;
        msgMap.set(String(m.id), {
          ...newer,
          images: resolvedImages,
          imageUrl: resolvedImages ? undefined : newer.imageUrl || prev.imageUrl,
          poll: newer.poll || prev.poll,
          voiceNote: resolvedVoiceNote,
          forwardedFrom: newer.forwardedFrom || prev.forwardedFrom,
          referenceTags:
            Array.isArray(newer.referenceTags) && newer.referenceTags.length > 0
              ? newer.referenceTags
              : prev.referenceTags,
          attachmentUrl: newer.attachmentUrl || prev.attachmentUrl,
          attachmentLabel: newer.attachmentLabel || prev.attachmentLabel,
          seenBy: mergedSeen,
          seenByTimestamps: mergedSeenTimestamps,
          remindersByUser: mergedReminders,
        });
      }
    }

    mergedMessagesByChannel[cid] = Array.from(msgMap.values()).sort(
      (a, b) => Number(a.createdAt || 0) - Number(b.createdAt || 0)
    );
  }

  const latestDriveBackup =
    incomingArchive.lastGoogleDriveBackupAt && storedArchive.lastGoogleDriveBackupAt
      ? String(incomingArchive.lastGoogleDriveBackupAt) >
        String(storedArchive.lastGoogleDriveBackupAt)
        ? incomingArchive.lastGoogleDriveBackupAt
        : storedArchive.lastGoogleDriveBackupAt
      : incomingArchive.lastGoogleDriveBackupAt || storedArchive.lastGoogleDriveBackupAt;

  const groupMap = new Map<string, any>();
  for (const g of Array.isArray(storedArchive.teamGroups) ? storedArchive.teamGroups : []) {
    if (g && g.id) groupMap.set(String(g.id), g);
  }
  for (const g of Array.isArray(incomingArchive.teamGroups) ? incomingArchive.teamGroups : []) {
    if (!g || !g.id) continue;
    const prev = groupMap.get(String(g.id));
    if (
      !prev ||
      options?.restoreMode ||
      String(g.updatedAtIso || '') >= String(prev.updatedAtIso || '')
    ) {
      groupMap.set(String(g.id), g);
    }
  }
  const mergedTeamGroups = Array.from(groupMap.values());

  const mergedRollingLimit =
    Number(
      incomingArchive.chatSettings?.rollingCloudLimitPerChannel ||
        incomingArchive.rollingCloudLimitPerChannel ||
        storedArchive.chatSettings?.rollingCloudLimitPerChannel ||
        storedArchive.rollingCloudLimitPerChannel ||
        35
    ) || 35;

  const mergedAuto24h =
    incomingArchive.chatSettings?.autoBackupEvery24h ??
    incomingArchive.autoBackupEvery24h ??
    storedArchive.chatSettings?.autoBackupEvery24h ??
    storedArchive.autoBackupEvery24h ??
    true;

  const mergedChatSettings = {
    includeDepartmentChannels: true,
    includeProjectChannels: true,
    includeGroupChatsAndDms: true,
    defaultAnnouncementOnly: false,
    allowGuestReadByDefault: false,
    ...(storedArchive.chatSettings && typeof storedArchive.chatSettings === 'object'
      ? storedArchive.chatSettings
      : {}),
    ...(incomingArchive.chatSettings && typeof incomingArchive.chatSettings === 'object'
      ? incomingArchive.chatSettings
      : {}),
    rollingCloudLimitPerChannel: mergedRollingLimit,
    autoBackupEvery24h: mergedAuto24h,
  };

  const effectiveCleanedAt =
    mergedCleanedAt && (!mergedRestoredAt || mergedCleanedAt > mergedRestoredAt)
      ? mergedCleanedAt
      : undefined;

  const {
    cleanedAt: _storedClean,
    deletedChannelTimestamps: _storedDelTs,
    recreatedChannelTimestamps: _storedRecTs,
    ...restStored
  } = storedArchive;
  const {
    cleanedAt: _incClean,
    deletedChannelTimestamps: _incDelTs,
    recreatedChannelTimestamps: _incRecTs,
    ...restIncoming
  } = incomingArchive;

  return {
    ...restStored,
    ...restIncoming,
    schemaVersion: '1.0',
    exportedAt:
      options?.restoreMode
        ? new Date(mergedRestoredAt || Date.now()).toISOString()
        : String(incomingArchive.exportedAt || '') > String(storedArchive.exportedAt || '')
        ? incomingArchive.exportedAt
        : storedArchive.exportedAt || new Date().toISOString(),
    rollingCloudLimitPerChannel: mergedRollingLimit,
    lastGoogleDriveBackupAt: latestDriveBackup,
    autoBackupEvery24h: mergedAuto24h,
    ...(mergedRestoredAt ? { restoredAt: mergedRestoredAt } : {}),
    ...(effectiveCleanedAt ? { cleanedAt: effectiveCleanedAt } : {}),
    presenceByUser: {
      ...(storedArchive.presenceByUser || {}),
      ...(incomingArchive.presenceByUser || {}),
    },
    deletedMessageIds: Array.from(deletedSet),
    deletedChannelIds: Array.from(deletedChannelsSet),
    ...(Object.keys(mergedDeletedChannelTimestamps).length > 0
      ? { deletedChannelTimestamps: mergedDeletedChannelTimestamps }
      : {}),
    ...(Object.keys(mergedRecreatedChannelTimestamps).length > 0
      ? { recreatedChannelTimestamps: mergedRecreatedChannelTimestamps }
      : {}),
    teamGroups: mergedTeamGroups,
    chatSettings: mergedChatSettings,
    channels: mergedChannels,
    messagesByChannel: mergedMessagesByChannel,
  };
}

function isChatRelayModuleRecordServer(r: any): boolean {
  return r?.id === 'mod-team-chats-live-relay' || r?.id === 'mod-team-chats-live-relay-v1';
}

function isLightweightChatMediaUrlServer(url: any): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (/^data:/i.test(trimmed)) return false;
  return trimmed.length <= 2048;
}

function buildCompactRelayRecordServer(archive: any): any {
  const limit = Math.max(5, Math.min(100, Number(archive?.rollingCloudLimitPerChannel || 35)));
  const trimmedMessagesByChannel: Record<string, any[]> = {};
  let relayMessagesCount = 0;
  for (const [cid, list] of Object.entries(archive?.messagesByChannel || {})) {
    const arr = Array.isArray(list) ? list : [];
    const pinned = arr.filter((m: any) => m?.pinned);
    const recent = arr.slice(-limit);
    const map = new Map<string, any>();
    for (const m of pinned) if (m?.id) map.set(String(m.id), m);
    for (const m of recent) if (m?.id) map.set(String(m.id), m);
    const finalSlice = Array.from(map.values())
      .sort((a: any, b: any) => Number(a?.createdAt || 0) - Number(b?.createdAt || 0))
      .map((m: any) => {
        const cleanImages =
          Array.isArray(m.images) && m.images.length > 0
            ? m.images.filter((img: any) => isLightweightChatMediaUrlServer(img))
            : undefined;
        const cleanImageUrl =
          cleanImages && cleanImages.length > 0
            ? undefined
            : isLightweightChatMediaUrlServer(m.imageUrl)
            ? m.imageUrl
            : undefined;
        const cleanVoiceNote = m.voiceNote
          ? {
              ...m.voiceNote,
              dataUrl: isLightweightChatMediaUrlServer(m.voiceNote.dataUrl)
                ? m.voiceNote.dataUrl
                : '',
            }
          : undefined;
        return {
          ...m,
          images: cleanImages && cleanImages.length > 0 ? cleanImages : undefined,
          imageUrl: cleanImageUrl,
          voiceNote: cleanVoiceNote,
        };
      });
    trimmedMessagesByChannel[cid] = finalSlice;
    relayMessagesCount += finalSlice.length;
  }
  const effectiveCleanedAt =
    archive?.cleanedAt &&
    (!archive?.restoredAt || Number(archive.cleanedAt) > Number(archive.restoredAt))
      ? archive.cleanedAt
      : undefined;
  const { cleanedAt: _ignoredClean, ...restArchive } = archive || {};
  const relayArchive = {
    ...restArchive,
    ...(effectiveCleanedAt ? { cleanedAt: effectiveCleanedAt } : {}),
    rollingCloudLimitPerChannel: limit,
    messagesByChannel: trimmedMessagesByChannel,
  };
  const details = JSON.stringify(relayArchive);
  const estimatedCloudKb = Math.max(0.1, Math.round((details.length / 1024) * 10) / 10);
  return {
    id: 'mod-team-chats-live-relay',
    projectId: 'global',
    category: 'Team Chats',
    title: `Team Chats Live Relay (${(archive?.channels || []).length} Channels, ${relayMessagesCount} Active Msgs, ${estimatedCloudKb} KB)`,
    subtitle: `Rolling Firestore Relay (Max ${limit} msgs/channel · Full history in Google Drive & Local Backup)`,
    details,
    status: 'inprogress',
    updatedAt: new Date().toISOString().slice(0, 10),
    lastEditedBy: 'Dhinakaran (MASTER-01)',
  };
}

function mergeWorkspaces(
  stored: any | null,
  incoming: any,
  options?: { restoreMode?: boolean; workspaceOnly?: boolean }
): any {
  if (!stored || typeof stored !== 'object') {
    return {
      ...incoming,
      syncedAt: new Date().toISOString(),
    };
  }

  const isRestore = Boolean(options?.restoreMode);
  const storedCleanupRaw = stored.cleanupTimestamps || {};
  const incomingCleanupRaw = incoming.cleanupTimestamps || {};
  const effectiveRestoredAt = isRestore
    ? Math.max(
        Date.now(),
        Number(stored.restoredAt || 0) + 1,
        Number(incoming.restoredAt || 0) + 1
      )
    : Math.max(Number(stored.restoredAt || 0), Number(incoming.restoredAt || 0));

  const sanitizeCleanupTs = (ts: any): number => {
    const num = Number(ts || 0);
    return num > effectiveRestoredAt ? num : 0;
  };

  const storedCleanup = {
    projects: sanitizeCleanupTs(storedCleanupRaw.projects) || undefined,
    media: sanitizeCleanupTs(storedCleanupRaw.media) || undefined,
    tasks: sanitizeCleanupTs(storedCleanupRaw.tasks) || undefined,
    chats: sanitizeCleanupTs(storedCleanupRaw.chats) || undefined,
    auditLogs: Number(storedCleanupRaw.auditLogs || 0) || undefined,
  };
  const incomingCleanup = {
    projects: sanitizeCleanupTs(incomingCleanupRaw.projects) || undefined,
    media: sanitizeCleanupTs(incomingCleanupRaw.media) || undefined,
    tasks: sanitizeCleanupTs(incomingCleanupRaw.tasks) || undefined,
    chats: sanitizeCleanupTs(incomingCleanupRaw.chats) || undefined,
    auditLogs: Number(incomingCleanupRaw.auditLogs || 0) || undefined,
  };

  const mergedCleanupTimestamps = {
    projects: Math.max(Number(storedCleanup.projects || 0), Number(incomingCleanup.projects || 0)) || undefined,
    media: Math.max(Number(storedCleanup.media || 0), Number(incomingCleanup.media || 0)) || undefined,
    tasks: Math.max(Number(storedCleanup.tasks || 0), Number(incomingCleanup.tasks || 0)) || undefined,
    chats: Math.max(Number(storedCleanup.chats || 0), Number(incomingCleanup.chats || 0)) || undefined,
    auditLogs: Math.max(Number(storedCleanup.auditLogs || 0), Number(incomingCleanup.auditLogs || 0)) || undefined,
  };

  // If incoming has a newer projects cleanup timestamp, or stored has a newer projects cleanup timestamp than incoming
  const incomingClearedProjects =
    !isRestore && Number(incomingCleanup.projects || 0) > Number(storedCleanup.projects || 0);
  const storedClearedProjects =
    !isRestore && Number(storedCleanup.projects || 0) > Number(incomingCleanup.projects || 0);
  const incomingClearedMedia =
    !isRestore && Number(incomingCleanup.media || 0) > Number(storedCleanup.media || 0);
  const storedClearedMedia =
    !isRestore && Number(storedCleanup.media || 0) > Number(incomingCleanup.media || 0);

  const storedMap =
    isRestore || incomingClearedProjects
      ? {}
      : stored.screenplaysByProject && typeof stored.screenplaysByProject === 'object'
      ? stored.screenplaysByProject
      : {};
  const incomingMap =
    storedClearedProjects
      ? {}
      : incoming.screenplaysByProject && typeof incoming.screenplaysByProject === 'object'
      ? incoming.screenplaysByProject
      : {};

  const projectIds = new Set<string>([
    ...Object.keys(storedMap),
    ...Object.keys(incomingMap),
  ]);
  const mergedScreenplaysByProject: Record<string, any[]> = {};
  projectIds.forEach((pid) => {
    mergedScreenplaysByProject[pid] = mergeScreenplayArrays(
      storedMap[pid] || [],
      incomingMap[pid] || []
    );
  });

  const deletedProjectIdsSet = new Set<string>(
    isRestore
      ? Array.isArray(incoming.deletedProjectIds)
        ? incoming.deletedProjectIds
            .map((id: any) => String(id || '').trim())
            .filter(Boolean)
        : []
      : [
          ...(incomingClearedProjects
            ? []
            : Array.isArray(stored.deletedProjectIds)
            ? stored.deletedProjectIds
                .map((id: any) => String(id || '').trim())
                .filter(Boolean)
            : []),
          ...(storedClearedProjects
            ? []
            : Array.isArray(incoming.deletedProjectIds)
            ? incoming.deletedProjectIds
                .map((id: any) => String(id || '').trim())
                .filter(Boolean)
            : []),
        ]
  );

  const baseStoredProjects = isRestore || incomingClearedProjects ? [] : stored.projects || [];
  const baseIncomingProjects = storedClearedProjects
    ? []
    : Array.isArray(incoming.projects)
    ? incoming.projects
    : [];

  const mergedProjects = mergeProjectArrays(
    baseStoredProjects,
    baseIncomingProjects,
    deletedProjectIdsSet
  );

  const incomingClearedTasks =
    !isRestore && Number(incomingCleanup.tasks || 0) > Number(storedCleanup.tasks || 0);
  const storedClearedTasks =
    !isRestore && Number(storedCleanup.tasks || 0) > Number(incomingCleanup.tasks || 0);

  const mergedActivityRecorders = mergeActivityArrays(
    isRestore || incomingClearedTasks ? [] : stored.activityRecorders || [],
    storedClearedTasks
      ? []
      : Array.isArray(incoming.activityRecorders)
      ? incoming.activityRecorders
      : []
  );

  const deletedModuleRecordIdsSet = new Set<string>(
    isRestore
      ? Array.isArray(incoming.deletedModuleRecordIds)
        ? incoming.deletedModuleRecordIds
            .map((id: any) => String(id || '').trim())
            .filter(Boolean)
        : []
      : [
          ...(incomingClearedProjects
            ? []
            : Array.isArray(stored.deletedModuleRecordIds)
            ? stored.deletedModuleRecordIds
                .map((id: any) => String(id || '').trim())
                .filter(Boolean)
            : []),
          ...(storedClearedProjects
            ? []
            : Array.isArray(incoming.deletedModuleRecordIds)
            ? incoming.deletedModuleRecordIds
                .map((id: any) => String(id || '').trim())
                .filter(Boolean)
            : []),
        ]
  );

  const resolvedPendingDriveTrashIds =
    incomingClearedProjects || incomingClearedMedia
      ? []
      : Array.isArray(incoming.pendingDriveTrashIds)
      ? Array.from(
          new Set(
            incoming.pendingDriveTrashIds
              .map((id: any) => String(id || '').trim())
              .filter(Boolean)
          )
        )
      : Array.isArray(stored.pendingDriveTrashIds)
      ? stored.pendingDriveTrashIds
      : [];

  const filterStoredModuleRecords = (records: any[]) => {
    let list = Array.isArray(records) ? records : [];
    if (isRestore || incomingClearedProjects) {
      list = list.filter((r: any) => isChatRelayModuleRecordServer(r));
    } else if (incomingClearedMedia) {
      list = list.filter((r: any) => !isMediaLibraryModuleRecordServer(r));
    }
    return list;
  };
  const filterIncomingModuleRecords = (records: any[]) => {
    let list = Array.isArray(records) ? records : [];
    if (options?.workspaceOnly) {
      list = list.filter(
        (r: any) => !isChatRelayModuleRecordServer(r) && r?.category !== 'Team Chats'
      );
    }
    if (storedClearedProjects && !options?.restoreMode) {
      list = list.filter((r: any) => isChatRelayModuleRecordServer(r));
    } else if (storedClearedMedia && !options?.restoreMode) {
      list = list.filter((r: any) => !isMediaLibraryModuleRecordServer(r));
    }
    return list;
  };

  let mergedModuleRecords = mergeModuleRecordArrays(
    filterStoredModuleRecords(stored.moduleRecords || []),
    filterIncomingModuleRecords(incoming.moduleRecords || []),
    deletedModuleRecordIdsSet
  );

  const incomingChatsRestoredAt = Number(incoming.teamChatsArchive?.restoredAt || 0);
  const storedChatsRestoredAt = Number(stored.teamChatsArchive?.restoredAt || 0);
  const incomingChatsCleanedAt = Number(incoming.teamChatsArchive?.cleanedAt || 0);
  const storedChatsCleanedAt = Number(stored.teamChatsArchive?.cleanedAt || 0);

  const effectiveIncomingChatsCleanup = Math.max(
    Number(incomingCleanup.chats || 0),
    incomingChatsCleanedAt
  );
  const effectiveStoredChatsCleanup = Math.max(
    Number(storedCleanup.chats || 0),
    storedChatsCleanedAt
  );

  const isWorkspaceOnly = Boolean(options?.workspaceOnly);

  const incomingChatsRestoreWins =
    !isWorkspaceOnly &&
    (Boolean(options?.restoreMode) ||
      incomingChatsRestoredAt > effectiveStoredChatsCleanup);

  const incomingClearedChats =
    !isWorkspaceOnly &&
    !options?.restoreMode &&
    effectiveIncomingChatsCleanup >
      Math.max(effectiveStoredChatsCleanup, storedChatsRestoredAt);
  const storedClearedChats =
    !isWorkspaceOnly &&
    !incomingChatsRestoreWins &&
    effectiveStoredChatsCleanup >
      Math.max(effectiveIncomingChatsCleanup, incomingChatsRestoredAt);

  const mergedTeamChatsArchive = isWorkspaceOnly
    ? stored.teamChatsArchive
    : incomingClearedChats
    ? incoming.teamChatsArchive
    : storedClearedChats
    ? stored.teamChatsArchive
    : mergeTeamChatArchivesServer(stored.teamChatsArchive, incoming.teamChatsArchive, {
        restoreMode: Boolean(options?.restoreMode),
      });

  if (mergedTeamChatsArchive && Array.isArray(mergedTeamChatsArchive.channels)) {
    mergedModuleRecords = [
      ...mergedModuleRecords.filter((r: any) => !isChatRelayModuleRecordServer(r)),
      buildCompactRelayRecordServer(mergedTeamChatsArchive),
    ];
  }

  if (options?.restoreMode) {
    delete mergedCleanupTimestamps.projects;
    delete mergedCleanupTimestamps.media;
    delete mergedCleanupTimestamps.tasks;
    if (!isWorkspaceOnly) {
      delete mergedCleanupTimestamps.chats;
    } else if (storedCleanupRaw.chats) {
      mergedCleanupTimestamps.chats = Number(storedCleanupRaw.chats);
    }
  } else if (
    mergedTeamChatsArchive &&
    Number(mergedTeamChatsArchive.restoredAt || 0) >
      Math.max(
        Number(mergedCleanupTimestamps.chats || 0),
        Number(mergedTeamChatsArchive.cleanedAt || 0)
      )
  ) {
    delete mergedCleanupTimestamps.chats;
  } else if (
    mergedTeamChatsArchive &&
    Number(mergedTeamChatsArchive.cleanedAt || 0) >
      Number(mergedTeamChatsArchive.restoredAt || 0)
  ) {
    mergedCleanupTimestamps.chats = Math.max(
      Number(mergedCleanupTimestamps.chats || 0),
      Number(mergedTeamChatsArchive.cleanedAt || 0)
    );
  }

  const resolvedTasks = isRestore
    ? Array.isArray(incoming.tasks)
      ? incoming.tasks
      : []
    : incomingClearedTasks
    ? []
    : storedClearedTasks
    ? stored.tasks || []
    : Array.isArray(incoming.tasks)
    ? incoming.tasks
    : stored.tasks || [];

  const resolvedBin = isRestore
    ? Array.isArray(incoming.bin)
      ? incoming.bin
      : []
    : incomingClearedProjects
    ? []
    : storedClearedProjects
    ? stored.bin || []
    : Array.isArray(incoming.bin)
    ? incoming.bin
    : stored.bin || [];

  return {
    ...stored,
    ...incoming,
    projects: mergedProjects,
    screenplaysByProject: mergedScreenplaysByProject,
    tasks: resolvedTasks,
    moduleRecords: mergedModuleRecords,
    deletedProjectIds: Array.from(deletedProjectIdsSet),
    deletedModuleRecordIds: Array.from(deletedModuleRecordIdsSet),
    pendingDriveTrashIds: resolvedPendingDriveTrashIds,
    teamChatsArchive: mergedTeamChatsArchive,
    activityRecorders: mergedActivityRecorders,
    bin: resolvedBin,
    cleanupTimestamps: mergedCleanupTimestamps,
    restoredAt: effectiveRestoredAt || undefined,
    syncedAt: new Date().toISOString(),
  };
}

function readStoredPresence(): any[] {
  try {
    if (fs.existsSync(PRESENCE_STORE_PATH)) {
      const raw = fs.readFileSync(PRESENCE_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const now = Date.now();
        return parsed.filter(
          (p) => p && p.userId && now - Number(p.updatedAt || 0) <= 120_000
        );
      }
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeStoredPresence(list: any[]): void {
  try {
    fs.writeFileSync(PRESENCE_STORE_PATH, JSON.stringify(list, null, 2), 'utf-8');
  } catch {
    // Ignore write errors
  }
}

function readStoredAuditLogs(): any[] {
  try {
    if (fs.existsSync(AUDIT_LOGS_STORE_PATH)) {
      const raw = fs.readFileSync(AUDIT_LOGS_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore read errors
  }
  return [];
}

function writeStoredAuditLogs(logs: any[]): void {
  try {
    fs.writeFileSync(
      AUDIT_LOGS_STORE_PATH,
      JSON.stringify((logs || []).slice(0, 250), null, 2),
      'utf-8'
    );
  } catch {
    // Ignore write errors
  }
}

app.get('/api/workspace', (_req, res) => {
  res.json({
    workspace: readStoredWorkspace(),
    presence: readStoredPresence(),
    auditLogs: readStoredAuditLogs(),
  });
});

app.get('/api/workspace/chats', (_req, res) => {
  const current = readStoredWorkspace();
  res.json({
    teamChatsArchive: current?.teamChatsArchive || null,
  });
});

app.post('/api/workspace/chats', (req, res) => {
  const incomingArchive = req.body?.teamChatsArchive;
  const restoreMode = Boolean(req.body?.restoreMode);
  if (!incomingArchive || !Array.isArray(incomingArchive.channels)) {
    res.status(400).json({ error: 'Invalid teamChatsArchive payload' });
    return;
  }
  const current = readStoredWorkspace() || {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: 'Film Studio Production',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    bin: [],
  };
  const mergedArchive = mergeTeamChatArchivesServer(
    current.teamChatsArchive,
    incomingArchive,
    { restoreMode }
  );
  const nextModuleRecords = [
    ...(Array.isArray(current.moduleRecords) ? current.moduleRecords : []).filter(
      (r: any) => !isChatRelayModuleRecordServer(r)
    ),
    buildCompactRelayRecordServer(mergedArchive),
  ];
  const nextCleanupTimestamps = { ...(current.cleanupTimestamps || {}) };
  if (
    restoreMode ||
    Number(mergedArchive?.restoredAt || 0) >
      Math.max(
        Number(nextCleanupTimestamps.chats || 0),
        Number(mergedArchive?.cleanedAt || 0)
      )
  ) {
    delete nextCleanupTimestamps.chats;
  } else if (
    Number(mergedArchive?.cleanedAt || 0) > Number(mergedArchive?.restoredAt || 0)
  ) {
    nextCleanupTimestamps.chats = Math.max(
      Number(nextCleanupTimestamps.chats || 0),
      Number(mergedArchive.cleanedAt || 0)
    );
  }
  const nextWorkspace = {
    ...current,
    syncedAt: new Date().toISOString(),
    moduleRecords: nextModuleRecords,
    teamChatsArchive: mergedArchive,
    cleanupTimestamps: nextCleanupTimestamps,
  };
  writeStoredWorkspace(nextWorkspace);
  res.json({ ok: true, teamChatsArchive: mergedArchive });
});

app.get('/api/audit-logs', (_req, res) => {
  res.json({ auditLogs: readStoredAuditLogs() });
});

app.post('/api/audit-logs', (req, res) => {
  if (req.body?.clear === true) {
    writeStoredAuditLogs([]);
    res.json({ ok: true, auditLogs: [] });
    return;
  }
  const incomingEntry = req.body?.entry;
  const incomingLogs = req.body?.auditLogs;
  const current = readStoredAuditLogs();
  const byId = new Map<string, any>();
  current.forEach((e) => {
    if (e && e.id) byId.set(String(e.id), e);
  });
  if (Array.isArray(incomingLogs)) {
    incomingLogs.forEach((e) => {
      if (e && e.id) byId.set(String(e.id), e);
    });
  }
  if (incomingEntry && incomingEntry.id) {
    byId.set(String(incomingEntry.id), incomingEntry);
  }
  const merged = Array.from(byId.values())
    .sort((a, b) => Number(b.timestamp || 0) - Number(a.timestamp || 0))
    .slice(0, 250);
  writeStoredAuditLogs(merged);
  res.json({ ok: true, auditLogs: merged });
});

app.get('/api/workspace/presence', (req, res) => {
  const projectId = String(req.query.projectId || '').trim();
  const scriptId = req.query.scriptId ? Number(req.query.scriptId) : null;
  let list = readStoredPresence();
  if (projectId) {
    list = list.filter((p) => p.projectId === projectId);
  }
  if (scriptId !== null && !Number.isNaN(scriptId)) {
    list = list.filter((p) => Number(p.scriptId) === scriptId);
  }
  res.json({ presence: list });
});

app.post('/api/workspace/presence', (req, res) => {
  const incoming = req.body?.presence;
  if (!incoming || !incoming.userId) {
    res.status(400).json({ error: 'Invalid presence payload' });
    return;
  }
  const now = Date.now();
  const cleanUserId = String(incoming.userId).trim().toUpperCase();
  const current = readStoredPresence().filter(
    (p) => String(p.userId).trim().toUpperCase() !== cleanUserId
  );
  if (incoming.lineId === null || req.body?.leave === true) {
    writeStoredPresence(current);
    res.json({ ok: true, presence: current });
    return;
  }
  const entry = {
    ...incoming,
    userId: cleanUserId,
    updatedAt: Number(incoming.updatedAt || now),
  };
  const updated = [entry, ...current].slice(0, 50);
  writeStoredPresence(updated);
  res.json({ ok: true, presence: updated });
});

app.post('/api/workspace', (req, res) => {
  const incoming = req.body?.workspace;
  const restoreMode = Boolean(req.body?.restoreMode);
  const workspaceOnly = Boolean(req.body?.workspaceOnly);
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Invalid workspace payload' });
    return;
  }
  const current = readStoredWorkspace();
  const merged = mergeWorkspaces(current, incoming, { restoreMode, workspaceOnly });
  writeStoredWorkspace(merged);
  res.json({ ok: true, workspace: merged });
});

app.post('/api/workspace/full-cleanup', (req, res) => {
  const target = String(req.body?.target || '').trim().toLowerCase();
  if (!['projects', 'media', 'tasks', 'chats', 'audit-logs', 'all'].includes(target)) {
    res.status(400).json({ error: 'Invalid cleanup target' });
    return;
  }
  const ts = Number(req.body?.timestamp) || Date.now();
  const cleanWorkspacePayload = req.body?.workspace;
  const current = readStoredWorkspace() || {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: 'Film Studio Production',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    deletedModuleRecordIds: [],
    pendingDriveTrashIds: [],
    activityRecorders: [],
    bin: [],
  };

  const cleanProjects = target === 'projects' || target === 'all';
  const cleanMedia = target === 'media' || cleanProjects;
  const cleanTasks = target === 'tasks' || target === 'all';
  const cleanChats = target === 'chats' || target === 'all';
  const cleanAuditLogs = target === 'audit-logs';

  const effectiveChatsCleanupTs = cleanChats
    ? Math.max(
        ts,
        Number(cleanWorkspacePayload?.teamChatsArchive?.cleanedAt || 0),
        Number(current.teamChatsArchive?.restoredAt || 0) + 1,
        Number(current.teamChatsArchive?.cleanedAt || 0) + 1
      )
    : 0;

  const nextCleanupTimestamps = {
    ...(current.cleanupTimestamps || {}),
    ...(cleanProjects ? { projects: ts } : {}),
    ...(cleanMedia ? { media: ts } : {}),
    ...(cleanTasks ? { tasks: ts } : {}),
    ...(cleanChats ? { chats: effectiveChatsCleanupTs } : {}),
    ...(cleanAuditLogs ? { auditLogs: ts } : {}),
  };

  const resolvedTeamChatsArchive = cleanChats
    ? {
        ...(cleanWorkspacePayload?.teamChatsArchive || {
          ...(current.teamChatsArchive || {}),
          messagesByChannel: {},
        }),
        exportedAt: new Date(effectiveChatsCleanupTs).toISOString(),
        cleanedAt: effectiveChatsCleanupTs,
      }
    : cleanWorkspacePayload?.teamChatsArchive ?? current.teamChatsArchive;

  let resolvedModuleRecords: any[];
  if (cleanWorkspacePayload?.moduleRecords) {
    resolvedModuleRecords = cleanWorkspacePayload.moduleRecords;
  } else if (cleanProjects) {
    resolvedModuleRecords = (current.moduleRecords || []).filter(
      (r: any) => isChatRelayModuleRecordServer(r)
    );
  } else if (cleanMedia) {
    resolvedModuleRecords = (current.moduleRecords || []).filter(
      (r: any) => !isMediaLibraryModuleRecordServer(r)
    );
  } else {
    resolvedModuleRecords = current.moduleRecords || [];
  }

  if (cleanChats && resolvedTeamChatsArchive && Array.isArray(resolvedTeamChatsArchive.channels)) {
    resolvedModuleRecords = [
      ...resolvedModuleRecords.filter((r: any) => !isChatRelayModuleRecordServer(r)),
      buildCompactRelayRecordServer(resolvedTeamChatsArchive),
    ];
  }

  const nextWorkspace = {
    ...current,
    ...(cleanWorkspacePayload && typeof cleanWorkspacePayload === 'object'
      ? cleanWorkspacePayload
      : {}),
    projects: cleanProjects ? [] : cleanWorkspacePayload?.projects ?? current.projects ?? [],
    screenplaysByProject: cleanProjects
      ? {}
      : cleanWorkspacePayload?.screenplaysByProject ?? current.screenplaysByProject ?? {},
    bin: cleanProjects ? [] : cleanWorkspacePayload?.bin ?? current.bin ?? [],
    tasks: cleanTasks ? [] : cleanWorkspacePayload?.tasks ?? current.tasks ?? [],
    activityRecorders: cleanTasks
      ? []
      : cleanWorkspacePayload?.activityRecorders ?? current.activityRecorders ?? [],
    moduleRecords: resolvedModuleRecords,
    deletedModuleRecordIds: cleanProjects
      ? []
      : Array.isArray(cleanWorkspacePayload?.deletedModuleRecordIds)
      ? cleanWorkspacePayload.deletedModuleRecordIds
      : current.deletedModuleRecordIds ?? [],
    pendingDriveTrashIds: cleanMedia
      ? []
      : Array.isArray(cleanWorkspacePayload?.pendingDriveTrashIds)
      ? cleanWorkspacePayload.pendingDriveTrashIds
      : current.pendingDriveTrashIds ?? [],
    teamChatsArchive: resolvedTeamChatsArchive,
    cleanupTimestamps: nextCleanupTimestamps,
    syncedAt: new Date(Math.max(ts, effectiveChatsCleanupTs)).toISOString(),
  };

  writeStoredWorkspace(nextWorkspace);

  let vaultPurge = { deletedFiles: 0, freedBytes: 0 };
  if (cleanMedia) {
    vaultPurge = clearServerMediaVault();
  }
  if (cleanProjects) {
    writeStoredPresence([]);
  }
  if (cleanAuditLogs) {
    writeStoredAuditLogs([]);
  }

  res.json({
    ok: true,
    workspace: nextWorkspace,
    cleanupTimestamps: nextCleanupTimestamps,
    vaultPurge,
  });
});

app.post('/api/workspace/project', (req, res) => {
  const project = req.body?.project;
  if (!project || typeof project !== 'object' || !project.id) {
    res.status(400).json({ error: 'Invalid project payload' });
    return;
  }
  const projectId = String(project.id).trim();
  const current = readStoredWorkspace() || {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: 'Film Studio Production',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    deletedProjectIds: [],
    bin: [],
  };
  const nextDeletedProjectIds = Array.isArray(current.deletedProjectIds)
    ? current.deletedProjectIds.filter((id: any) => String(id || '').trim() !== projectId)
    : [];
  const nextBin = Array.isArray(current.bin)
    ? current.bin.filter((item: any) => String(item?.project?.id || '').trim() !== projectId)
    : [];
  const updatedProjects = mergeProjectArrays(
    current.projects || [],
    [project],
    new Set(nextDeletedProjectIds)
  );
  const nextWorkspace = {
    ...current,
    syncedAt: new Date().toISOString(),
    projects: updatedProjects,
    deletedProjectIds: nextDeletedProjectIds,
    bin: nextBin,
  };
  writeStoredWorkspace(nextWorkspace);
  res.json({ ok: true, project, workspace: nextWorkspace });
});

app.delete('/api/workspace/project/:projectId', (req, res) => {
  const projectId = String(req.params.projectId || '').trim();
  if (!projectId) {
    res.status(400).json({ error: 'Invalid projectId' });
    return;
  }
  const current = readStoredWorkspace();
  if (!current) {
    res.json({ ok: true, deletedProjectIds: [projectId] });
    return;
  }
  const nextDeletedProjectIds = Array.from(
    new Set([
      ...(Array.isArray(current.deletedProjectIds)
        ? current.deletedProjectIds.map((id: any) => String(id || '').trim()).filter(Boolean)
        : []),
      projectId,
    ])
  );
  const nextProjects = (Array.isArray(current.projects) ? current.projects : []).filter(
    (p: any) => String(p?.id || '').trim() !== projectId
  );
  const nextWorkspace = {
    ...current,
    syncedAt: new Date().toISOString(),
    projects: nextProjects,
    deletedProjectIds: nextDeletedProjectIds,
  };
  writeStoredWorkspace(nextWorkspace);
  res.json({ ok: true, deletedProjectIds: nextDeletedProjectIds, workspace: nextWorkspace });
});

app.post('/api/workspace/activity-recorder', (req, res) => {
  const item = req.body?.item;
  const items = req.body?.activityRecorders;
  const current = readStoredWorkspace() || {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: 'Film Studio Production',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    activityRecorders: [],
    bin: [],
  };
  let nextRecorders = Array.isArray(current.activityRecorders)
    ? current.activityRecorders
    : [];
  if (Array.isArray(items)) {
    nextRecorders = mergeActivityArrays(nextRecorders, items);
  }
  if (item && typeof item === 'object' && item.id) {
    nextRecorders = mergeActivityArrays(nextRecorders, [item]);
  }
  const nextWorkspace = {
    ...current,
    syncedAt: new Date().toISOString(),
    activityRecorders: nextRecorders,
  };
  writeStoredWorkspace(nextWorkspace);
  res.json({ ok: true, activityRecorders: nextRecorders, workspace: nextWorkspace });
});

app.post('/api/workspace/screenplay', (req, res) => {
  const projectId = String(req.body?.projectId || '').trim();
  const screenplay = req.body?.screenplay;
  if (!projectId || !screenplay || typeof screenplay.id !== 'number') {
    res.status(400).json({ error: 'Invalid screenplay payload' });
    return;
  }

  const current = readStoredWorkspace() || {
    schemaVersion: '1.0',
    syncedAt: new Date().toISOString(),
    studioName: 'Film Studio Production',
    defaultMargin: 'normal',
    draftEdgeShadow: true,
    projects: [],
    screenplaysByProject: {},
    tasks: [],
    moduleRecords: [],
    bin: [],
  };

  const currentProjectScripts: any[] = Array.isArray(
    current.screenplaysByProject?.[projectId]
  )
    ? current.screenplaysByProject[projectId]
    : [];

  const updatedScripts = mergeScreenplayArrays(currentProjectScripts, [screenplay]);
  const nextWorkspace = {
    ...current,
    syncedAt: new Date().toISOString(),
    screenplaysByProject: {
      ...(current.screenplaysByProject || {}),
      [projectId]: updatedScripts,
    },
  };

  writeStoredWorkspace(nextWorkspace);
  res.json({ ok: true, screenplay, workspace: nextWorkspace });
});

app.get('/api/team-users', (_req, res) => {
  res.json({
    users: readStoredUsers(),
    deletedUserIds: readDeletedUsers(),
  });
});

app.post('/api/team-users', (req, res) => {
  const incoming = req.body?.user;
  const incomingList = req.body?.users;
  const healAuthOnly = Boolean(req.body?.healAuthOnly);
  const current = readStoredUsers();
  const deleted = new Set(readDeletedUsers());

  const mergeWithPreservedAuth = (existing: any, nextUser: any) => {
    if (!existing) return nextUser;
    if (healAuthOnly) {
      return {
        ...existing,
        passwordHash: existing.passwordHash || nextUser.passwordHash,
        tempPassword: existing.tempPassword || nextUser.tempPassword,
      };
    }
    return {
      ...nextUser,
      passwordHash: nextUser.passwordHash || existing.passwordHash,
      tempPassword: nextUser.tempPassword || existing.tempPassword,
    };
  };

  if (Array.isArray(incomingList)) {
    const forceOverwrite = Boolean(req.body?.forceOverwrite);
    const map = new Map<string, any>();
    current.forEach((u) => {
      if (u && typeof u.userId === 'string' && !deleted.has(u.userId.toUpperCase())) {
        map.set(u.userId.toUpperCase(), u);
      }
    });
    incomingList.forEach((u) => {
      if (u && typeof u.userId === 'string') {
        const id = u.userId.toUpperCase();
        if (deleted.has(id)) {
          if (!forceOverwrite) return;
          deleted.delete(id);
        }
        const existing = map.get(id);
        if (
          !existing ||
          forceOverwrite ||
          !existing.updatedAtIso ||
          (u.updatedAtIso && String(u.updatedAtIso) >= String(existing.updatedAtIso))
        ) {
          map.set(id, mergeWithPreservedAuth(existing, u));
        } else if (existing && (!existing.passwordHash || !existing.tempPassword)) {
          // Even if incoming timestamp is older, heal missing auth fields on existing server record
          map.set(id, {
            ...existing,
            passwordHash: existing.passwordHash || u.passwordHash,
            tempPassword: existing.tempPassword || u.tempPassword,
          });
        }
      }
    });
    writeDeletedUsers(Array.from(deleted));
    const merged = Array.from(map.values());
    writeStoredUsers(merged);
    res.json({ ok: true, users: merged, deletedUserIds: Array.from(deleted) });
    return;
  }

  if (!incoming || typeof incoming.userId !== 'string') {
    res.status(400).json({ error: 'Invalid user payload' });
    return;
  }
  const targetId = incoming.userId.trim().toUpperCase();
  // If explicitly created or updated by Master, remove from deleted list
  if (deleted.has(targetId)) {
    deleted.delete(targetId);
    writeDeletedUsers(Array.from(deleted));
  }
  const existingRecord = current.find(
    (u) => String(u?.userId || '').toUpperCase() === targetId
  );
  const mergedSingle = mergeWithPreservedAuth(existingRecord, incoming);
  const next = [
    mergedSingle,
    ...current.filter((u) => String(u?.userId || '').toUpperCase() !== targetId),
  ];
  writeStoredUsers(next);
  res.json({ ok: true, users: next, deletedUserIds: Array.from(deleted) });
});

app.delete('/api/team-users/:userId', (req, res) => {
  const targetId = String(req.params.userId || '').trim().toUpperCase();
  const current = readStoredUsers();
  const next = current.filter(
    (u) => String(u?.userId || '').toUpperCase() !== targetId
  );
  writeStoredUsers(next);

  const deleted = new Set(readDeletedUsers());
  deleted.add(targetId);
  writeDeletedUsers(Array.from(deleted));

  res.json({ ok: true, users: next, deletedUserIds: Array.from(deleted) });
});

app.get('/api/team-keys', (_req, res) => {
  res.json({
    keys: readStoredKeys(),
    deletedKeyCodes: readDeletedKeys(),
  });
});

app.post('/api/team-keys', (req, res) => {
  const incomingKey = req.body?.key;
  const incomingKeys = req.body?.keys;
  const current = readStoredKeys();
  const deleted = new Set(readDeletedKeys());

  if (Array.isArray(incomingKeys)) {
    const forceOverwrite = Boolean(req.body?.forceOverwrite);
    const map = new Map<string, any>();
    current.forEach((k) => {
      if (k && typeof k.keyCode === 'string') {
        const code = k.keyCode.trim().toUpperCase();
        if (code && !deleted.has(code)) {
          map.set(code, { ...k, keyCode: code });
        }
      }
    });
    incomingKeys.forEach((k) => {
      if (k && typeof k.keyCode === 'string') {
        const code = k.keyCode.trim().toUpperCase();
        if (!code) return;
        if (deleted.has(code)) {
          if (!forceOverwrite) return;
          deleted.delete(code);
        }
        const existing = map.get(code);
        const incomingTs = String(k.updatedAtIso || k.createdAtIso || '');
        const existingTs = String(existing?.updatedAtIso || existing?.createdAtIso || '');
        if (!existing || forceOverwrite || !existingTs || incomingTs >= existingTs) {
          map.set(code, { ...k, keyCode: code });
        }
      }
    });
    writeDeletedKeys(Array.from(deleted));
    const merged = Array.from(map.values());
    writeStoredKeys(merged);
    res.json({ ok: true, keys: merged, deletedKeyCodes: Array.from(deleted) });
    return;
  }

  if (!incomingKey || typeof incomingKey.keyCode !== 'string') {
    res.status(400).json({ error: 'Invalid key payload' });
    return;
  }
  const targetCode = incomingKey.keyCode.trim().toUpperCase();
  if (deleted.has(targetCode)) {
    deleted.delete(targetCode);
    writeDeletedKeys(Array.from(deleted));
  }
  const normalizedKey = {
    ...incomingKey,
    keyCode: targetCode,
    updatedAtIso: incomingKey.updatedAtIso || new Date().toISOString(),
  };
  const next = [
    normalizedKey,
    ...current.filter((k) => String(k?.keyCode || '').trim().toUpperCase() !== targetCode),
  ];
  writeStoredKeys(next);
  res.json({ ok: true, keys: next, deletedKeyCodes: Array.from(deleted) });
});

app.delete('/api/team-keys/:keyCode', (req, res) => {
  const targetCode = String(req.params.keyCode || '').trim().toUpperCase();
  const current = readStoredKeys();
  const next = current.filter(
    (k) => String(k?.keyCode || '').trim().toUpperCase() !== targetCode
  );
  writeStoredKeys(next);

  const deleted = new Set(readDeletedKeys());
  if (targetCode) {
    deleted.add(targetCode);
  }
  writeDeletedKeys(Array.from(deleted));

  res.json({ ok: true, keys: next, deletedKeyCodes: Array.from(deleted) });
});

/* ── CROSS-DEVICE CUSTOM PERMISSION PRESETS SYNC ── */
app.get('/api/permission-presets', (_req, res) => {
  res.json({
    presets: readStoredPresets(),
    deletedPresetIds: readDeletedPresets(),
  });
});

app.post('/api/permission-presets', (req, res) => {
  const incomingPreset = req.body?.preset;
  const incomingList = req.body?.presets;
  const forceOverwrite = Boolean(req.body?.forceOverwrite);
  const current = readStoredPresets();
  const deleted = new Set(readDeletedPresets());

  if (Array.isArray(incomingList)) {
    const map = new Map<string, any>();
    current.forEach((p) => {
      if (p && typeof p.id === 'string' && !deleted.has(p.id)) {
        map.set(p.id, p);
      }
    });
    incomingList.forEach((p) => {
      if (p && typeof p.id === 'string') {
        if (deleted.has(p.id)) {
          if (!forceOverwrite) return;
          deleted.delete(p.id);
        }
        const existing = map.get(p.id);
        if (
          !existing ||
          forceOverwrite ||
          !existing.updatedAtIso ||
          (p.updatedAtIso && String(p.updatedAtIso) >= String(existing.updatedAtIso))
        ) {
          map.set(p.id, p);
        }
      }
    });
    writeDeletedPresets(Array.from(deleted));
    const merged = Array.from(map.values());
    writeStoredPresets(merged);
    res.json({ ok: true, presets: merged, deletedPresetIds: Array.from(deleted) });
    return;
  }

  if (!incomingPreset || typeof incomingPreset.id !== 'string') {
    res.status(400).json({ error: 'Invalid permission preset payload' });
    return;
  }
  const targetId = incomingPreset.id.trim();
  if (!targetId) {
    res.status(400).json({ error: 'Invalid permission preset id' });
    return;
  }
  if (deleted.has(targetId)) {
    deleted.delete(targetId);
    writeDeletedPresets(Array.from(deleted));
  }
  const stampedPreset = {
    ...incomingPreset,
    id: targetId,
    updatedAtIso: incomingPreset.updatedAtIso || new Date().toISOString(),
  };
  const next = [
    ...current.filter((p) => String(p?.id || '') !== targetId),
    stampedPreset,
  ];
  writeStoredPresets(next);
  res.json({ ok: true, presets: next, deletedPresetIds: Array.from(deleted) });
});

app.delete('/api/permission-presets/:presetId', (req, res) => {
  const targetId = String(req.params.presetId || '').trim();
  if (!targetId) {
    res.status(400).json({ error: 'Invalid permission preset id' });
    return;
  }
  const current = readStoredPresets();
  const next = current.filter((p) => String(p?.id || '') !== targetId);
  writeStoredPresets(next);

  const deleted = new Set(readDeletedPresets());
  deleted.add(targetId);
  writeDeletedPresets(Array.from(deleted));

  res.json({ ok: true, presets: next, deletedPresetIds: Array.from(deleted) });
});

/* ── CROSS-DEVICE MEDIA LIBRARY STAGING VAULT (holds pending files until pushed to Google Drive) ── */
const SAFE_VAULT_KEY_RE = /^[a-zA-Z0-9_-]{4,140}$/;

function isMediaLibraryModuleRecordServer(rec: any): boolean {
  if (!rec || typeof rec !== 'object') return false;
  if (rec.id === 'mod-team-chats-live-relay-v1') return false;
  const cat = String(rec.category || '').toLowerCase();
  if (cat === 'media library' || cat === 'media folder') return true;
  const details = typeof rec.details === 'string' ? rec.details : '';
  return details.includes('PLAN_MEDIA_V1') || details.includes('plan_media_folder_v1');
}

function getServerMediaVaultStats(): { fileCount: number; totalBytes: number } {
  try {
    if (!fs.existsSync(MEDIA_VAULT_DIR)) return { fileCount: 0, totalBytes: 0 };
    const entries = fs.readdirSync(MEDIA_VAULT_DIR);
    let fileCount = 0;
    let totalBytes = 0;
    for (const name of entries) {
      if (!name.endsWith('.bin')) continue;
      const fullPath = path.resolve(MEDIA_VAULT_DIR, name);
      if (!fullPath.startsWith(MEDIA_VAULT_DIR + path.sep)) continue;
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          fileCount += 1;
          totalBytes += stat.size;
        }
      } catch {
        // Ignore individual stat errors
      }
    }
    return { fileCount, totalBytes };
  } catch {
    return { fileCount: 0, totalBytes: 0 };
  }
}

function clearServerMediaVault(): { deletedFiles: number; freedBytes: number } {
  let deletedFiles = 0;
  let freedBytes = 0;
  try {
    if (!fs.existsSync(MEDIA_VAULT_DIR)) return { deletedFiles: 0, freedBytes: 0 };
    const entries = fs.readdirSync(MEDIA_VAULT_DIR);
    for (const name of entries) {
      if (!name.endsWith('.bin') && !name.endsWith('.meta.json')) continue;
      const fullPath = path.resolve(MEDIA_VAULT_DIR, name);
      if (!fullPath.startsWith(MEDIA_VAULT_DIR + path.sep)) continue;
      try {
        const stat = fs.statSync(fullPath);
        if (stat.isFile()) {
          if (name.endsWith('.bin')) {
            deletedFiles += 1;
            freedBytes += stat.size;
          }
          fs.unlinkSync(fullPath);
        }
      } catch {
        // Ignore individual unlink errors
      }
    }
  } catch {
    // Ignore directory errors
  }
  return { deletedFiles, freedBytes };
}

function resolveMediaVaultPaths(rawKey: string): { binPath: string; metaPath: string } | null {
  const key = String(rawKey || '').trim();
  if (!SAFE_VAULT_KEY_RE.test(key)) return null;
  const binPath = path.resolve(MEDIA_VAULT_DIR, `${key}.bin`);
  const metaPath = path.resolve(MEDIA_VAULT_DIR, `${key}.meta.json`);
  if (!binPath.startsWith(MEDIA_VAULT_DIR + path.sep)) return null;
  return { binPath, metaPath };
}

app.get('/api/media-vault/stats', (_req, res) => {
  res.json(getServerMediaVaultStats());
});

app.post('/api/media-vault/check', (req, res) => {
  const rawKeys = Array.isArray(req.body?.keys) ? req.body.keys : [];
  const available: string[] = [];
  const seen = new Set<string>();
  for (const raw of rawKeys.slice(0, 500)) {
    const key = String(raw || '').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const paths = resolveMediaVaultPaths(key);
    if (paths && fs.existsSync(paths.binPath)) {
      available.push(key);
    }
  }
  res.json({ available });
});

app.put(
  '/api/media-vault/:key',
  express.raw({ type: '*/*', limit: '35mb' }),
  (req, res) => {
    const paths = resolveMediaVaultPaths(req.params.key);
    if (!paths) {
      res.status(400).json({ error: 'Invalid media vault key' });
      return;
    }
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.from([]);
    try {
      if (!fs.existsSync(MEDIA_VAULT_DIR)) {
        fs.mkdirSync(MEDIA_VAULT_DIR, { recursive: true });
      }
      fs.writeFileSync(paths.binPath, buf);
      const mimeType = String(req.headers['content-type'] || 'application/octet-stream');
      const rawName = String(req.headers['x-media-file-name'] || '');
      let fileName = 'file';
      try {
        fileName = rawName ? decodeURIComponent(rawName) : 'file';
      } catch {
        fileName = rawName || 'file';
      }
      fs.writeFileSync(
        paths.metaPath,
        JSON.stringify({
          key: req.params.key,
          fileName,
          mimeType,
          size: buf.length,
          savedAtIso: new Date().toISOString(),
        }),
        'utf-8'
      );
      res.json({ ok: true, size: buf.length });
    } catch {
      res.status(500).json({ error: 'Failed to store media staging file' });
    }
  }
);

app.get('/api/media-vault/:key', (req, res) => {
  const paths = resolveMediaVaultPaths(req.params.key);
  if (!paths || !fs.existsSync(paths.binPath)) {
    res.setHeader('X-Media-Vault-Status', 'missing');
    res.status(204).end();
    return;
  }
  try {
    let mimeType = 'application/octet-stream';
    let fileName = 'file';
    if (fs.existsSync(paths.metaPath)) {
      const meta = JSON.parse(fs.readFileSync(paths.metaPath, 'utf-8'));
      if (meta?.mimeType) mimeType = String(meta.mimeType);
      if (meta?.fileName) fileName = String(meta.fileName);
    }
    res.setHeader('Content-Type', mimeType);
    res.setHeader('X-Media-File-Name', encodeURIComponent(fileName));
    res.sendFile(paths.binPath);
  } catch {
    res.status(500).json({ error: 'Failed to read media staging file' });
  }
});

app.delete('/api/media-vault/:key', (req, res) => {
  const paths = resolveMediaVaultPaths(req.params.key);
  if (!paths) {
    res.status(400).json({ error: 'Invalid media vault key' });
    return;
  }
  try {
    if (fs.existsSync(paths.binPath)) fs.unlinkSync(paths.binPath);
    if (fs.existsSync(paths.metaPath)) fs.unlinkSync(paths.metaPath);
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to delete media staging file' });
  }
});

async function startServer() {
  const isProd =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.argv[1] && process.argv[1].endsWith('server.js'));

  const httpServer = http.createServer(app);
  let viteInstance: { close: () => Promise<void> } | null = null;

  if (!isProd) {
    process.env.DISABLE_HMR = 'true';
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Never bind standalone WebSocket port 24678 in AI Studio middleware mode
        ws: false,
        hmr: false,
        watch: null,
      },
      appType: 'spa',
    });
    viteInstance = vite;
    app.use(vite.middlewares);
  } else {
    // Serve static production assets from dist/ without any Host header restrictions
    app.use(express.static(distDir));

    // SPA fallback to index.html for all routes
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    try {
      await viteInstance?.close();
    } catch {
      // Ignore vite close errors
    }
    httpServer.close(() => {
      process.exit(0);
    });
    // Force exit if connections hang during shutdown
    setTimeout(() => process.exit(0), 1500).unref();
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  const MAX_LISTEN_RETRIES = 10;
  let attempt = 0;

  httpServer.on('error', (err: NodeJS.ErrnoException) => {
    if (err.code === 'EADDRINUSE' && attempt < MAX_LISTEN_RETRIES && !shuttingDown) {
      attempt += 1;
      console.warn(
        `Port ${PORT} is busy (attempt ${attempt}/${MAX_LISTEN_RETRIES}); retrying in 500ms...`
      );
      setTimeout(() => {
        if (!shuttingDown) {
          httpServer.listen(PORT, '0.0.0.0');
        }
      }, 500);
      return;
    }
    if (err.code === 'EADDRINUSE') {
      console.error(
        `Port ${PORT} is still in use after ${MAX_LISTEN_RETRIES} retries. Exiting cleanly.`
      );
      process.exit(0);
    }
    console.error('Server error:', err);
    process.exit(1);
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Film Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
