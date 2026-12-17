import NetInfo from '@react-native-community/netinfo';
import { API_BASE_URL } from '../constants/api';
import {
  getPendingParticipations,
  removePendingParticipation,
} from './offlineDb';

let syncInProgress = false;

export async function isDeviceOnline() {
  try {
    const state = await NetInfo.fetch();
    return Boolean(state.isConnected && state.isInternetReachable !== false);
  } catch {
    return true;
  }
}

export async function syncPendingParticipations(getToken) {
  if (syncInProgress) {
    return { syncedCount: 0, failedCount: 0 };
  }

  syncInProgress = true;
  let syncedCount = 0;
  let failedCount = 0;

  try {
    const online = await isDeviceOnline();
    if (!online) {
      return { syncedCount: 0, failedCount: 0 };
    }

    const pending = await getPendingParticipations();
    if (!pending.length) {
      return { syncedCount: 0, failedCount: 0 };
    }

    const token = await getToken?.();
    if (!token) {
      return { syncedCount: 0, failedCount: pending.length };
    }

    for (const item of pending) {
      try {
        const res = await fetch(`${API_BASE_URL}/events/${item.eventId}/participate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'bypass-tunnel-reminder': 'true',
            Authorization: `Bearer ${token}`,
          },
        });

        if (res.ok) {
          await removePendingParticipation(item.eventId);
          syncedCount += 1;
        } else if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
          // Erro de regra de negócio (ex: lotado, evento inválido) — remove da fila
          await removePendingParticipation(item.eventId);
          failedCount += 1;
        } else {
          // Erro temporário de servidor — mantém na fila para próxima tentativa
          failedCount += 1;
        }
      } catch {
        // Sem rede / timeout — mantém na fila SQLite
        failedCount += 1;
      }
    }
  } finally {
    syncInProgress = false;
  }

  return { syncedCount, failedCount };
}
