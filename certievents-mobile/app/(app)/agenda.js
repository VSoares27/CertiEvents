import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  RefreshControl,
  Image,
  TextInput,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fetchEvents } from '../../src/services/api';
import { useAuth } from '../../src/contexts/AuthContext';
import { API_BASE_URL } from '../../src/constants/api';
import { BottomNav } from '../../src/components/BottomNav';

const C = {
  bg: '#080B14',
  card: '#0F1322',
  cardBorder: 'rgba(255,255,255,0.06)',
  thumbBg: '#E5E7EB',
  arrowBg: '#1C2238',
  primary: '#6366F1',
  accent: '#A78BFA',
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  approved: '#10B981',
  rejected: '#EF4444',
};

const FALLBACK_THUMBS = [
  'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=400&q=80',
  'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=400&q=80',
  'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=400&q=80',
  'https://images.unsplash.com/photo-1531482615713-2afd69097998?w=400&q=80',
];

function getImageUrl(imageUrl, fallback) {
  if (!imageUrl) return fallback;
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }
  return `${API_BASE_URL}/uploads/${imageUrl}`;
}

function formatCompactDate(dateString) {
  if (!dateString) return '';
  const d = new Date(dateString);
  const day = String(d.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  const month = months[d.getMonth()];
  const hour = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${day} ${month} · ${hour}:${min}`;
}

function computeStatus(ev) {
  if (ev.status === 'finished') return 'finished';
  const now = new Date();
  const start = ev.date ? new Date(ev.date) : null;
  if (!start) return ev.status || 'upcoming';
  const end = ev.endDate
    ? new Date(ev.endDate)
    : new Date(start.getTime() + 2 * 60 * 60 * 1000);
  if (now >= start && now <= end) return 'ongoing';
  if (now > end) return 'finished';
  return 'upcoming';
}

export default function AgendaScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const isAdmin = user?.role === 'admin';
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState(isAdmin ? 'available' : 'upcoming');
  const [search, setSearch] = useState('');

  const loadEvents = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const data = await fetchEvents();
      setEvents(Array.isArray(data) ? data : []);
    } catch {
      // Silencioso para manter UX fluida
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEvents();
    }, [loadEvents]),
  );

  const filtered = events.filter((ev) => {
    const status = computeStatus(ev);
    if (filter === 'upcoming' || filter === 'available') {
      if (status === 'finished') return false;
    } else if (filter === 'finished') {
      if (status !== 'finished') return false;
    } else if (filter === 'created') {
      const userFirst = user?.fullName?.split(' ')[0]?.toLowerCase();
      const matchesOrg =
        (ev.organizerId && user?.sub && String(ev.organizerId) === String(user.sub)) ||
        (userFirst && ev.organizerName?.toLowerCase().includes(userFirst));
      if (ev.organizerId && user?.sub && !matchesOrg) return false;
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        ev.name?.toLowerCase().includes(q) ||
        ev.location?.toLowerCase().includes(q) ||
        ev.organizerName?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const filterOptions = isAdmin
    ? [
        { key: 'available', label: 'Disponíveis' },
        { key: 'enrolled', label: 'Inscrito' },
        { key: 'created', label: 'Criados' },
      ]
    : [
        { key: 'upcoming', label: 'Próximos' },
        { key: 'all', label: 'Todos' },
        { key: 'finished', label: 'Encerrados' },
      ];

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={styles.title}>
            Agenda de <Text style={styles.titleAccent}>Eventos</Text>
          </Text>
          <Text style={styles.subtitle}>
            {isAdmin ? 'Gerencie ou crie novos eventos.' : 'Confira a programação completa.'}
          </Text>
        </View>
        {isAdmin && (
          <TouchableOpacity
            style={styles.newEventBtn}
            activeOpacity={0.85}
            onPress={() => router.push('/(app)/create-event')}
          >
            <Ionicons name="add" size={16} color="#FFF" />
            <Text style={styles.newEventBtnText}>Novo Evento</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Busca */}
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={16} color={C.textMuted} />
        <TextInput
          style={styles.searchInput}
          placeholder="Buscar por evento, local ou organizador..."
          placeholderTextColor={C.textMuted}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={16} color={C.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filtros */}
      <View style={styles.filterRow}>
        {filterOptions.map((f) => {
          const active = filter === f.key;
          return (
            <TouchableOpacity
              key={f.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilter(f.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.list, { paddingBottom: Math.max(insets.bottom, 16) + 24 }]}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadEvents(true)}
              tintColor={C.primary}
              colors={[C.primary]}
            />
          }
        >
          {filtered.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="calendar-outline" size={44} color={C.textMuted} />
              <Text style={styles.emptyText}>Nenhum evento encontrado.</Text>
            </View>
          ) : (
            filtered.map((ev, index) => {
              const thumb = getImageUrl(
                ev.imageUrl,
                FALLBACK_THUMBS[index % FALLBACK_THUMBS.length],
              );
              const isPresencial = (ev.type || 'presencial') === 'presencial';
              const hasLimit = isPresencial && typeof ev.maxParticipants === 'number' && ev.maxParticipants > 0;
              const isFull = hasLimit && (ev.participantsCount ?? 0) >= ev.maxParticipants;

              return (
                <TouchableOpacity
                  key={ev._id}
                  style={styles.card}
                  activeOpacity={0.82}
                  onPress={() => router.push(`/(app)/event/${ev._id}`)}
                >
                  <Image source={{ uri: thumb }} style={styles.thumb} />

                  <View style={styles.infoCol}>
                    <View style={styles.badgeRow}>
                      <View style={styles.typeBadge}>
                        <Text style={styles.typeBadgeText}>
                          {isPresencial ? 'PRESENCIAL' : 'ONLINE'}
                        </Text>
                      </View>
                      {hasLimit && (
                        <Text style={[styles.vagasText, isFull && { color: C.rejected }]}>
                          {isFull ? 'Lotado' : `${ev.participantsCount ?? 0}/${ev.maxParticipants} vagas`}
                        </Text>
                      )}
                    </View>

                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {ev.name}
                    </Text>

                    <View style={styles.metaRow}>
                      <Ionicons name="calendar-outline" size={12} color={C.textSecondary} />
                      <Text style={styles.metaText} numberOfLines={1}>
                        {formatCompactDate(ev.date)}
                      </Text>
                    </View>

                    {ev.location ? (
                      <View style={styles.metaRow}>
                        <Ionicons name="location-outline" size={12} color={C.textSecondary} />
                        <Text style={styles.metaText} numberOfLines={1}>
                          {ev.location}
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.arrowBtn}>
                    <Ionicons name="arrow-forward" size={16} color={C.text} />
                  </View>
                </TouchableOpacity>
              );
            })
          )}
        </ScrollView>
      )}

      <BottomNav active="agenda" isAdmin={user?.role === 'admin'} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    gap: 10,
  },
  newEventBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: C.primary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
  },
  newEventBtnText: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
  title: {
    color: C.text,
    fontSize: 22,
    fontWeight: '800',
  },
  titleAccent: {
    color: C.primary,
  },
  subtitle: {
    color: C.textSecondary,
    fontSize: 13,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 18,
    marginTop: 4,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: C.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  searchInput: {
    flex: 1,
    color: C.text,
    fontSize: 13,
    padding: 0,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 18,
    marginBottom: 12,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.cardBorder,
  },
  filterPillActive: {
    backgroundColor: 'rgba(99,102,241,0.18)',
    borderColor: C.primary,
  },
  filterText: {
    color: C.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  filterTextActive: {
    color: C.text,
  },
  list: {
    paddingHorizontal: 18,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 10,
    gap: 12,
  },
  thumb: {
    width: 96,
    height: 88,
    borderRadius: 12,
    backgroundColor: C.thumbBg,
  },
  infoCol: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(99,102,241,0.16)',
  },
  typeBadgeText: {
    color: C.accent,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
  },
  vagasText: {
    color: C.approved,
    fontSize: 10,
    fontWeight: '600',
  },
  cardTitle: {
    color: C.text,
    fontSize: 14,
    fontWeight: '700',
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  metaText: {
    color: C.textSecondary,
    fontSize: 11,
    flex: 1,
  },
  arrowBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.arrowBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  emptyText: {
    color: C.textMuted,
    fontSize: 14,
  },
});
