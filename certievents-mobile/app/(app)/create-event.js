import React, { useState, useEffect, useCallback } from 'react';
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
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import DateTimePicker from '@react-native-community/datetimepicker';
import { BottomNav } from '../../src/components/BottomNav';
import {
  fetchCategories,
  createCategory,
  fetchSpaces,
  createSpace,
  createEvent,
} from '../../src/services/api';
import { Colors } from '../../src/constants/colors';

const C = {
  bg: '#080B14',
  card: '#0F1322',
  cardBorder: 'rgba(255,255,255,0.08)',
  inputBg: '#141829',
  primary: '#6366F1',
  accent: '#8B5CF6',
  text: '#FFFFFF',
  textSecondary: '#9CA3AF',
  textMuted: '#6B7280',
  success: '#10B981',
};

const STEPS = [
  { key: 1, label: 'Básico' },
  { key: 2, label: 'Detalhes' },
  { key: 3, label: 'Divulgação' },
  { key: 4, label: 'Confirmação' },
];

export default function CreateEventScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Etapa 1..4 = Wizard, Etapa 5 = Sucesso
  const [currentStep, setCurrentStep] = useState(1);
  const [createdEventId, setCreatedEventId] = useState(null);

  // Etapa 1: Básico
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [dateText, setDateText] = useState('15/11/2026');
  const [timeText, setTimeText] = useState('08:00');
  const [endTimeText, setEndTimeText] = useState('10:00');
  const [location, setLocation] = useState('IFPE / Igarassu');
  const [selectedSpaceId, setSelectedSpaceId] = useState('');

  // Etapa 2: Detalhes
  const [imageUri, setImageUri] = useState(null);
  const [organizerName, setOrganizerName] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');

  // Etapa 3: Divulgação / Modalidade
  const [type, setType] = useState('presencial'); // 'presencial' | 'online'
  const [maxParticipants, setMaxParticipants] = useState('');
  const [validationRange, setValidationRange] = useState('100');
  const [requiredPresenceMinutes, setRequiredPresenceMinutes] = useState('30');

  // Listas e carregamento
  const [spaces, setSpaces] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [saving, setSaving] = useState(false);

  // DateTimePicker
  const [pickerVisible, setPickerVisible] = useState(false);
  const [pickerMode, setPickerMode] = useState('date');
  const [pickerTarget, setPickerTarget] = useState('start');
  const [pickerDate, setPickerDate] = useState(new Date());

  // Modais de Espaço e Categoria
  const [isSpacePickerOpen, setIsSpacePickerOpen] = useState(false);
  const [isCategoryPickerOpen, setIsCategoryPickerOpen] = useState(false);
  const [modalNewSpaceVisible, setModalNewSpaceVisible] = useState(false);
  const [newSpaceName, setNewSpaceName] = useState('');
  const [addingSpace, setAddingSpace] = useState(false);
  const [modalNewCategoryVisible, setModalNewCategoryVisible] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [addingCategory, setAddingCategory] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [loadedSpaces, loadedCategories] = await Promise.all([
          fetchSpaces().catch(() => []),
          fetchCategories().catch(() => []),
        ]);
        setSpaces(loadedSpaces);
        setCategories(loadedCategories);
        if (loadedSpaces.length > 0) setSelectedSpaceId(loadedSpaces[0]._id);
        if (loadedCategories.length > 0) setSelectedCategoryId(loadedCategories[0]._id);
      } finally {
        setLoadingInitial(false);
      }
    }
    loadData();
  }, []);

  const openDatePicker = () => {
    if (dateText && dateText.includes('/')) {
      const [d, m, y] = dateText.split('/');
      const [h, mi] = timeText.includes(':') ? timeText.split(':') : ['08', '00'];
      setPickerDate(new Date(+y, +m - 1, +d, +h, +mi));
    } else {
      setPickerDate(new Date());
    }
    setPickerMode('date');
    setPickerTarget('start');
    setPickerVisible(true);
  };

  const openTimePicker = (target) => {
    if (dateText && dateText.includes('/')) {
      const [d, m, y] = dateText.split('/');
      const timeStr = target === 'end' ? endTimeText : timeText;
      const [h, mi] = timeStr.includes(':') ? timeStr.split(':') : ['08', '00'];
      setPickerDate(new Date(+y, +m - 1, +d, +h, +mi));
    } else {
      setPickerDate(new Date());
    }
    setPickerMode('time');
    setPickerTarget(target);
    setPickerVisible(true);
  };

  const onPickerChange = (event, selectedDate) => {
    if (Platform.OS === 'android') setPickerVisible(false);
    if (event.type === 'dismissed' || !selectedDate) {
      setPickerVisible(false);
      return;
    }
    const d = selectedDate;
    if (pickerMode === 'date') {
      const day = String(d.getDate()).padStart(2, '0');
      const mon = String(d.getMonth() + 1).padStart(2, '0');
      const yr = d.getFullYear();
      setDateText(`${day}/${mon}/${yr}`);
      setPickerDate(d);
      if (Platform.OS === 'ios') {
        setPickerMode('time');
        setPickerTarget('start');
      }
    } else {
      const h = String(d.getHours()).padStart(2, '0');
      const mi = String(d.getMinutes()).padStart(2, '0');
      if (pickerTarget === 'end') setEndTimeText(`${h}:${mi}`);
      else setTimeText(`${h}:${mi}`);
      setPickerVisible(false);
    }
  };

  const handlePickImage = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permissão necessária', 'Autorize o acesso às fotos para escolher a imagem de capa.');
        return;
      }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.length > 0) {
        setImageUri(result.assets[0].uri);
      }
    } catch {
      Alert.alert('Erro', 'Não foi possível selecionar a imagem.');
    }
  };

  const handleAddNewSpace = async () => {
    if (!newSpaceName.trim()) {
      Alert.alert('Aviso', 'Digite o nome do espaço.');
      return;
    }
    setAddingSpace(true);
    try {
      const created = await createSpace(newSpaceName.trim());
      setSpaces((prev) => [...prev, created]);
      setSelectedSpaceId(created._id);
      setNewSpaceName('');
      setModalNewSpaceVisible(false);
    } catch (err) {
      Alert.alert('Erro', err.message || 'Falha ao salvar espaço.');
    } finally {
      setAddingSpace(false);
    }
  };

  const handleAddNewCategory = async () => {
    if (!newCategoryName.trim()) {
      Alert.alert('Aviso', 'Digite o nome da categoria.');
      return;
    }
    setAddingCategory(true);
    try {
      const created = await createCategory(newCategoryName.trim());
      setCategories((prev) => [...prev, created]);
      setSelectedCategoryId(created._id);
      setNewCategoryName('');
      setModalNewCategoryVisible(false);
    } catch (err) {
      Alert.alert('Erro', err.message || 'Falha ao salvar categoria.');
    } finally {
      setAddingCategory(false);
    }
  };

  const handleNextFromStep1 = () => {
    if (!name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o título do evento antes de avançar.');
      return;
    }
    setCurrentStep(2);
  };

  const handleNextFromStep3 = () => {
    if (type === 'presencial' && maxParticipants.trim()) {
      const limit = Number(maxParticipants.trim());
      if (!Number.isInteger(limit) || limit <= 0) {
        Alert.alert('Limite inválido', 'Informe um número inteiro positivo para o limite de vagas.');
        return;
      }
    }
    if (type === 'presencial' && validationRange.trim()) {
      const range = Number(validationRange.trim());
      if (Number.isNaN(range) || range < 0) {
        Alert.alert('Range inválido', 'Informe um valor numérico válido em metros.');
        return;
      }
    }
    if (type === 'presencial' && requiredPresenceMinutes.trim()) {
      const mins = Number(requiredPresenceMinutes.trim());
      if (!Number.isInteger(mins) || mins < 0) {
        Alert.alert('Tempo inválido', 'Informe um número inteiro em minutos.');
        return;
      }
    }
    setCurrentStep(4);
  };

  const handlePublishEvent = async () => {
    if (!name.trim()) {
      Alert.alert('Campo obrigatório', 'Informe o título do evento.');
      setCurrentStep(1);
      return;
    }
    setSaving(true);
    try {
      let eventDate = new Date();
      let eventEndDate = null;
      if (dateText.includes('/')) {
        const [day, month, year] = dateText.split('/');
        const [hour, min] = timeText.includes(':') ? timeText.split(':') : ['08', '00'];
        eventDate = new Date(
          parseInt(year, 10),
          parseInt(month, 10) - 1,
          parseInt(day, 10),
          parseInt(hour, 10),
          parseInt(min, 10),
        );
        if (endTimeText.includes(':')) {
          const [eHour, eMin] = endTimeText.split(':');
          eventEndDate = new Date(
            parseInt(year, 10),
            parseInt(month, 10) - 1,
            parseInt(day, 10),
            parseInt(eHour, 10),
            parseInt(eMin, 10),
          );
        }
      }

      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('date', eventDate.toISOString());
      if (eventEndDate) formData.append('endDate', eventEndDate.toISOString());
      formData.append('location', location.trim());
      formData.append('description', description.trim());
      formData.append('type', type);
      formData.append('status', 'upcoming');

      if (organizerName.trim()) formData.append('organizerName', organizerName.trim());
      if (selectedSpaceId) formData.append('spaceId', selectedSpaceId);
      if (selectedCategoryId) formData.append('categoryId', selectedCategoryId);

      if (type === 'presencial') {
        if (maxParticipants.trim()) {
          formData.append('maxParticipants', String(parseInt(maxParticipants.trim(), 10)));
        }
        if (validationRange.trim()) {
          formData.append('validationRange', String(Number(validationRange.trim())));
        }
        if (requiredPresenceMinutes.trim()) {
          formData.append(
            'requiredPresenceMinutes',
            String(parseInt(requiredPresenceMinutes.trim(), 10)),
          );
        }
      }

      if (imageUri) {
        const filename = imageUri.split('/').pop() || 'photo.jpg';
        const match = /\.(\w+)$/.exec(filename);
        const fileType = match ? `image/${match[1]}` : 'image/jpeg';

        if (Platform.OS === 'web') {
          const res = await fetch(imageUri);
          const blob = await res.blob();
          formData.append('image', blob, filename);
        } else {
          formData.append('image', { uri: imageUri, name: filename, type: fileType });
        }
      }

      const created = await createEvent(formData);
      setCreatedEventId(created?._id || null);
      setCurrentStep(5);
    } catch (err) {
      Alert.alert('Erro ao publicar', err.message || 'Ocorreu um erro ao salvar o evento.');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = useCallback(() => {
    setName('');
    setDescription('');
    setDateText('15/11/2026');
    setTimeText('08:00');
    setEndTimeText('10:00');
    setLocation('IFPE / Igarassu');
    setImageUri(null);
    setOrganizerName('');
    setType('presencial');
    setMaxParticipants('');
    setValidationRange('100');
    setRequiredPresenceMinutes('30');
    setCreatedEventId(null);
    setCurrentStep(1);
  }, []);

  const selectedSpaceObj = spaces.find((s) => s._id === selectedSpaceId);
  const selectedCategoryObj = categories.find((c) => c._id === selectedCategoryId);

  const handleHeaderBack = () => {
    if (currentStep > 1 && currentStep <= 4) {
      setCurrentStep((s) => s - 1);
    } else {
      router.back();
    }
  };

  if (loadingInitial) {
    return (
      <SafeAreaView style={styles.container} edges={['top']}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={C.primary} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleHeaderBack} style={styles.headerBackBtn} activeOpacity={0.75}>
          <Ionicons name="chevron-back" size={22} color="#FFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Criar Evento</Text>
        <TouchableOpacity
          onPress={() => router.push('/(app)/admin/events')}
          style={styles.headerEventsLink}
          activeOpacity={0.75}
        >
          <Ionicons name="list-outline" size={16} color={C.primary} />
          <Text style={styles.headerEventsText}>Meus Eventos</Text>
        </TouchableOpacity>
      </View>

      {/* Stepper 1..4 */}
      {currentStep <= 4 && (
        <View style={styles.stepperWrap}>
          {STEPS.map((step, idx) => {
            const isActive = currentStep === step.key;
            const isDone = currentStep > step.key;
            return (
              <React.Fragment key={step.key}>
                <TouchableOpacity
                  style={styles.stepItem}
                  activeOpacity={0.8}
                  onPress={() => {
                    if (isDone) setCurrentStep(step.key);
                  }}
                >
                  <View
                    style={[
                      styles.stepDot,
                      isActive && styles.stepDotActive,
                      isDone && styles.stepDotDone,
                    ]}
                  >
                    {isDone ? (
                      <Ionicons name="checkmark" size={14} color="#FFF" />
                    ) : (
                      <Text style={[styles.stepNum, isActive && { color: '#FFF' }]}>
                        {step.key}
                      </Text>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.stepLabel,
                      (isActive || isDone) && styles.stepLabelActive,
                    ]}
                  >
                    {step.label}
                  </Text>
                </TouchableOpacity>
                {idx < STEPS.length - 1 && (
                  <View style={[styles.stepLine, isDone && styles.stepLineActive]} />
                )}
              </React.Fragment>
            );
          })}
        </View>
      )}

      {/* Conteúdo Principal */}
      {currentStep === 5 ? (
        /* ── TELA 5: EVENTO CRIADO COM SUCESSO ── */
        <View style={styles.successContainer}>
          <View style={styles.successCircle}>
            <Ionicons name="checkmark" size={56} color="#22C55E" />
          </View>
          <Text style={styles.successTitle}>Evento criado com sucesso!</Text>
          <Text style={styles.successSubtitle}>
            Seu evento já está disponível na plataforma. Você pode acessá-lo em Meus Eventos ou personalizar o certificado agora.
          </Text>

          <View style={styles.successActions}>
            {createdEventId && (
              <TouchableOpacity
                style={styles.primaryFullBtnWrapper}
                activeOpacity={0.85}
                onPress={() =>
                  router.replace(`/(app)/admin/certificate-config?eventId=${createdEventId}`)
                }
              >
                <LinearGradient
                  colors={[C.accent, C.primary]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={styles.primaryFullBtn}
                >
                  <Ionicons name="ribbon-outline" size={18} color="#FFF" />
                  <Text style={styles.primaryFullBtnText}>Personalizar Certificado</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.secondaryFullBtn}
              activeOpacity={0.8}
              onPress={() => router.replace('/(app)/admin/events')}
            >
              <Text style={styles.secondaryFullBtnText}>Ver Meus Eventos</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.outlineFullBtn}
              activeOpacity={0.8}
              onPress={resetForm}
            >
              <Text style={styles.outlineFullBtnText}>Criar Novo Evento</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: Math.max(insets.bottom, 16) + 24 },
            ]}
            keyboardShouldPersistTaps="handled"
          >
            {currentStep === 1 && (
              /* ── ETAPA 1/4: BÁSICO ── */
              <>
                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="calendar-clear-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Título do evento *</Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    value={name}
                    onChangeText={setName}
                    placeholder="Ex: Semana da tecnologia"
                    placeholderTextColor={C.textMuted}
                  />
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="document-text-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Descrição</Text>
                  </View>
                  <TextInput
                    style={[styles.input, styles.textArea]}
                    value={description}
                    onChangeText={setDescription}
                    placeholder="Conte sobre o evento..."
                    placeholderTextColor={C.textMuted}
                    multiline
                    numberOfLines={3}
                  />
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="time-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Data e Horário</Text>
                  </View>
                  <TouchableOpacity style={styles.pickerInput} onPress={openDatePicker} activeOpacity={0.75}>
                    <Text style={styles.pickerInputText}>{dateText || 'Selecionar data'}</Text>
                    <Ionicons name="chevron-down" size={16} color={C.textSecondary} />
                  </TouchableOpacity>
                  <View style={styles.rowFields}>
                    <TouchableOpacity
                      style={[styles.pickerInput, { flex: 1 }]}
                      onPress={() => openTimePicker('start')}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.pickerInputText}>Início: {timeText}</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.pickerInput, { flex: 1 }]}
                      onPress={() => openTimePicker('end')}
                      activeOpacity={0.75}
                    >
                      <Text style={styles.pickerInputText}>Fim: {endTimeText}</Text>
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="location-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Local</Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    value={location}
                    onChangeText={setLocation}
                    placeholder="Digite o local do evento"
                    placeholderTextColor={C.textMuted}
                  />
                  <Text style={styles.subLabel}>Espaço</Text>
                  <View style={styles.selectorRow}>
                    <TouchableOpacity
                      style={styles.pickerSelector}
                      onPress={() => setIsSpacePickerOpen(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.pickerInputText}>
                        {selectedSpaceObj ? selectedSpaceObj.name : 'Selecione um espaço'}
                      </Text>
                      <Ionicons name="chevron-down" size={16} color={C.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.addSmallBtn} onPress={() => setModalNewSpaceVisible(true)}>
                      <Ionicons name="add" size={20} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  style={styles.primaryFullBtnWrapper}
                  onPress={handleNextFromStep1}
                  activeOpacity={0.85}
                >
                  <LinearGradient
                    colors={[C.accent, C.primary]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.primaryFullBtn}
                  >
                    <Text style={styles.primaryFullBtnText}>Próximo: Detalhes</Text>
                    <Ionicons name="chevron-forward" size={16} color="#FFF" />
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}

            {currentStep === 2 && (
              /* ── ETAPA 2/4: DETALHES ── */
              <>
                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="camera-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Imagem de Capa</Text>
                  </View>
                  <TouchableOpacity style={styles.imagePickerBox} onPress={handlePickImage} activeOpacity={0.8}>
                    {imageUri ? (
                      <View style={styles.imagePreviewWrapper}>
                        <Image source={{ uri: imageUri }} style={styles.imagePreview} />
                        <View style={styles.changeImageOverlay}>
                          <Text style={styles.changeImageText}>Trocar imagem</Text>
                        </View>
                      </View>
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Ionicons name="image-outline" size={24} color={C.textMuted} />
                        <Text style={styles.uploadHint}>Selecionar imagem...</Text>
                      </View>
                    )}
                  </TouchableOpacity>
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="person-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Organizador</Text>
                  </View>
                  <TextInput
                    style={styles.input}
                    value={organizerName}
                    onChangeText={setOrganizerName}
                    placeholder="Ex: Prof. João Silva / Coordenação"
                    placeholderTextColor={C.textMuted}
                  />
                </View>

                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="pricetag-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Categoria</Text>
                  </View>
                  <View style={styles.selectorRow}>
                    <TouchableOpacity
                      style={styles.pickerSelector}
                      onPress={() => setIsCategoryPickerOpen(true)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.pickerInputText}>
                        {selectedCategoryObj ? selectedCategoryObj.name : 'Selecione uma categoria'}
                      </Text>
                      <Ionicons name="chevron-down" size={16} color={C.textSecondary} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.addSmallBtn} onPress={() => setModalNewCategoryVisible(true)}>
                      <Ionicons name="add" size={20} color="#FFF" />
                    </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.footerNavRow}>
                  <TouchableOpacity style={styles.backBtnOutline} onPress={() => setCurrentStep(1)}>
                    <Ionicons name="chevron-back" size={16} color="#FFF" />
                    <Text style={styles.backBtnOutlineText}>Voltar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryFullBtnWrapper, { flex: 1.6 }]}
                    onPress={() => setCurrentStep(3)}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={[C.accent, C.primary]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryFullBtn}
                    >
                      <Text style={styles.primaryFullBtnText}>Próximo: Divulgação</Text>
                      <Ionicons name="chevron-forward" size={16} color="#FFF" />
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {currentStep === 3 && (
              /* ── ETAPA 3/4: DIVULGAÇÃO / MODALIDADE ── */
              <>
                <View style={styles.sectionCard}>
                  <View style={styles.cardHeaderRow}>
                    <Ionicons name="options-outline" size={16} color={C.accent} />
                    <Text style={styles.cardTitle}>Modalidade de Evento</Text>
                  </View>

                  <View style={styles.radioRow}>
                    {[
                      { key: 'presencial', label: 'Presencial' },
                      { key: 'online', label: 'Online' },
                    ].map((opt) => {
                      const active = type === opt.key;
                      return (
                        <TouchableOpacity
                          key={opt.key}
                          style={styles.radioOption}
                          onPress={() => setType(opt.key)}
                          activeOpacity={0.8}
                        >
                          <View style={[styles.radioCircle, active && styles.radioCircleActive]}>
                            {active && <View style={styles.radioInner} />}
                          </View>
                          <Text style={[styles.radioLabel, active && { color: '#FFF', fontWeight: '700' }]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>

                  {type === 'presencial' && (
                    <View style={{ gap: 12, marginTop: 6 }}>
                      <View style={{ gap: 6 }}>
                        <Text style={styles.subLabel}>Limite de vagas (opcional)</Text>
                        <TextInput
                          style={styles.input}
                          value={maxParticipants}
                          onChangeText={(txt) => setMaxParticipants(txt.replace(/[^0-9]/g, ''))}
                          placeholder="Ex: 500"
                          placeholderTextColor={C.textMuted}
                          keyboardType="numeric"
                        />
                      </View>

                      <View style={{ gap: 6 }}>
                        <Text style={styles.subLabel}>Range de alcance para validação (metros)</Text>
                        <View style={styles.chipsRow}>
                          {['50', '100', '200', '500'].map((preset) => (
                            <TouchableOpacity
                              key={preset}
                              style={[styles.chip, validationRange === preset && styles.chipActive]}
                              onPress={() => setValidationRange(preset)}
                            >
                              <Text style={[styles.chipText, validationRange === preset && styles.chipTextActive]}>
                                {preset}m
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                        <TextInput
                          style={styles.input}
                          value={validationRange}
                          onChangeText={(txt) => setValidationRange(txt.replace(/[^0-9]/g, ''))}
                          placeholder="Ex: 100"
                          placeholderTextColor={C.textMuted}
                          keyboardType="numeric"
                        />
                      </View>

                      <View style={{ gap: 6 }}>
                        <Text style={styles.subLabel}>Tempo mínimo de presença para certificado (min)</Text>
                        <View style={styles.chipsRow}>
                          {['15', '30', '60', '90'].map((preset) => (
                            <TouchableOpacity
                              key={preset}
                              style={[styles.chip, requiredPresenceMinutes === preset && styles.chipActive]}
                              onPress={() => setRequiredPresenceMinutes(preset)}
                            >
                              <Text style={[styles.chipText, requiredPresenceMinutes === preset && styles.chipTextActive]}>
                                {preset} min
                              </Text>
                            </TouchableOpacity>
                          ))}
                        </View>
                        <TextInput
                          style={styles.input}
                          value={requiredPresenceMinutes}
                          onChangeText={(txt) => setRequiredPresenceMinutes(txt.replace(/[^0-9]/g, ''))}
                          placeholder="Ex: 30"
                          placeholderTextColor={C.textMuted}
                          keyboardType="numeric"
                        />
                      </View>
                    </View>
                  )}
                </View>

                <View style={styles.footerNavRow}>
                  <TouchableOpacity style={styles.backBtnOutline} onPress={() => setCurrentStep(2)}>
                    <Ionicons name="chevron-back" size={16} color="#FFF" />
                    <Text style={styles.backBtnOutlineText}>Voltar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryFullBtnWrapper, { flex: 1.6 }]}
                    onPress={handleNextFromStep3}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={[C.accent, C.primary]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryFullBtn}
                    >
                      <Text style={styles.primaryFullBtnText}>Próximo: Confirmação</Text>
                      <Ionicons name="chevron-forward" size={16} color="#FFF" />
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </>
            )}

            {currentStep === 4 && (
              /* ── ETAPA 4/4: CONFIRMAÇÃO ── */
              <>
                <View style={styles.reviewHeader}>
                  <View style={styles.reviewCheckBadge}>
                    <Ionicons name="checkmark" size={16} color="#22C55E" />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.reviewTitle}>Revise as informações</Text>
                    <Text style={styles.reviewSub}>Confira os dados do seu evento antes de publicar</Text>
                  </View>
                </View>

                {/* Card Resumo */}
                <View style={styles.summaryCard}>
                  {imageUri ? (
                    <Image source={{ uri: imageUri }} style={styles.summaryThumb} />
                  ) : (
                    <View style={[styles.summaryThumb, styles.summaryThumbPlaceholder]}>
                      <Ionicons name="calendar-outline" size={28} color={C.textMuted} />
                    </View>
                  )}
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.summaryName} numberOfLines={2}>{name}</Text>
                    <View style={styles.summaryMetaRow}>
                      <Ionicons name="calendar-outline" size={12} color={C.textSecondary} />
                      <Text style={styles.summaryMetaText}>
                        {dateText} · {timeText}{endTimeText ? ` - ${endTimeText}` : ''}
                      </Text>
                    </View>
                    {location ? (
                      <View style={styles.summaryMetaRow}>
                        <Ionicons name="location-outline" size={12} color={C.textSecondary} />
                        <Text style={styles.summaryMetaText} numberOfLines={1}>{location}</Text>
                      </View>
                    ) : null}
                    <Text style={styles.summaryType}>
                      {type === 'presencial'
                        ? `Evento presencial${maxParticipants ? ` · ${maxParticipants} vagas` : ''}`
                        : 'Evento online'}
                    </Text>
                  </View>
                </View>

                {/* Atalhos para editar etapas */}
                <View style={styles.sectionCard}>
                  {[
                    { step: 1, icon: 'calendar-outline', label: 'Informações Básicas' },
                    { step: 2, icon: 'grid-outline', label: 'Detalhes' },
                    { step: 3, icon: 'megaphone-outline', label: 'Divulgação' },
                  ].map((item, idx) => (
                    <TouchableOpacity
                      key={item.step}
                      style={[styles.editSectionRow, idx > 0 && styles.editSectionBorder]}
                      onPress={() => setCurrentStep(item.step)}
                      activeOpacity={0.75}
                    >
                      <View style={styles.editSectionLeft}>
                        <Ionicons name={item.icon} size={16} color={C.accent} />
                        <Text style={styles.editSectionLabel}>{item.label}</Text>
                      </View>
                      <View style={styles.editSectionRight}>
                        <Text style={styles.editSectionAction}>Editar</Text>
                        <Ionicons name="pencil-outline" size={14} color={C.accent} />
                      </View>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.footerNavRow}>
                  <TouchableOpacity style={styles.backBtnOutline} onPress={() => setCurrentStep(3)}>
                    <Ionicons name="chevron-back" size={16} color="#FFF" />
                    <Text style={styles.backBtnOutlineText}>Voltar</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.primaryFullBtnWrapper, { flex: 1.6 }, saving && { opacity: 0.7 }]}
                    onPress={handlePublishEvent}
                    disabled={saving}
                    activeOpacity={0.85}
                  >
                    <LinearGradient
                      colors={[C.accent, C.primary]}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.primaryFullBtn}
                    >
                      {saving ? (
                        <ActivityIndicator size="small" color="#FFF" />
                      ) : (
                        <>
                          <Ionicons name="paper-plane-outline" size={16} color="#FFF" />
                          <Text style={styles.primaryFullBtnText}>Publicar Evento</Text>
                        </>
                      )}
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <BottomNav active="register" isAdmin />

      {/* DateTimePicker */}
      {pickerVisible && (
        <DateTimePicker
          value={pickerDate}
          mode={pickerMode}
          is24Hour
          display={Platform.OS === 'ios' ? 'spinner' : 'default'}
          onChange={onPickerChange}
          locale="pt-BR"
          themeVariant="dark"
        />
      )}

      {/* Modal Picker de Espaços */}
      <Modal visible={isSpacePickerOpen} transparent animationType="slide" onRequestClose={() => setIsSpacePickerOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setIsSpacePickerOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Selecione o Espaço</Text>
            <ScrollView style={{ maxHeight: 260 }}>
              {spaces.map((s) => (
                <TouchableOpacity
                  key={s._id}
                  style={styles.modalOption}
                  onPress={() => {
                    setSelectedSpaceId(s._id);
                    setIsSpacePickerOpen(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{s.name}</Text>
                  {selectedSpaceId === s._id && <Ionicons name="checkmark" size={18} color={C.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Novo Espaço */}
      <Modal visible={modalNewSpaceVisible} transparent animationType="fade" onRequestClose={() => setModalNewSpaceVisible(false)}>
        <View style={styles.modalOverlayCenter}>
          <View style={styles.modalDialog}>
            <Text style={styles.modalTitle}>Novo Espaço</Text>
            <TextInput
              style={styles.input}
              value={newSpaceName}
              onChangeText={setNewSpaceName}
              placeholder="Nome do espaço / sala"
              placeholderTextColor={C.textMuted}
            />
            <View style={styles.footerNavRow}>
              <TouchableOpacity style={styles.backBtnOutline} onPress={() => setModalNewSpaceVisible(false)}>
                <Text style={styles.backBtnOutlineText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryFullBtnWrapper, { flex: 1 }]} onPress={handleAddNewSpace} disabled={addingSpace}>
                <LinearGradient colors={[C.accent, C.primary]} style={styles.primaryFullBtn}>
                  {addingSpace ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.primaryFullBtnText}>Salvar</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Modal Picker de Categorias */}
      <Modal visible={isCategoryPickerOpen} transparent animationType="slide" onRequestClose={() => setIsCategoryPickerOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setIsCategoryPickerOpen(false)}>
          <View style={styles.modalSheet}>
            <Text style={styles.modalTitle}>Selecione a Categoria</Text>
            <ScrollView style={{ maxHeight: 260 }}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat._id}
                  style={styles.modalOption}
                  onPress={() => {
                    setSelectedCategoryId(cat._id);
                    setIsCategoryPickerOpen(false);
                  }}
                >
                  <Text style={styles.modalOptionText}>{cat.name}</Text>
                  {selectedCategoryId === cat._id && <Ionicons name="checkmark" size={18} color={C.primary} />}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Modal Nova Categoria */}
      <Modal visible={modalNewCategoryVisible} transparent animationType="fade" onRequestClose={() => setModalNewCategoryVisible(false)}>
        <View style={styles.modalOverlayCenter}>
          <View style={styles.modalDialog}>
            <Text style={styles.modalTitle}>Nova Categoria</Text>
            <TextInput
              style={styles.input}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="Ex: Workshop, Palestra..."
              placeholderTextColor={C.textMuted}
            />
            <View style={styles.footerNavRow}>
              <TouchableOpacity style={styles.backBtnOutline} onPress={() => setModalNewCategoryVisible(false)}>
                <Text style={styles.backBtnOutlineText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryFullBtnWrapper, { flex: 1 }]} onPress={handleAddNewCategory} disabled={addingCategory}>
                <LinearGradient colors={[C.accent, C.primary]} style={styles.primaryFullBtn}>
                  {addingCategory ? <ActivityIndicator size="small" color="#FFF" /> : <Text style={styles.primaryFullBtnText}>Salvar</Text>}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: C.bg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 10,
  },
  headerBackBtn: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: C.card,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    flex: 1,
    color: C.text,
    fontSize: 18,
    fontWeight: '800',
  },
  headerEventsLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: 'rgba(99,102,241,0.12)',
  },
  headerEventsText: {
    color: C.primary,
    fontSize: 12,
    fontWeight: '700',
  },

  // Stepper
  stepperWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    paddingVertical: 12,
  },
  stepItem: {
    alignItems: 'center',
    gap: 5,
    width: 66,
  },
  stepDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepDotActive: {
    backgroundColor: C.accent,
    borderColor: C.accent,
  },
  stepDotDone: {
    backgroundColor: C.primary,
    borderColor: C.primary,
  },
  stepNum: {
    color: C.textMuted,
    fontSize: 12,
    fontWeight: '700',
  },
  stepLabel: {
    color: C.textMuted,
    fontSize: 10,
    fontWeight: '600',
  },
  stepLabelActive: {
    color: C.accent,
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: C.cardBorder,
    marginTop: 14,
  },
  stepLineActive: {
    backgroundColor: C.primary,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 6,
    gap: 14,
  },

  sectionCard: {
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 14,
    gap: 10,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardTitle: {
    color: C.text,
    fontSize: 14,
    fontWeight: '700',
  },
  subLabel: {
    color: C.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  input: {
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: C.text,
    fontSize: 13,
  },
  textArea: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  pickerInput: {
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pickerInputText: {
    color: C.text,
    fontSize: 13,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  selectorRow: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  pickerSelector: {
    flex: 1,
    backgroundColor: C.inputBg,
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addSmallBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: C.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },

  imagePickerBox: {
    borderWidth: 1,
    borderColor: C.cardBorder,
    borderRadius: 12,
    height: 120,
    overflow: 'hidden',
    backgroundColor: C.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  imagePlaceholder: {
    alignItems: 'center',
    gap: 6,
  },
  uploadHint: {
    color: C.textMuted,
    fontSize: 12,
  },
  imagePreviewWrapper: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  imagePreview: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  changeImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: 5,
    alignItems: 'center',
  },
  changeImageText: {
    color: '#FFF',
    fontSize: 11,
    fontWeight: '600',
  },

  radioRow: {
    flexDirection: 'row',
    gap: 24,
    paddingVertical: 4,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  radioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: C.textMuted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  radioCircleActive: {
    borderColor: C.accent,
  },
  radioInner: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: C.accent,
  },
  radioLabel: {
    color: C.textSecondary,
    fontSize: 13,
  },

  chipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chip: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.inputBg,
    alignItems: 'center',
  },
  chipActive: {
    borderColor: C.primary,
    backgroundColor: 'rgba(99,102,241,0.18)',
  },
  chipText: {
    color: C.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFF',
  },

  footerNavRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  backBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.card,
  },
  backBtnOutlineText: {
    color: C.text,
    fontSize: 13,
    fontWeight: '700',
  },
  primaryFullBtnWrapper: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  primaryFullBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
  },
  primaryFullBtnText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },

  // Confirmação
  reviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 2,
  },
  reviewCheckBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(99,102,241,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  reviewTitle: { color: C.text, fontSize: 15, fontWeight: '800' },
  reviewSub: { color: C.textSecondary, fontSize: 12 },

  summaryCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: C.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 12,
    alignItems: 'center',
  },
  summaryThumb: {
    width: 88,
    height: 80,
    borderRadius: 10,
  },
  summaryThumbPlaceholder: {
    backgroundColor: C.inputBg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  summaryName: { color: C.text, fontSize: 14, fontWeight: '700' },
  summaryMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  summaryMetaText: { color: C.textSecondary, fontSize: 11, flex: 1 },
  summaryType: { color: C.accent, fontSize: 11, fontWeight: '600', marginTop: 2 },

  editSectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  editSectionBorder: {
    borderTopWidth: 1,
    borderTopColor: C.cardBorder,
  },
  editSectionLeft: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  editSectionLabel: { color: C.text, fontSize: 13, fontWeight: '600' },
  editSectionRight: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  editSectionAction: { color: C.accent, fontSize: 12, fontWeight: '700' },

  // Sucesso
  successContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    gap: 14,
  },
  successCircle: {
    width: 110,
    height: 110,
    borderRadius: 55,
    backgroundColor: C.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  successTitle: {
    color: C.text,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  successSubtitle: {
    color: C.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 10,
  },
  successActions: {
    width: '100%',
    gap: 10,
  },
  secondaryFullBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    backgroundColor: C.primary,
    alignItems: 'center',
  },
  secondaryFullBtnText: { color: '#FFF', fontSize: 13, fontWeight: '700' },
  outlineFullBtn: {
    width: '100%',
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.cardBorder,
    backgroundColor: C.card,
    alignItems: 'center',
  },
  outlineFullBtnText: { color: C.text, fontSize: 13, fontWeight: '700' },

  // Modais
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 12,
  },
  modalOverlayCenter: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 24,
  },
  modalDialog: {
    backgroundColor: C.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: C.cardBorder,
    padding: 18,
    gap: 12,
  },
  modalTitle: {
    color: C.text,
    fontSize: 16,
    fontWeight: '800',
  },
  modalOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.cardBorder,
  },
  modalOptionText: {
    color: C.text,
    fontSize: 14,
  },
});
