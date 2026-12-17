const WEB_EVENTS_KEY = 'certievents_offline_events';
const WEB_QUEUE_KEY = 'certievents_offline_queue';

// ── Cache de Eventos (Web via localStorage) ───────────────────

export async function cacheEvents(events) {
  if (!Array.isArray(events)) return;
  try {
    localStorage.setItem(WEB_EVENTS_KEY, JSON.stringify(events));
  } catch {
    // Ignora erro de storage na web
  }
}

export async function getCachedEvents() {
  try {
    const raw = localStorage.getItem(WEB_EVENTS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function getCachedEventById(eventId) {
  if (!eventId) return null;
  const all = await getCachedEvents();
  return all.find((e) => String(e._id) === String(eventId)) || null;
}

// ── Fila de Participações Offline (Web via localStorage) ───────

export async function queueParticipation(eventId, userId = '') {
  if (!eventId) return;
  const now = Date.now();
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
}

export async function getPendingParticipations() {
  try {
    const raw = localStorage.getItem(WEB_QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export async function isParticipationQueued(eventId) {
  if (!eventId) return false;
  const list = await getPendingParticipations();
  return list.some((item) => item.eventId === String(eventId));
}

export async function removePendingParticipation(eventId) {
  if (!eventId) return;
  try {
    const list = await getPendingParticipations();
    const filtered = list.filter((item) => item.eventId !== String(eventId));
    localStorage.setItem(WEB_QUEUE_KEY, JSON.stringify(filtered));
  } catch {
    // Ignora
  }
}
