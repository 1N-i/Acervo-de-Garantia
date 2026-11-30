import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/contexts/AuthContext';
import { storageService } from '@/src/services/storageService';
import { getWarrantyStatus, isoToBrDate } from '@/src/utils/dateUtils';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

export default function ProfileScreen() {
  const { user, signOut } = useAuth();

  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expiring: 0,
    expired: 0,
  });
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let isMounted = true;

      async function fetchStats() {
        if (!user) return;
        try {
          setIsLoadingStats(true);
          const list = await storageService.getWarrantiesByUser(user.id);
          if (!isMounted) return;

          let active = 0;
          let expiring = 0;
          let expired = 0;

          list.forEach((w) => {
            const status = getWarrantyStatus(w.expirationDate);
            if (status === 'Ativa') active += 1;
            else if (status === 'Vencendo em breve') expiring += 1;
            else expired += 1;
          });

          setStats({
            total: list.length,
            active,
            expiring,
            expired,
          });
        } catch (error) {
          console.error('Erro ao calcular estatísticas do perfil:', error);
        } finally {
          if (isMounted) setIsLoadingStats(false);
        }
      }

      fetchStats();
      return () => {
        isMounted = false;
      };
    }, [user])
  );

  function handleConfirmLogout() {
    Alert.alert(
      'Sair da Conta',
      'Deseja encerrar sua sessão atual? Seus dados continuarão salvos neste aparelho.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Sair',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoggingOut(true);
              await signOut();
            } catch (error) {
              console.error('Erro ao realizar logout:', error);
              Alert.alert('Erro', 'Não foi possível encerrar a sessão.');
              setIsLoggingOut(false);
            }
          },
        },
      ]
    );
  }

  const initials =
    user?.name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') || 'AG';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.screenTitle}>Meu Perfil</Text>

        <View style={styles.profileCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <Text style={styles.userName}>{user?.name}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
          {user?.createdAt ? (
            <View style={styles.memberBadge}>
              <Ionicons name="calendar-outline" size={13} color={COLORS.primary} />
              <Text style={styles.memberText}>
                Conta criada em {isoToBrDate(user.createdAt)}
              </Text>
            </View>
          ) : null}
        </View>

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>Resumo do Acervo</Text>

          {isLoadingStats ? (
            <ActivityIndicator
              size="small"
              color={COLORS.primary}
              style={{ marginVertical: SPACING.md }}
            />
          ) : (
            <View style={styles.statsGrid}>
              <View style={[styles.statBox, { backgroundColor: COLORS.primarySoft }]}>
                <Text style={[styles.statNumber, { color: COLORS.primary }]}>
                  {stats.total}
                </Text>
                <Text style={styles.statLabel}>Total</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: COLORS.successSoft }]}>
                <Text style={[styles.statNumber, { color: COLORS.success }]}>
                  {stats.active}
                </Text>
                <Text style={styles.statLabel}>Ativas</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: COLORS.warningSoft }]}>
                <Text style={[styles.statNumber, { color: COLORS.warning }]}>
                  {stats.expiring}
                </Text>
                <Text style={styles.statLabel}>Vencendo</Text>
              </View>

              <View style={[styles.statBox, { backgroundColor: COLORS.dangerSoft }]}>
                <Text style={[styles.statNumber, { color: COLORS.danger }]}>
                  {stats.expired}
                </Text>
                <Text style={styles.statLabel}>Expiradas</Text>
              </View>
            </View>
          )}
        </View>

        <View style={styles.infoCard}>
          <Ionicons name="information-circle-outline" size={22} color={COLORS.primary} />
          <Text style={styles.infoText}>
            Garantias com 30 dias ou menos para o vencimento recebem automaticamente o alerta{' '}
            <Text style={styles.boldText}>Vencendo em breve</Text>.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={handleConfirmLogout}
          disabled={isLoggingOut}
          activeOpacity={0.85}
        >
          {isLoggingOut ? (
            <ActivityIndicator size="small" color={COLORS.danger} />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={20} color={COLORS.danger} />
              <Text style={styles.logoutText}>Sair da Conta</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  profileCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  avatarCircle: {
    width: 74,
    height: 74,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm + 4,
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
  },
  userName: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  userEmail: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  memberBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    marginTop: SPACING.sm + 4,
    gap: 6,
  },
  memberText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statBox: {
    flex: 1,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  infoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#BFDBFE',
    gap: 10,
    marginBottom: SPACING.lg,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '700',
    color: COLORS.warning,
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    height: 52,
    gap: 8,
  },
  logoutText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.danger,
  },
});
