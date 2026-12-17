import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';

const DB_NAME = 'certievents.db';
const WEB_EVENTS_KEY = 'certievents_offline_events';
const WEB_QUEUE_KEY = 'certievents_offline_queue';

let dbPromise = null;

async function getDb() {
  if (Platform.OS === 'web') return null;
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        CREATE TABLE IF NOT EXISTS cached_events (
          id TEXT PRIMARY KEY NOT NULL,
          data TEXT NOT NULL,
          updatedAt INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS pending_participations (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          eventId TEXT NOT NULL UNIQUE,
          userId TEXT,
          status TEXT NOT NULL DEFAULT 'pending_sync',
          createdAt INTEGER NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

// ── Cache de Eventos ──────────────────────────────────────────

export async function cacheEvents(events) {
  if (!Array.isArray(events)) return;
  const now = Date.now();

  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(WEB_EVENTS_KEY, JSON.stringify(events));
    } catch {
      // Ignora erro de storage na web
    }
    return;
  }

  const db = await getDb();
  if (!db) return;

  await db.withTransactionAsync(async () => {
    for (const ev of events) {
      if (!ev?._id) continue;
      await db.runAsync(
        'INSERT OR REPLACE INTO cached_events (id, data, updatedAt) VALUES (?, ?, ?)',
        [String(ev._id), JSON.stringify(ev), now],
      );
    }
  });
}

export async function getCachedEvents() {
  if (Platform.OS === 'web') {
    try {
      const raw = localStorage.getItem(WEB_EVENTS_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  const db = await getDb();
  if (!db) return [];

  const rows = await db.getAllAsync('SELECT data FROM cached_events');
  const parsed = [];
  for (const row of rows) {
    try {
      parsed.push(JSON.parse(row.data));
    } catch {
      // Ignora registro corrompido
    }
  }
  parsed.sort((a, b) => new Date(a.date || 0) - new Date(b.date || 0));
  return parsed;
}

export async function getCachedEventById(eventId) {
  if (!eventId) return null;

  if (Platform.OS === 'web') {
    const all = await getCachedEvents();
    return all.find((e) => String(e._id) === String(eventId)) || null;
  }

  const db = await getDb();
  if (!db) return null;

  const row = await db.getFirstAsync(
    'SELECT data FROM cached_events WHERE id = ?',
    [String(eventId)],
  );
  if (!row?.data) return null;
  try {
    return JSON.parse(row.data);
  } catch {
    return null;
  }
}

// ── Fila de Participações Offline ─────────────────────────────

export async function queueParticipation(eventId, userId = '') {
  if (!eventId) return;
  const now = Date.now();

  if (Platform.OS === 'web') {
    try {
      const raw = localStorage.getItem(WEB_QUEUE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      if (!list.some((item) => item.eventId === String(eventId))) {
        list.push({
          eventId: String(eventId),
          userId: String(userId || ''),
          status: 'pending_sync',
          createdAt: now,
        });
        localStorage.setItem(WEB_QUEUE_KEY, JSON.stringify(list));
      }
    } catch {
      // Ignora
    }
    return;
  }

  const db = await getDb();
  if (!db) return;

  await db.runAsync(
    'INSERT OR IGNORE INTO pending_participations (eventId, userId, status, createdAt) VALUES (?, ?, ?, ?)',
    [String(eventId), String(userId || ''), 'pending_sync', now],
  );
}

export async function getPendingParticipations() {
  if (Platform.OS === 'web') {
    try {
      const raw = localStorage.getItem(WEB_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  const db = await getDb();
  if (!db) return [];

  return db.getAllAsync(
    'SELECT id, eventId, userId, status, createdAt FROM pending_participations ORDER BY createdAt ASC',
  );
}

export async function isParticipationQueued(eventId) {
  if (!eventId) return false;

  if (Platform.OS === 'web') {
    const list = await getPendingParticipations();
    return list.some((item) => item.eventId === String(eventId));
  }

  const db = await getDb();
  if (!db) return false;

  const row = await db.getFirstAsync(
    'SELECT id FROM pending_participations WHERE eventId = ?',
    [String(eventId)],
  );
  return !!row;
}

export async function removePendingParticipation(eventId) {
  if (!eventId) return;

  if (Platform.OS === 'web') {
    try {
      const list = await getPendingParticipations();
      const filtered = list.filter((item) => item.eventId !== String(eventId));
      localStorage.setItem(WEB_QUEUE_KEY, JSON.stringify(filtered));
    } catch {
      // Ignora
    }
    return;
  }

  const db = await getDb();
  if (!db) return;

  await db.runAsync(
    'DELETE FROM pending_participations WHERE eventId = ?',
    [String(eventId)],
  );
}
