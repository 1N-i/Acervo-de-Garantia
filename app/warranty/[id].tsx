import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/contexts/AuthContext';
import { storageService } from '@/src/services/storageService';
import { Warranty } from '@/src/types';
import {
  applyDateMask,
  brDateToIso,
  formatRemainingDaysLabel,
  getWarrantyStatus,
  isValidBrazilianDate,
  isoToBrDate,
} from '@/src/utils/dateUtils';
import { StatusBadge } from '@/src/components/StatusBadge';
import { CustomInput } from '@/src/components/CustomInput';
import { ImageAttachmentPicker } from '@/src/components/ImageAttachmentPicker';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

export default function WarrantyDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user } = useAuth();
  const router = useRouter();

  const [warranty, setWarranty] = useState<Warranty | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Estados do formulário de edição
  const [productName, setProductName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [purchaseDate, setPurchaseDate] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | undefined>(undefined);
  const [errors, setErrors] = useState<{
    productName?: string;
    storeName?: string;
    purchaseDate?: string;
    expirationDate?: string;
  }>({});

  useEffect(() => {
    let isMounted = true;

    async function loadWarrantyDetails() {
      if (!user || !id) return;
      try {
        setIsLoading(true);
        const found = await storageService.getWarrantyById(id, user.id);
        if (!isMounted) return;

        if (!found) {
          Alert.alert('Não Encontrado', 'Este registro de garantia não existe mais.', [
            { text: 'Voltar', onPress: () => router.back() },
          ]);
          return;
        }

        setWarranty(found);
        populateFormFields(found);
      } catch (error) {
        console.error('Erro ao carregar detalhes da garantia:', error);
        Alert.alert('Erro', 'Não foi possível carregar os detalhes desta garantia.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadWarrantyDetails();
    return () => {
      isMounted = false;
    };
  }, [id, user, router]);

  function populateFormFields(item: Warranty) {
    setProductName(item.productName);
    setStoreName(item.storeName);
    setPurchaseDate(isoToBrDate(item.purchaseDate));
    setExpirationDate(isoToBrDate(item.expirationDate));
    setNotes(item.notes);
    setImageUri(item.imageUri);
    setErrors({});
  }

  function handleCancelEdit() {
    if (warranty) {
      populateFormFields(warranty);
    }
    setIsEditing(false);
  }

  function validateEditForm(): boolean {
    const nextErrors: typeof errors = {};
    let valid = true;

    if (!productName.trim()) {
      nextErrors.productName = 'Informe o nome do produto.';
      valid = false;
    }

    if (!storeName.trim()) {
      nextErrors.storeName = 'Informe a loja.';
      valid = false;
    }

    if (!isValidBrazilianDate(purchaseDate)) {
      nextErrors.purchaseDate = 'Data inválida (DD/MM/AAAA).';
      valid = false;
    }

    if (!isValidBrazilianDate(expirationDate)) {
      nextErrors.expirationDate = 'Data limite inválida (DD/MM/AAAA).';
      valid = false;
    } else if (isValidBrazilianDate(purchaseDate)) {
      if (brDateToIso(expirationDate) < brDateToIso(purchaseDate)) {
        nextErrors.expirationDate =
          'A data limite não pode ser anterior à data da compra.';
        valid = false;
      }
    }

    setErrors(nextErrors);
    return valid;
  }

  async function handleSaveChanges() {
    if (!user || !warranty) return;
    if (!validateEditForm()) return;

    try {
      setIsSaving(true);
      const updated = await storageService.updateWarranty(warranty.id, user.id, {
        productName,
        storeName,
        purchaseDate: brDateToIso(purchaseDate),
        expirationDate: brDateToIso(expirationDate),
        notes,
        imageUri,
      });

      setWarranty(updated);
      setIsEditing(false);
      Alert.alert('Atualizado', 'As alterações da garantia foram salvas com sucesso.');
    } catch (error) {
      console.error('Erro ao atualizar garantia:', error);
      Alert.alert('Erro', 'Não foi possível salvar as alterações.');
    } finally {
      setIsSaving(false);
    }
  }

  function handleConfirmDelete() {
    if (!user || !warranty) return;

    Alert.alert(
      'Excluir Garantia',
      `Tem certeza que deseja excluir "${warranty.productName}" permanentemente?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              setIsSaving(true);
              await storageService.deleteWarranty(warranty.id, user.id);
              router.back();
            } catch (error) {
              console.error('Erro ao excluir garantia:', error);
              Alert.alert('Erro', 'Não foi possível excluir o registro.');
              setIsSaving(false);
            }
          },
        },
      ]
    );
  }

  if (isLoading) {
    return (
      <View style={styles.centerState}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Carregando detalhes...</Text>
      </View>
    );
  }

  if (!warranty) {
    return null;
  }

  const status = getWarrantyStatus(warranty.expirationDate);
  const remainingText = formatRemainingDaysLabel(warranty.expirationDate);

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {isEditing ? (
            <View style={styles.card}>
              <Text style={styles.editHeaderTitle}>Editar Informações</Text>

              <CustomInput
                label="Nome do Produto *"
                iconName="cube-outline"
                value={productName}
                onChangeText={(text) => {
                  setProductName(text);
                  if (errors.productName) {
                    setErrors((prev) => ({ ...prev, productName: undefined }));
                  }
                }}
                error={errors.productName}
              />

              <CustomInput
                label="Loja / Estabelecimento *"
                iconName="storefront-outline"
                value={storeName}
                onChangeText={(text) => {
                  setStoreName(text);
                  if (errors.storeName) {
                    setErrors((prev) => ({ ...prev, storeName: undefined }));
                  }
                }}
                error={errors.storeName}
              />

              <CustomInput
                label="Data da Compra *"
                iconName="calendar-outline"
                keyboardType="numeric"
                maxLength={10}
                value={purchaseDate}
                onChangeText={(text) => {
                  setPurchaseDate(applyDateMask(text));
                  if (errors.purchaseDate) {
                    setErrors((prev) => ({ ...prev, purchaseDate: undefined }));
                  }
                }}
                error={errors.purchaseDate}
              />

              <CustomInput
                label="Data Limite da Garantia *"
                iconName="hourglass-outline"
                keyboardType="numeric"
                maxLength={10}
                value={expirationDate}
                onChangeText={(text) => {
                  setExpirationDate(applyDateMask(text));
                  if (errors.expirationDate) {
                    setErrors((prev) => ({ ...prev, expirationDate: undefined }));
                  }
                }}
                error={errors.expirationDate}
              />

              <ImageAttachmentPicker
                imageUri={imageUri}
                onChangeImage={setImageUri}
              />

              <CustomInput
                label="Observações"
                iconName="document-text-outline"
                multiline
                value={notes}
                onChangeText={setNotes}
              />

              <View style={styles.editActionsRow}>
                <TouchableOpacity
                  style={styles.cancelEditButton}
                  onPress={handleCancelEdit}
                  disabled={isSaving}
                >
                  <Text style={styles.cancelEditText}>Cancelar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.saveEditButton, isSaving && styles.buttonDisabled]}
                  onPress={handleSaveChanges}
                  disabled={isSaving}
                >
                  {isSaving ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <Text style={styles.saveEditText}>Salvar Alterações</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <>
              <View style={styles.card}>
                <View style={styles.statusHeader}>
                  <StatusBadge status={status} />
                  <Text style={styles.remainingBadgeText}>{remainingText}</Text>
                </View>

                <Text style={styles.productTitle}>{warranty.productName}</Text>

                <View style={styles.detailRow}>
                  <Ionicons name="storefront-outline" size={18} color={COLORS.primary} />
                  <View style={styles.detailTextGroup}>
                    <Text style={styles.detailLabel}>Loja / Estabelecimento</Text>
                    <Text style={styles.detailValue}>{warranty.storeName}</Text>
                  </View>
                </View>

                <View style={styles.datesBox}>
                  <View style={styles.dateColumn}>
                    <Text style={styles.detailLabel}>Data da Compra</Text>
                    <Text style={styles.dateValue}>
                      {isoToBrDate(warranty.purchaseDate)}
                    </Text>
                  </View>

                  <View style={styles.verticalDivider} />

                  <View style={styles.dateColumn}>
                    <Text style={styles.detailLabel}>Válida Até</Text>
                    <Text style={styles.dateValueHighlight}>
                      {isoToBrDate(warranty.expirationDate)}
                    </Text>
                  </View>
                </View>

                <View style={styles.notesSection}>
                  <Text style={styles.detailLabel}>Observações</Text>
                  <Text style={styles.notesText}>
                    {warranty.notes
                      ? warranty.notes
                      : 'Nenhuma observação registrada para este item.'}
                  </Text>
                </View>
              </View>

              <View style={styles.card}>
                <Text style={styles.attachmentTitle}>Nota Fiscal / Foto Anexada</Text>
                {warranty.imageUri ? (
                  <Image
                    source={{ uri: warranty.imageUri }}
                    style={styles.fullAttachmentImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.noImageBox}>
                    <Ionicons name="image-outline" size={30} color={COLORS.textMuted} />
                    <Text style={styles.noImageText}>
                      Nenhuma imagem anexada. Toque em "Editar" para adicionar uma foto.
                    </Text>
                  </View>
                )}
              </View>

              <View style={styles.bottomActions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => setIsEditing(true)}
                  activeOpacity={0.85}
                >
                  <Ionicons name="create-outline" size={20} color={COLORS.white} />
                  <Text style={styles.editButtonText}>Editar Garantia</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={handleConfirmDelete}
                  disabled={isSaving}
                  activeOpacity={0.85}
                >
                  <Ionicons name="trash-outline" size={20} color={COLORS.danger} />
                  <Text style={styles.deleteButtonText}>Excluir</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  centerState: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  statusHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  remainingBadgeText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  productTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: SPACING.md,
  },
  detailTextGroup: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  datesBox: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  dateColumn: {
    flex: 1,
    alignItems: 'center',
  },
  verticalDivider: {
    width: 1,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.sm,
  },
  dateValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  dateValueHighlight: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 2,
  },
  notesSection: {
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
    paddingTop: SPACING.md,
  },
  notesText: {
    fontSize: 14,
    color: COLORS.textPrimary,
    lineHeight: 21,
    marginTop: 4,
  },
  attachmentTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm + 4,
  },
  fullAttachmentImage: {
    width: '100%',
    height: 250,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  noImageBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  noImageText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
  bottomActions: {
    flexDirection: 'row',
    gap: SPACING.sm + 4,
  },
  editButton: {
    flex: 2,
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editButtonText: {
    color: COLORS.white,
    fontSize: 15,
    fontWeight: '700',
  },
  deleteButton: {
    flex: 1,
    backgroundColor: COLORS.dangerSoft,
    borderWidth: 1,
    borderColor: COLORS.dangerBorder,
    borderRadius: RADIUS.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  deleteButtonText: {
    color: COLORS.danger,
    fontSize: 15,
    fontWeight: '700',
  },
  editHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  editActionsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 4,
    marginTop: SPACING.xs,
  },
  cancelEditButton: {
    flex: 1,
    height: 50,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceMuted,
  },
  cancelEditText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  saveEditButton: {
    flex: 2,
    height: 50,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveEditText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.white,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
});
