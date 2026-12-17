import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../../src/contexts/AuthContext';
import { API_BASE_URL } from '../../../src/constants/api';
import { previewCertificate } from '../../../src/services/api';
import { Colors } from '../../../src/constants/colors';

const TEMPLATES = [
  {
    id: 'moderno',
    name: 'Moderno',
    badge: 'Padrão',
    desc: 'Dark theme elegante, bordas douradas e gradiente roxo.',
    icon: 'sparkles',
    color: '#8B5CF6',
  },
  {
    id: 'classico',
    name: 'Clássico',
    badge: 'Acadêmico',
    desc: 'Estilo diploma tradicional com moldura dupla e marfim.',
    icon: 'ribbon',
    color: '#B8860B',
  },
  {
    id: 'minimalista',
    name: 'Minimalista',
    badge: 'Clean',
    desc: 'Fundo branco puro, tipografia limpa e econômico.',
    icon: 'document-text',
    color: '#0EA5E9',
  },
  {
    id: 'custom',
    name: 'Personalizado',
    badge: 'Custom',
    desc: 'Ajuste livre de cores, temas, títulos e textos.',
    icon: 'color-palette',
    color: '#EC4899',
  },
];

const COLOR_PRESETS = [
  { name: 'Índigo & Rosa', primary: '#6366F1', secondary: '#EC4899', bg: '#0F172A' },
  { name: 'Esmeralda & Ciano', primary: '#10B981', secondary: '#06B6D4', bg: '#064E3B' },
  { name: 'Ouro & Marinho', primary: '#F59E0B', secondary: '#3B82F6', bg: '#1E293B' },
  { name: 'Rubi & Violeta', primary: '#E11D48', secondary: '#8B5CF6', bg: '#18181B' },
];

function formatDateBR(dateStr) {
  if (!dateStr) return '15/10/2026';
  const d = new Date(dateStr);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
}

function calcHours(startStr, endStr) {
  if (!startStr || !endStr) return '2h';
  const diffMins = (new Date(endStr).getTime() - new Date(startStr).getTime()) / 60000;
  if (diffMins > 0) {
    return `${Math.round((diffMins / 60) * 10) / 10}h`;
  }
  return '2h';
}

export default function CertificateConfigScreen() {
  const router = useRouter();
  const { eventId } = useLocalSearchParams();
  const { getToken } = useAuth();
  const insets = useSafeAreaInsets();

  const [loadingEvent, setLoadingEvent] = useState(true);
  const [saving, setSaving] = useState(false);
  const [eventName, setEventName] = useState('');
  const [eventDateText, setEventDateText] = useState('15/10/2026');

  const [templateId, setTemplateId] = useState('moderno');
  const [workloadHours, setWorkloadHours] = useState('2h');
  const [certTitle, setCertTitle] = useState('Certificado');
  const [certSubtitle, setCertSubtitle] = useState('de participação');
  const [certOrg, setCertOrg] = useState('Instituto Federal de Pernambuco');
  const [certSubOrg, setCertSubOrg] = useState('Campus Igarassu');
  const [signerName, setSignerName] = useState('Liliane Alves');
  const [signerRole, setSignerRole] = useState('Coordenadora do Evento');
  const [signer2Name, setSigner2Name] = useState('Lincoln Tavares');
  const [signer2Role, setSigner2Role] = useState('Diretor Geral');
  const [certCustomText, setCertCustomText] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#6366F1');
  const [secondaryColor, setSecondaryColor] = useState('#EC4899');
  const [bgColor, setBgColor] = useState('#0F172A');

  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewImageUri, setPreviewImageUri] = useState(null);

  useEffect(() => {
    async function loadEvent() {
      if (!eventId) {
        setLoadingEvent(false);
        return;
      }
      try {
        const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
          headers: { 'bypass-tunnel-reminder': 'true' },
        });
        if (res.ok) {
          const ev = await res.json();
          setEventName(ev.name || '');
          setEventDateText(formatDateBR(ev.date));
          const cfg = ev.certificateConfig || {};
          setTemplateId(cfg.templateId || 'moderno');
          setWorkloadHours(cfg.cargaHoraria || calcHours(ev.date, ev.endDate));
          setCertTitle(cfg.titulo || 'Certificado');
          setCertSubtitle(cfg.subtitulo || 'de participação');
          setCertOrg(cfg.instituicao || 'Instituto Federal de Pernambuco');
          setCertSubOrg(cfg.subInstituicao || 'Campus Igarassu');
          setSignerName(cfg.assinaturaNome || 'Liliane Alves');
          setSignerRole(cfg.assinaturaCargo || 'Coordenadora do Evento');
          setSigner2Name(cfg.assinatura2Nome || 'Lincoln Tavares');
          setSigner2Role(cfg.assinatura2Cargo || 'Diretor Geral');
          setCertCustomText(cfg.textoPersonalizado || '');
          setPrimaryColor(cfg.primaryColor || '#6366F1');
          setSecondaryColor(cfg.secondaryColor || '#EC4899');
          setBgColor(cfg.bgColor || '#0F172A');
        }
      } catch {
        // Mantém valores padrão
      } finally {
        setLoadingEvent(false);
      }
    }
    loadEvent();
  }, [eventId]);

  const buildConfig = () => ({
    templateId,
    primaryColor,
    secondaryColor,
    bgColor,
    cargaHoraria: workloadHours,
    titulo: certTitle,
    subtitulo: certSubtitle,
    instituicao: certOrg,
    subInstituicao: certSubOrg,
    textoPersonalizado: certCustomText,
    assinaturaNome: signerName,
    assinaturaCargo: signerRole,
    assinatura2Nome: signer2Name,
    assinatura2Cargo: signer2Role,
  });

  const handleOpenPreview = async () => {
    setPreviewLoading(true);
    setPreviewModalVisible(true);
    setPreviewImageUri(null);
    try {
      const result = await previewCertificate({
        ...buildConfig(),
        fullName: 'NOME DO PARTICIPANTE',
        eventName: eventName || 'Nome do Evento Exemplo',
        eventDate: eventDateText,
      });
      if (result?.previewUrl) {
        setPreviewImageUri(result.previewUrl);
      } else {
        throw new Error('Nenhuma prévia retornada pelo servidor.');
      }
    } catch (err) {
      Alert.alert('Erro no Preview', err.message || 'Não foi possível gerar a pré-visualização.');
      setPreviewModalVisible(false);
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!eventId) {
      Alert.alert('Erro', 'ID do evento não informado.');
      return;
    }
    setSaving(true);
    try {
      const token = await getToken();
      const res = await fetch(`${API_BASE_URL}/events/${eventId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'bypass-tunnel-reminder': 'true',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ certificateConfig: buildConfig() }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.message || `Erro ${res.status}`);
      }
      Alert.alert(
        'Certificado salvo!',
        'As configurações do certificado foram vinculadas ao evento.',
        [
          {
            text: 'Ver Meus Eventos',
            onPress: () => router.replace('/(app)/admin/events'),
          },
          {
            text: 'Início',
            onPress: () => router.replace('/(app)'),
          },
        ],
      );
    } catch (err) {
      Alert.alert('Erro ao salvar', err.message || 'Não foi possível salvar o certificado.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Personalizar Certificado</Text>
          {eventName ? (
            <Text style={styles.headerSub} numberOfLines={1}>{eventName}</Text>
          ) : null}
        </View>
      </View>

      {loadingEvent ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Colors.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.scroll, { paddingBottom: Math.max(insets.bottom, 20) + 24 }]}
            keyboardShouldPersistTaps="handled"
          >
            <Text style={styles.sectionDesc}>
              Selecione o modelo e ajuste os textos e assinaturas que aparecerão no certificado dos participantes.
            </Text>

            {/* Templates */}
            <View style={styles.templateGrid}>
              {TEMPLATES.map((t) => {
                const isSelected = templateId === t.id;
                return (
                  <TouchableOpacity
                    key={t.id}
                    style={[styles.templateCard, isSelected && styles.templateCardActive]}
                    onPress={() => setTemplateId(t.id)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.templateCardTop}>
                      <View style={[styles.templateIconWrap, { backgroundColor: `${t.color}20` }]}>
                        <Ionicons name={t.icon} size={20} color={t.color} />
                      </View>
                      <View style={[styles.templateBadge, isSelected && { backgroundColor: t.color }]}>
                        <Text style={[styles.templateBadgeText, isSelected && { color: '#FFF' }]}>
                          {t.badge}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.templateName}>{t.name}</Text>
                    <Text style={styles.templateDesc} numberOfLines={2}>{t.desc}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {templateId === 'custom' && (
              <View style={styles.card}>
                <Text style={styles.label}>Paletas Pré-definidas</Text>
                <View style={styles.presetsRow}>
                  {COLOR_PRESETS.map((p, idx) => {
                    const active = primaryColor === p.primary && secondaryColor === p.secondary;
                    return (
                      <TouchableOpacity
                        key={idx}
                        style={[styles.presetChip, active && styles.presetChipActive]}
                        onPress={() => {
                          setPrimaryColor(p.primary);
                          setSecondaryColor(p.secondary);
                          setBgColor(p.bg);
                        }}
                      >
                        <View style={{ flexDirection: 'row', gap: 4 }}>
                          <View style={[styles.colorBubble, { backgroundColor: p.primary }]} />
                          <View style={[styles.colorBubble, { backgroundColor: p.secondary }]} />
                        </View>
                        <Text style={styles.presetText}>{p.name}</Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
                <View style={styles.rowFields}>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.label}>Cor Primária</Text>
                    <TextInput style={styles.input} value={primaryColor} onChangeText={setPrimaryColor} placeholder="#6366F1" placeholderTextColor={Colors.textMuted} />
                  </View>
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={styles.label}>Cor Secundária</Text>
                    <TextInput style={styles.input} value={secondaryColor} onChangeText={setSecondaryColor} placeholder="#EC4899" placeholderTextColor={Colors.textMuted} />
                  </View>
                </View>
              </View>
            )}

            <View style={styles.card}>
              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Carga Horária</Text>
                <TextInput style={styles.input} value={workloadHours} onChangeText={setWorkloadHours} placeholder="Ex: 4h" placeholderTextColor={Colors.textMuted} />
              </View>

              <View style={styles.rowFields}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Título</Text>
                  <TextInput style={styles.input} value={certTitle} onChangeText={setCertTitle} placeholder="Certificado" placeholderTextColor={Colors.textMuted} />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Subtítulo</Text>
                  <TextInput style={styles.input} value={certSubtitle} onChangeText={setCertSubtitle} placeholder="de participação" placeholderTextColor={Colors.textMuted} />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Instituição / Organização</Text>
                <TextInput style={styles.input} value={certOrg} onChangeText={setCertOrg} placeholder="Instituto Federal de Pernambuco" placeholderTextColor={Colors.textMuted} />
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Sub-instituição / Campus</Text>
                <TextInput style={styles.input} value={certSubOrg} onChangeText={setCertSubOrg} placeholder="Campus Igarassu" placeholderTextColor={Colors.textMuted} />
              </View>

              <View style={styles.rowFields}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Assinante 1 (Nome)</Text>
                  <TextInput style={styles.input} value={signerName} onChangeText={setSignerName} placeholderTextColor={Colors.textMuted} />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Cargo 1</Text>
                  <TextInput style={styles.input} value={signerRole} onChangeText={setSignerRole} placeholderTextColor={Colors.textMuted} />
                </View>
              </View>

              <View style={styles.rowFields}>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Assinante 2 (Nome)</Text>
                  <TextInput style={styles.input} value={signer2Name} onChangeText={setSigner2Name} placeholderTextColor={Colors.textMuted} />
                </View>
                <View style={[styles.fieldGroup, { flex: 1 }]}>
                  <Text style={styles.label}>Cargo 2</Text>
                  <TextInput style={styles.input} value={signer2Role} onChangeText={setSigner2Role} placeholderTextColor={Colors.textMuted} />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.label}>Texto personalizado (opcional)</Text>
                <TextInput
                  style={[styles.input, { minHeight: 70, textAlignVertical: 'top' }]}
                  value={certCustomText}
                  onChangeText={setCertCustomText}
                  placeholder="Deixe vazio para usar o texto padrão..."
                  placeholderTextColor={Colors.textMuted}
                  multiline
                />
              </View>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.previewBtn} onPress={handleOpenPreview} activeOpacity={0.8}>
                <Ionicons name="eye-outline" size={16} color={Colors.accent} />
                <Text style={styles.previewBtnText}>Pré-visualizar</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.saveBtnWrapper, saving && { opacity: 0.7 }]}
                onPress={handleSaveConfig}
                disabled={saving}
                activeOpacity={0.85}
              >
                <LinearGradient
                  colors={['#8B5CF6', '#6366F1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.saveBtn}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle-outline" size={16} color="#FFF" />
                      <Text style={styles.saveBtnText}>Salvar Certificado</Text>
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {/* Modal de Pré-visualização */}
      <Modal
        visible={previewModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Pré-visualização</Text>
              <TouchableOpacity onPress={() => setPreviewModalVisible(false)}>
                <Ionicons name="close" size={22} color="#FFF" />
              </TouchableOpacity>
            </View>
            {previewLoading ? (
              <View style={{ padding: 40, alignItems: 'center' }}>
                <ActivityIndicator size="large" color={Colors.primary} />
              </View>
            ) : previewImageUri ? (
              <Image source={{ uri: previewImageUri }} style={styles.previewImage} resizeMode="contain" />
            ) : null}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#080B14' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: '#0F1322',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { color: '#FFF', fontSize: 18, fontWeight: '800' },
  headerSub: { color: Colors.textSecondary, fontSize: 12 },
  scroll: { padding: 18, gap: 16 },
  sectionDesc: { color: Colors.textSecondary, fontSize: 13, lineHeight: 19 },
  templateGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  templateCard: {
    width: '48%',
    backgroundColor: '#0F1322',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 12,
    gap: 6,
  },
  templateCardActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(99,102,241,0.12)',
  },
  templateCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  templateIconWrap: { width: 34, height: 34, borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  templateBadge: { backgroundColor: 'rgba(255,255,255,0.08)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  templateBadgeText: { color: Colors.textSecondary, fontSize: 10, fontWeight: '700' },
  templateName: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  templateDesc: { color: Colors.textMuted, fontSize: 11, lineHeight: 15 },
  card: {
    backgroundColor: '#0F1322',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    padding: 16,
    gap: 14,
  },
  fieldGroup: { gap: 6 },
  rowFields: { flexDirection: 'row', gap: 10 },
  label: { color: Colors.textSecondary, fontSize: 12, fontWeight: '600' },
  input: {
    backgroundColor: '#141829',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: '#FFF',
    fontSize: 13,
  },
  presetsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  presetChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#141829',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  presetChipActive: { borderColor: Colors.primary },
  colorBubble: { width: 10, height: 10, borderRadius: 5 },
  presetText: { color: '#FFF', fontSize: 11, fontWeight: '600' },
  actionsRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  previewBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.primary,
    backgroundColor: 'rgba(99,102,241,0.1)',
  },
  previewBtnText: { color: Colors.accent, fontSize: 13, fontWeight: '700' },
  saveBtnWrapper: { flex: 1.3, borderRadius: 12, overflow: 'hidden' },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 14,
  },
  saveBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8,7,13,0.9)',
    justifyContent: 'center',
    padding: 18,
  },
  modalBox: {
    backgroundColor: '#0F1322',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    padding: 16,
    gap: 12,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { color: '#FFF', fontSize: 16, fontWeight: '800' },
  previewImage: { width: '100%', height: 260, borderRadius: 10 },
});
