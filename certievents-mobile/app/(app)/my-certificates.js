import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { useAuth } from '../../src/contexts/AuthContext';
import { API_BASE_URL } from '../../src/constants/api';
import { AppLogo } from '../../src/components/AppLogo';
import { BottomNav } from '../../src/components/BottomNav';

const C = {
  bg: '#08070D',
  surface: '#0F0E17',
  navBg: '#0B0A12',
  card: '#13111F',
  cardBorder: '#1F1D2E',
  primary: '#7C5FE6',
  accent: '#A78BFA',
  gradientStart: '#8B5CF6',
  gradientEnd: '#6366F1',
  text: '#FFFFFF',
  textSecondary: '#A0A0B0',
  textMuted: '#6B6B7B',
};

function formatCertDate(dateString) {
  if (!dateString) return '—';
  const date = new Date(dateString);
  const day = String(date.getDate()).padStart(2, '0');
  const months = ['JAN', 'FEV', 'MAR', 'ABR', 'MAI', 'JUN', 'JUL', 'AGO', 'SET', 'OUT', 'NOV', 'DEZ'];
  return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

export default function MyCertificatesScreen() {
  const router = useRouter();
  const { getToken, user } = useAuth();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [certificates, setCertificates] = useState([]);
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const loadCertificates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) { setError('Você precisa estar autenticado.'); return; }
      const res = await fetch(`${API_BASE_URL}/certificates/user`, {
        headers: { 'Authorization': 'Bearer ' + token, 'bypass-tunnel-reminder': 'true' },
      });
      if (!res.ok) { setError('Não foi possível carregar seus certificados.'); return; }
      const data = await res.json();
      setCertificates(Array.isArray(data) ? data : []);
    } catch {
      setError('Erro ao conectar ao servidor.');
    } finally {
      setLoading(false);
    }
  }, [getToken]);

  useEffect(() => { loadCertificates(); }, [loadCertificates]);

  const totalScore = certificates.length * 20;
  const totalPages = Math.ceil(certificates.length / PAGE_SIZE);
  const paginated = certificates.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const goFirst = () => setPage(1);
  const goPrev = () => setPage((p) => Math.max(1, p - 1));
  const goNext = () => setPage((p) => Math.min(totalPages, p + 1));
  const goLast = () => setPage(totalPages);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>

      {/* ── Header igual à home ── */}
      <View style={styles.header}>
        <AppLogo size={30} textSize={16} tagline="MEUS CERTIFICADOS" />
      </View>

      {loading ? (
        <View style={styles.centered}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      ) : error ? (
        <View style={styles.centered}>
          <Text style={styles.errorText}>{error}</Text>
          <TouchableOpacity style={styles.retryBtnWrapper} onPress={loadCertificates}>
            <LinearGradient colors={[C.gradientStart, C.gradientEnd]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={styles.retryGradient}>
              <Text style={styles.retryText}>Tentar novamente</Text>
            </LinearGradient>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { paddingBottom: 80 + insets.bottom }]}
        >
          {/* Score */}
          <LinearGradient
            colors={[C.gradientStart, C.gradientEnd]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
            style={styles.scoreCard}
          >
            <Text style={styles.scoreValue}>{totalScore} pts</Text>
            <Text style={styles.scoreLabel}>{certificates.length} certificado(s) conquistado(s)</Text>
          </LinearGradient>

          {/* Lista */}
          {certificates.length === 0 ? (
            <View style={styles.emptyBox}>
              <Ionicons name="ribbon-outline" size={48} color={C.textMuted} />
              <Text style={styles.emptyText}>Nenhum certificado ainda.</Text>
              <Text style={styles.emptySubText}>Participe de eventos para conquistar certificados!</Text>
            </View>
          ) : (
            <>
              {paginated.map((cert) => {
                const eventId = cert.eventId?._id || cert.eventId;
                const eventName = cert.eventId?.name || 'Evento';
                const certDate = cert.readyAt || cert.eventId?.date;
                return (
                  <TouchableOpacity
                    key={cert._id}
                    style={styles.certCard}
                    activeOpacity={0.85}
                    onPress={() => router.push(`/(app)/event/${eventId}`)}
                  >
                    {/* Área superior visual do certificado */}
                    <LinearGradient
                      colors={['#E5E7EB', '#CBD5E1']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.certPreviewArea}
                    >
                      <View style={styles.certPreviewBadge}>
                        <Ionicons name="ribbon" size={26} color={C.primary} />
                      </View>
                      <Text style={styles.certPreviewLabel}>CERTIFICADO DIGITAL</Text>
                      <Text style={styles.certPreviewEvent} numberOfLines={2}>
                        {eventName}
                      </Text>
                      <View style={styles.scoreBadge}>
                        <Text style={styles.scoreBadgeText}>+20 pts</Text>
                      </View>
                    </LinearGradient>

                    {/* Barra inferior escura com informações */}
                    <View style={styles.certFooterBox}>
                      <View style={{ flex: 1, gap: 2 }}>
                        <Text style={styles.certEventName} numberOfLines={1}>
                          {eventName}
                        </Text>
                        <Text style={styles.certDate}>{formatCertDate(certDate)} · Emitido</Text>
                      </View>
                      <View style={styles.viewEventBtn}>
                        <LinearGradient
                          colors={[C.gradientStart, C.gradientEnd]}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 0 }}
                          style={styles.viewEventGradient}
                        >
                          <Ionicons name="arrow-forward" size={14} color="#FFF" />
                        </LinearGradient>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}

              {/* ── Paginação ── */}
              {totalPages > 1 && (
                <View style={styles.pagination}>
                  {/* << */}
                  <TouchableOpacity style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]} onPress={goFirst} disabled={page === 1}>
                    <Ionicons name="play-skip-back" size={12} color={page === 1 ? C.textMuted : C.primary} />
                  </TouchableOpacity>
                  {/* < */}
                  <TouchableOpacity style={[styles.pageBtn, page === 1 && styles.pageBtnDisabled]} onPress={goPrev} disabled={page === 1}>
                    <Ionicons name="chevron-back" size={14} color={page === 1 ? C.textMuted : C.primary} />
                  </TouchableOpacity>

                  {/* Números */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1)
                    .filter((p) => p === 1 || p === totalPages || Math.abs(p - page) <= 1)
                    .reduce((acc, p, idx, arr) => {
                      if (idx > 0 && p - arr[idx - 1] > 1) acc.push('...');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, idx) =>
                      p === '...' ? (
                        <Text key={`ellipsis-${idx}`} style={styles.pageEllipsis}>…</Text>
                      ) : (
                        <TouchableOpacity
                          key={p}
                          style={[styles.pageBtn, p === page && styles.pageBtnActive]}
                          onPress={() => setPage(p)}
                        >
                          <Text style={[styles.pageBtnText, p === page && styles.pageBtnTextActive]}>{p}</Text>
                        </TouchableOpacity>
                      )
                    )}

                  {/* > */}
                  <TouchableOpacity style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]} onPress={goNext} disabled={page === totalPages}>
                    <Ionicons name="chevron-forward" size={14} color={page === totalPages ? C.textMuted : C.primary} />
                  </TouchableOpacity>
                  {/* >> */}
                  <TouchableOpacity style={[styles.pageBtn, page === totalPages && styles.pageBtnDisabled]} onPress={goLast} disabled={page === totalPages}>
                    <Ionicons name="play-skip-forward" size={12} color={page === totalPages ? C.textMuted : C.primary} />
                  </TouchableOpacity>
                </View>
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* ── Bottom Nav ── */}
      <BottomNav active="certificates" isAdmin={user?.role === 'admin'} />

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },

  // Header igual à home
  header: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: C.cardBorder,
  },

  centered: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: 16, padding: 24 },
  errorText: { color: '#F87171', fontSize: 14, textAlign: 'center' },
  retryBtnWrapper: { borderRadius: 20, overflow: 'hidden' },
  retryGradient: { paddingVertical: 10, paddingHorizontal: 24 },
  retryText: { color: '#FFF', fontSize: 13, fontWeight: '700' },

  scroll: { padding: 20, gap: 14 },

  scoreCard: {
    borderRadius: 16, padding: 24, alignItems: 'center', gap: 6, marginBottom: 6,
  },
  scoreValue: { color: '#FFF', fontSize: 42, fontWeight: '900', letterSpacing: -1 },
  scoreLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 13, fontWeight: '600' },

  emptyBox: { alignItems: 'center', paddingVertical: 48, gap: 10 },
  emptyText: { color: C.textSecondary, fontSize: 16, fontWeight: '700' },
  emptySubText: { color: C.textMuted, fontSize: 12, textAlign: 'center', lineHeight: 18 },

  certCard: {
    backgroundColor: '#0F1322',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  certPreviewArea: {
    height: 150,
    padding: 16,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
    position: 'relative',
  },
  certPreviewBadge: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(124,95,230,0.14)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  certPreviewLabel: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  certPreviewEvent: {
    color: '#0F172A',
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
    paddingHorizontal: 12,
  },
  certFooterBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  certEventName: { color: C.text, fontSize: 14, fontWeight: '700' },
  scoreBadge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: 'rgba(99,102,241,0.18)',
    borderWidth: 1,
    borderColor: C.primary,
    borderRadius: 12,
    paddingVertical: 3,
    paddingHorizontal: 10,
  },
  scoreBadgeText: { color: '#4338CA', fontSize: 11, fontWeight: '700' },
  certDate: { color: C.textSecondary, fontSize: 12 },

  // Botão Ver Evento
  viewEventBtn: { borderRadius: 10, overflow: 'hidden' },
  viewEventGradient: {
    width: 34,
    height: 34,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
  },

  // ── Paginação ──
  pagination: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 4, paddingTop: 8, paddingBottom: 4,
  },
  pageBtn: {
    minWidth: 32, height: 32, borderRadius: 8,
    backgroundColor: C.card, borderWidth: 1, borderColor: C.cardBorder,
    justifyContent: 'center', alignItems: 'center', paddingHorizontal: 6,
  },
  pageBtnActive: {
    backgroundColor: C.primary, borderColor: C.primary,
  },
  pageBtnDisabled: { opacity: 0.35 },
  pageBtnText: { color: C.textSecondary, fontSize: 13, fontWeight: '600' },
  pageBtnTextActive: { color: '#FFF', fontWeight: '800' },
  pageEllipsis: { color: C.textMuted, fontSize: 13, paddingHorizontal: 2 },

  // Bottom Nav
  bottomNav: {
    backgroundColor: C.navBg,
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    shadowColor: '#000', shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 12,
    paddingTop: 8, alignItems: 'center',
  },
  navItem: { alignItems: 'center', gap: 3, paddingVertical: 4 },
  navLabel: { color: C.primary, fontSize: 9, fontWeight: '700', letterSpacing: 0.3 },
});
