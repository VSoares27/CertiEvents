import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  ActivityIndicator,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { registerUser, checkEmailAvailable } from '../../src/services/api';
import { Colors } from '../../src/constants/colors';
import { AppLogo } from '../../src/components/AppLogo';

// Tela responsavel pelo cadastro de novas contas de usuarios
export default function RegisterScreen() {
  const router = useRouter();

  // Estados dos campos de entrada e carregamento
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [accountType, setAccountType] = useState('user'); // 'user' (Participante) | 'admin' (Organizador)
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [privacyModalVisible, setPrivacyModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Estados para validacoes inline e feedback em tempo real
  const [emailExists, setEmailExists] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);

  // Verificacao de e-mail em tempo real com debounce de 500ms
  useEffect(() => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@') || !cleanEmail.includes('.')) {
      setEmailExists(false);
      setCheckingEmail(false);
      return;
    }

    setCheckingEmail(true);
    const timer = setTimeout(async () => {
      try {
        const result = await checkEmailAvailable(cleanEmail);
        setEmailExists(!!result?.exists);
      } catch {
        // Nao bloqueia a UX caso a verificacao falhe
      } finally {
        setCheckingEmail(false);
      }
    }, 500);

    return () => clearTimeout(timer);
  }, [email]);

  // Validacao de senhas identicas em tempo real
  const passwordMismatch =
    confirmPassword.length > 0 && password !== confirmPassword;

  // Valida os campos do formulario e envia os dados para criacao da conta
  const handleRegister = async () => {
    const cleanFullName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanFullName || !cleanEmail || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Preencha todos os campos.');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Senhas diferentes', 'As senhas digitadas não coincidem.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Senha fraca', 'A senha deve ter pelo menos 6 caracteres.');
      return;
    }
    if (!privacyAccepted) {
      Alert.alert(
        'Termos de Privacidade',
        'Você precisa aceitar os Termos de Privacidade e o uso de localização para criar sua conta.',
      );
      return;
    }

    setLoading(true);
    try {
      await registerUser({
        fullName: cleanFullName,
        email: cleanEmail,
        password,
        role: accountType,
        privacyAccepted,
      });
      Alert.alert(
        'Conta criada!',
        'Seu cadastro foi realizado com sucesso. Faça login para continuar.',
        [
          {
            text: 'Fazer Login',
            onPress: () => router.replace('/(auth)/login'),
          },
        ],
      );
    } catch (err) {
      Alert.alert('Erro no cadastro', err.message || 'Não foi possível criar a conta. Tente novamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Botao para retornar a tela anterior */}
          <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Voltar</Text>
          </TouchableOpacity>

          {/* Logotipo e identificacao do app */}
          <View style={styles.logoArea}>
            <AppLogo size={32} textSize={20} />
          </View>

          {/* Titulo e descricao da tela */}
          <Text style={styles.title}>Criar conta</Text>
          <Text style={styles.subtitle}>
            Cadastre-se para acessar eventos, palestras e gerenciar seus certificados.
          </Text>

          {/* Formulario de cadastro */}
          <View style={styles.form}>
            {/* Seletor de tipo de conta */}
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Tipo de conta</Text>
              <View style={styles.roleRow}>
                <TouchableOpacity
                  style={[styles.roleCard, accountType === 'user' && styles.roleCardActive]}
                  onPress={() => setAccountType('user')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color={accountType === 'user' ? Colors.primary : Colors.textSecondary}
                  />
                  <Text style={[styles.roleTitle, accountType === 'user' && styles.roleTitleActive]}>
                    Participante
                  </Text>
                  <Text style={styles.roleDesc}>Participar e obter certificados</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.roleCard, accountType === 'admin' && styles.roleCardActive]}
                  onPress={() => setAccountType('admin')}
                  activeOpacity={0.8}
                >
                  <Ionicons
                    name="calendar-outline"
                    size={18}
                    color={accountType === 'admin' ? Colors.primary : Colors.textSecondary}
                  />
                  <Text style={[styles.roleTitle, accountType === 'admin' && styles.roleTitleActive]}>
                    Organizador
                  </Text>
                  <Text style={styles.roleDesc}>Criar e gerenciar eventos</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Nome completo</Text>
              <TextInput
                style={styles.input}
                value={fullName}
                onChangeText={setFullName}
                placeholder="Seu nome completo"
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="words"
              />
            </View>

            <View style={styles.inputGroup}>
              <View style={styles.labelRow}>
                <Text style={styles.label}>E-mail</Text>
                {checkingEmail && (
                  <ActivityIndicator size="small" color={Colors.primary} style={{ marginLeft: 6 }} />
                )}
              </View>
              <TextInput
                style={[styles.input, emailExists && styles.inputWarning]}
                value={email}
                onChangeText={setEmail}
                placeholder="seu.email@exemplo.com"
                placeholderTextColor={Colors.textMuted}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />
              {/* Aviso inline nao bloqueante se o e-mail ja existe */}
              {emailExists && (
                <Text style={styles.warningText}>Este e-mail já está cadastrado no sistema.</Text>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Senha</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Mínimo 6 caracteres"
                  placeholderTextColor={Colors.textMuted}
                  secureTextEntry={!showPassword}
                />
                {/* Botao de alternancia de visualizacao da senha com icone */}
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={Colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Confirmar senha</Text>
              <TextInput
                style={[styles.input, passwordMismatch && styles.inputWarning]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Repita sua senha"
                placeholderTextColor={Colors.textMuted}
                secureTextEntry={!showPassword}
              />
              {/* Aviso inline imediato quando as senhas divergem */}
              {passwordMismatch && (
                <Text style={styles.warningText}>As senhas digitadas não coincidem.</Text>
              )}
            </View>

            {/* Aceite dos Termos de Privacidade e Localização */}
            <View style={styles.privacyRow}>
              <TouchableOpacity
                style={[styles.checkbox, privacyAccepted && styles.checkboxChecked]}
                onPress={() => setPrivacyAccepted((prev) => !prev)}
                activeOpacity={0.8}
              >
                {privacyAccepted && <Ionicons name="checkmark" size={14} color="#FFF" />}
              </TouchableOpacity>
              <Text style={styles.privacyText}>
                Li e aceito os{' '}
                <Text
                  style={styles.privacyLink}
                  onPress={() => setPrivacyModalVisible(true)}
                >
                  Termos de Privacidade e Uso de Localização
                </Text>{' '}
                para validação de presença em eventos.
              </Text>
            </View>

            {/* Botao de confirmacao do cadastro */}
            <TouchableOpacity
              style={[
                styles.registerBtn,
                (loading || passwordMismatch || !privacyAccepted) && styles.registerBtnDisabled,
              ]}
              onPress={handleRegister}
              disabled={loading || passwordMismatch || !privacyAccepted}
            >
              {loading ? (
                <ActivityIndicator size="small" color={Colors.text} />
              ) : (
                <Text style={styles.registerBtnText}>Criar conta</Text>
              )}
            </TouchableOpacity>
          </View>

          {/* Link para redirecionamento ao login */}
          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Já tem conta? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>Entrar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Modal dos Termos de Privacidade */}
      <Modal
        visible={privacyModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setPrivacyModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <Text style={styles.modalTitle}>Termos de Privacidade e Localização</Text>
            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <Text style={styles.modalText}>
                1. Finalidade do uso de localização:{'\n'}
                O CertiEvents utiliza a localização do seu dispositivo exclusivamente durante eventos presenciais em andamento para verificar sua proximidade com o organizador dentro do raio configurado e contabilizar o tempo mínimo de presença exigido para emissão do certificado.{'\n\n'}
                2. Privacidade e compartilhamento:{'\n'}
                Suas coordenadas não são compartilhadas com outros participantes nem utilizadas fora do período de validação de presença. O sistema registra apenas a distância calculada e o tempo acumulado de permanência no evento.{'\n\n'}
                3. Controle do usuário:{'\n'}
                Você pode revogar a permissão de localização a qualquer momento nas configurações do dispositivo, ciente de que a validação de presença em eventos presenciais com tempo mínimo exige o acesso à localização.
              </Text>
            </ScrollView>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setPrivacyModalVisible(false)}
              >
                <Text style={styles.modalCloseText}>Fechar</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalAcceptBtn}
                onPress={() => {
                  setPrivacyAccepted(true);
                  setPrivacyModalVisible(false);
                }}
              >
                <Text style={styles.modalAcceptText}>Aceitar termos</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

// Estilos da tela de cadastro
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: {
    flexGrow: 1,
    padding: 24,
    paddingTop: 12,
  },
  backBtn: {
    alignSelf: 'flex-start',
    marginBottom: 32,
  },
  backBtnText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  logoArea: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 32,
  },
  logoDiamond: {
    width: 20,
    height: 20,
    backgroundColor: Colors.primary,
    transform: [{ rotate: '45deg' }],
  },
  logoText: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
  },
  title: {
    color: Colors.text,
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 36,
  },
  form: { gap: 18 },
  roleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleCard: {
    flex: 1,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    padding: 12,
    gap: 4,
    alignItems: 'flex-start',
  },
  roleCardActive: {
    borderColor: Colors.primary,
    backgroundColor: 'rgba(124,95,230,0.12)',
  },
  roleTitle: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: '700',
  },
  roleTitleActive: {
    color: Colors.primary,
  },
  roleDesc: {
    color: Colors.textMuted,
    fontSize: 11,
    lineHeight: 15,
  },
  inputGroup: { gap: 8 },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  label: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  input: {
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    color: Colors.text,
    fontSize: 15,
  },
  inputWarning: {
    borderColor: '#EF4444',
  },
  warningText: {
    color: '#EF4444',
    fontSize: 12,
    marginTop: -2,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    borderRadius: 12,
    overflow: 'hidden',
  },
  eyeBtn: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  registerBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 30,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  registerBtnDisabled: { opacity: 0.7 },
  registerBtnText: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: '700',
  },
  loginRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 28,
  },
  loginText: {
    color: Colors.textSecondary,
    fontSize: 14,
  },
  loginLink: {
    color: Colors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginTop: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: Colors.primary,
    backgroundColor: Colors.card,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: Colors.primary,
  },
  privacyText: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
  },
  privacyLink: {
    color: Colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(8,7,13,0.85)',
    justifyContent: 'center',
    padding: 24,
  },
  modalBox: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 20,
    maxHeight: '75%',
    gap: 14,
  },
  modalTitle: {
    color: Colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  modalBody: {
    maxHeight: 280,
  },
  modalText: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCloseBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    alignItems: 'center',
  },
  modalCloseText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '600',
  },
  modalAcceptBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.primary,
    alignItems: 'center',
  },
  modalAcceptText: {
    color: '#FFF',
    fontSize: 13,
    fontWeight: '700',
  },
});

