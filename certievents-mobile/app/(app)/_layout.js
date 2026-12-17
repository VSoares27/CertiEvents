import React, { useEffect, useState } from 'react';
import { Modal, View, Text, TouchableOpacity, StyleSheet, AppState, Alert } from 'react-native';
import { Stack } from 'expo-router';
import * as SecureStore from 'expo-secure-store';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../src/contexts/AuthContext';
import { Colors } from '../../src/constants/colors';
import { syncPendingParticipations } from '../../src/services/offlineSync';

const LOCATION_PROMPT_KEY = 'certievents_location_prompt_done';

export default function AppLayout() {
  const { isAuthenticated, loadingInitial, getToken } = useAuth();
  const [promptVisible, setPromptVisible] = useState(false);

  // Sincroniza inscrições feitas offline assim que houver conexão com a internet
  useEffect(() => {
    if (loadingInitial || !isAuthenticated) return;

    const runSync = async () => {
      try {
        const { syncedCount } = await syncPendingParticipations(getToken);
        if (syncedCount > 0) {
          Alert.alert(
            'Conexão restaurada',
            `${syncedCount} inscrição(ões) salva(s) offline foram enviadas ao servidor.`,
          );
        }
      } catch {
        // Ignora falha silenciosa
      }
    };

    runSync();

    const unsubscribeNetInfo = NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) {
        runSync();
      }
    });

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        runSync();
      }
    });

    return () => {
      unsubscribeNetInfo();
      appStateSub.remove();
    };
  }, [isAuthenticated, loadingInitial, getToken]);

  useEffect(() => {
    if (loadingInitial || !isAuthenticated) return;
    let active = true;

    async function checkFirstTimeLocation() {
      try {
        const alreadyPrompted = await SecureStore.getItemAsync(LOCATION_PROMPT_KEY);
        if (alreadyPrompted) return;

        const { status } = await Location.getForegroundPermissionsAsync();
        if (status === 'granted') {
          await SecureStore.setItemAsync(LOCATION_PROMPT_KEY, 'true');
          return;
        }
        if (active) {
          setPromptVisible(true);
        }
      } catch {
        // Ignora falha silenciosa caso expo-location nao esteja disponivel no ambiente
      }
    }

    checkFirstTimeLocation();
    return () => {
      active = false;
    };
  }, [isAuthenticated, loadingInitial]);

  const handleAllowLocation = async () => {
    try {
      await Location.requestForegroundPermissionsAsync();
      await SecureStore.setItemAsync(LOCATION_PROMPT_KEY, 'true');
    } catch {
      // Ignora erro de permissao
    } finally {
      setPromptVisible(false);
    }
  };

  const handleDismiss = async () => {
    try {
      await SecureStore.setItemAsync(LOCATION_PROMPT_KEY, 'true');
    } catch {
      // Ignora
    } finally {
      setPromptVisible(false);
    }
  };

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: '#0A0A1A' },
        }}
      />

      <Modal
        visible={promptVisible}
        transparent
        animationType="fade"
        onRequestClose={handleDismiss}
      >
        <View style={styles.overlay}>
          <View style={styles.box}>
            <View style={styles.iconCircle}>
              <Ionicons name="location-outline" size={28} color={Colors.primary} />
            </View>
            <Text style={styles.title}>Permitir acesso à localização</Text>
            <Text style={styles.desc}>
              O CertiEvents usa a localização do seu dispositivo para validar sua presença próxima ao organizador em eventos presenciais e liberar a solicitação de certificados.
            </Text>
            <TouchableOpacity style={styles.allowBtn} onPress={handleAllowLocation} activeOpacity={0.85}>
              <Text style={styles.allowBtnText}>Permitir localização</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.laterBtn} onPress={handleDismiss} activeOpacity={0.75}>
              <Text style={styles.laterBtnText}>Agora não</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(8,7,13,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  box: {
    width: '100%',
    backgroundColor: Colors.card,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.cardBorder,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: 'rgba(124,95,230,0.16)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  title: {
    color: Colors.text,
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  desc: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 6,
  },
  allowBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
  },
  allowBtnText: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '700',
  },
  laterBtn: {
    paddingVertical: 8,
  },
  laterBtnText: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: '600',
  },
});

