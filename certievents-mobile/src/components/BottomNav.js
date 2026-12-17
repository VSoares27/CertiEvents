import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import MaskedView from '@react-native-masked-view/masked-view';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';

const C = {
  navBg: '#0B0A12',
  primary: '#7C5FE6',
  textMuted: '#6B6B7B',
};

function GradientIcon({ name, size, active }) {
  if (!active) return <Ionicons name={name} size={size} color={C.textMuted} />;
  return (
    <MaskedView
      style={{ width: size, height: size }}
      maskElement={
        <View style={{ backgroundColor: 'transparent', justifyContent: 'center', alignItems: 'center' }}>
          <Ionicons name={name} size={size} color="#000" />
        </View>
      }
    >
      <LinearGradient
        colors={['#8B5CF6', '#6366F1']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ width: size, height: size }}
      />
    </MaskedView>
  );
}

/**
 * Barra de navegação inferior compartilhada.
 *
 * Props:
 *   - active: 'home' | 'agenda' | 'certificates' | 'requests' | 'manage' | 'register'
 *   - isAdmin: boolean — exibe 4 abas (Início, Agenda, Certificados, Solicitações) para organizadores
 *                        e 3 abas (Início, Agenda, Certificados) para participantes
 */
export function BottomNav({ active = 'home', isAdmin = false }) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const normalizedActive = active === 'manage' ? 'requests' : active;

  const tabs = [
    { key: 'home', label: 'Início', icon: 'home-outline', activeIcon: 'home', route: '/(app)', replace: true },
    { key: 'agenda', label: 'Agenda', icon: 'calendar-outline', activeIcon: 'calendar', route: '/(app)/agenda' },
    { key: 'certificates', label: 'Certificados', icon: 'ticket-outline', activeIcon: 'ticket', route: '/(app)/my-certificates' },
  ];

  if (isAdmin) {
    tabs.push({
      key: 'requests',
      label: 'Solicitações',
      icon: 'list-outline',
      activeIcon: 'list',
      route: '/(app)/admin/registrations',
    });
  }

  return (
    <View style={[styles.outer, { paddingBottom: Math.max(insets.bottom, 8) }]}>
      <View style={styles.inner}>
        {tabs.map((tab) => {
          const isActive = normalizedActive === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              style={styles.item}
              activeOpacity={0.75}
              onPress={() => (tab.replace ? router.replace(tab.route) : router.push(tab.route))}
              accessibilityLabel={tab.label}
            >
              <View style={isActive ? styles.activeGlow : undefined}>
                <GradientIcon
                  name={isActive ? tab.activeIcon : tab.icon}
                  size={21}
                  active={isActive}
                />
              </View>
              <Text style={isActive ? styles.labelActive : styles.label}>{tab.label}</Text>
              {isActive && <View style={styles.indicator} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    backgroundColor: C.navBg,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 12,
  },
  inner: {
    flexDirection: 'row',
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
    paddingTop: 8,
    paddingBottom: 8,
    paddingHorizontal: 8,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    paddingVertical: 4,
    position: 'relative',
  },
  label: {
    color: C.textMuted,
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  labelActive: {
    color: C.primary,
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  labelDisabled: {
    color: 'rgba(107,107,123,0.4)',
    fontSize: 9,
    fontWeight: '500',
    letterSpacing: 0.3,
  },
  indicator: {
    position: 'absolute',
    bottom: -8,
    width: 20,
    height: 2,
    borderRadius: 1,
    backgroundColor: C.primary,
  },
  activeGlow: {
    shadowColor: C.primary,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 8,
    elevation: 4,
  },
});
