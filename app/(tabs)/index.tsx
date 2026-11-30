import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/contexts/AuthContext';
import { storageService } from '@/src/services/storageService';
import { Warranty, WarrantyStatusFilter } from '@/src/types';
import { getWarrantyStatus } from '@/src/utils/dateUtils';
import { WarrantyCard } from '@/src/components/WarrantyCard';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

const FILTER_OPTIONS: WarrantyStatusFilter[] = [
  'Todas',
  'Ativas',
  'Vencendo',
  'Expiradas',
];

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();

  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [selectedFilter, setSelectedFilter] = useState<WarrantyStatusFilter>('Todas');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadWarranties = useCallback(
    async (showLoader = true) => {
      if (!user) return;
      try {
        if (showLoader) setIsLoading(true);
        const items = await storageService.getWarrantiesByUser(user.id);
        setWarranties(items);
      } catch (error) {
        console.error('Erro ao carregar garantias:', error);
        Alert.alert(
          'Erro ao Carregar',
          'Não foi possível carregar suas garantias salvas.'
        );
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadWarranties(true);
    }, [loadWarranties])
  );

  const counts = useMemo(() => {
    let active = 0;
    let expiring = 0;
    let expired = 0;

    warranties.forEach((item) => {
      const status = getWarrantyStatus(item.expirationDate);
      if (status === 'Ativa') active += 1;
      else if (status === 'Vencendo em breve') expiring += 1;
      else expired += 1;
    });

    return {
      Todas: warranties.length,
      Ativas: active,
      Vencendo: expiring,
      Expiradas: expired,
    };
  }, [warranties]);

  const filteredWarranties = useMemo(() => {
    if (selectedFilter === 'Todas') {
      return warranties;
    }
    return warranties.filter((item) => {
      const status = getWarrantyStatus(item.expirationDate);
      if (selectedFilter === 'Ativas') return status === 'Ativa';
      if (selectedFilter === 'Vencendo') return status === 'Vencendo em breve';
      return status === 'Expirada';
    });
  }, [warranties, selectedFilter]);

  function handleOpenDetails(warrantyId: string) {
    router.push(`/warranty/${warrantyId}`);
  }

  function handleRefresh() {
    setIsRefreshing(true);
    loadWarranties(false);
  }

  const firstName = user?.name.split(' ')[0] ?? 'Usuário';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>Olá, {firstName}</Text>
          <Text style={styles.title}>Meu Acervo de Garantia</Text>
        </View>

        <TouchableOpacity
          style={styles.quickAddButton}
          onPress={() => router.push('/(tabs)/add')}
          activeOpacity={0.85}
        >
          <Ionicons name="add" size={22} color={COLORS.white} />
        </TouchableOpacity>
      </View>

      <View style={styles.filtersContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersScroll}
        >
          {FILTER_OPTIONS.map((filter) => {
            const isSelected = selectedFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[
                  styles.filterChip,
                  isSelected && styles.filterChipSelected,
                ]}
                onPress={() => setSelectedFilter(filter)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.filterLabel,
                    isSelected && styles.filterLabelSelected,
                  ]}
                >
                  {filter}
                </Text>
                <View
                  style={[
                    styles.countPill,
                    isSelected && styles.countPillSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.countText,
                      isSelected && styles.countTextSelected,
                    ]}
                  >
                    {counts[filter]}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.centerState}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Buscando suas garantias...</Text>
        </View>
      ) : (
        <FlatList
          data={filteredWarranties}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <WarrantyCard warranty={item} onPress={handleOpenDetails} />
          )}
          contentContainerStyle={[
            styles.listContent,
            filteredWarranties.length === 0 && styles.emptyListContent,
          ]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyCard}>
              <View style={styles.emptyIconCircle}>
                <Ionicons
                  name="document-text-outline"
                  size={34}
                  color={COLORS.primary}
                />
              </View>
              <Text style={styles.emptyTitle}>
                {selectedFilter === 'Todas'
                  ? 'Nenhuma garantia cadastrada'
                  : `Nenhum item em "${selectedFilter}"`}
              </Text>
              <Text style={styles.emptySubtitle}>
                {selectedFilter === 'Todas'
                  ? 'Cadastre seu primeiro produto e anexe a foto da nota fiscal para acompanhar os prazos.'
                  : 'Altere o filtro acima ou adicione um novo registro ao seu acervo.'}
              </Text>

              {selectedFilter === 'Todas' ? (
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={() => router.push('/(tabs)/add')}
                >
                  <Ionicons name="add-circle-outline" size={18} color={COLORS.white} />
                  <Text style={styles.emptyActionText}>Cadastrar Primeira Garantia</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  style={styles.clearFilterBtn}
                  onPress={() => setSelectedFilter('Todas')}
                >
                  <Text style={styles.clearFilterText}>Mostrar Todas</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  greeting: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  quickAddButton: {
    width: 44,
    height: 44,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
  },
  filtersContainer: {
    paddingBottom: SPACING.sm + 4,
  },
  filtersScroll: {
    paddingHorizontal: SPACING.lg,
    gap: SPACING.sm,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.full,
    paddingVertical: 8,
    paddingHorizontal: 14,
    gap: 6,
  },
  filterChipSelected: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterLabelSelected: {
    color: COLORS.white,
  },
  countPill: {
    backgroundColor: COLORS.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
  },
  countPillSelected: {
    backgroundColor: 'rgba(255,255,255,0.22)',
  },
  countText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  countTextSelected: {
    color: COLORS.white,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  listContent: {
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xl,
  },
  emptyListContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 19,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md + 4,
    paddingVertical: 12,
    borderRadius: RADIUS.md,
    marginTop: SPACING.md + 4,
    gap: 8,
  },
  emptyActionText: {
    color: COLORS.white,
    fontSize: 14,
    fontWeight: '700',
  },
  clearFilterBtn: {
    marginTop: SPACING.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
  },
  clearFilterText: {
    color: COLORS.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
