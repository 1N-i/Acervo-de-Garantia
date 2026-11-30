import React, { ComponentRef, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/src/contexts/AuthContext';
import { storageService } from '@/src/services/storageService';
import {
  applyDateMask,
  brDateToIso,
  isValidBrazilianDate,
  isoToBrDate,
} from '@/src/utils/dateUtils';
import { showInfoAlert } from '@/src/utils/alertUtils';
import { CustomInput } from '@/src/components/CustomInput';
import { ImageAttachmentPicker } from '@/src/components/ImageAttachmentPicker';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

export default function AddWarrantyScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const redirectTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
  const [isSaving, setIsSaving] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) {
        clearTimeout(redirectTimerRef.current);
      }
    };
  }, []);

  function applyQuickExpirationMonths(monthsToAdd: number) {
    let baseDate = new Date();

    if (isValidBrazilianDate(purchaseDate)) {
      const [day, month, year] = purchaseDate.split('/').map(Number);
      baseDate = new Date(year, month - 1, day);
    } else {
      const todayIso = `${baseDate.getFullYear()}-${String(
        baseDate.getMonth() + 1
      ).padStart(2, '0')}-${String(baseDate.getDate()).padStart(2, '0')}`;
      setPurchaseDate(isoToBrDate(todayIso));
    }

    const targetDate = new Date(baseDate);
    targetDate.setMonth(targetDate.getMonth() + monthsToAdd);

    const targetIso = `${targetDate.getFullYear()}-${String(
      targetDate.getMonth() + 1
    ).padStart(2, '0')}-${String(targetDate.getDate()).padStart(2, '0')}`;

    setExpirationDate(isoToBrDate(targetIso));
    setErrors((prev) => ({
      ...prev,
      purchaseDate: undefined,
      expirationDate: undefined,
    }));
  }

  function validateForm(): boolean {
    const nextErrors: typeof errors = {};
    let valid = true;

    if (!productName.trim()) {
      nextErrors.productName = 'Informe o nome do produto.';
      valid = false;
    }

    if (!storeName.trim()) {
      nextErrors.storeName = 'Informe a loja onde o produto foi adquirido.';
      valid = false;
    }

    if (!isValidBrazilianDate(purchaseDate)) {
      nextErrors.purchaseDate = 'Data inválida. Use o formato DD/MM/AAAA.';
      valid = false;
    }

    if (!isValidBrazilianDate(expirationDate)) {
      nextErrors.expirationDate = 'Data limite inválida. Use DD/MM/AAAA.';
      valid = false;
    } else if (isValidBrazilianDate(purchaseDate)) {
      const purchaseIso = brDateToIso(purchaseDate);
      const expirationIso = brDateToIso(expirationDate);
      if (expirationIso < purchaseIso) {
        nextErrors.expirationDate =
          'A data limite não pode ser anterior à data da compra.';
        valid = false;
      }
    }

    setErrors(nextErrors);
    return valid;
  }

  function resetForm() {
    setProductName('');
    setStoreName('');
    setPurchaseDate('');
    setExpirationDate('');
    setNotes('');
    setImageUri(undefined);
    setErrors({});
  }

  async function handleSaveWarranty() {
    if (!user) return;
    if (!validateForm()) return;

    try {
      setIsSaving(true);
      const savedProductName = productName.trim();

      await storageService.createWarranty(user.id, {
        productName: savedProductName,
        storeName,
        purchaseDate: brDateToIso(purchaseDate),
        expirationDate: brDateToIso(expirationDate),
        notes,
        imageUri,
      });

      resetForm();
      setSuccessMessage(
        `Garantia de "${savedProductName}" salva com sucesso! Redirecionando para sua lista...`
      );
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });

      redirectTimerRef.current = setTimeout(() => {
        setSuccessMessage('');
        router.replace('/(tabs)');
      }, 1300);
    } catch (error) {
      console.error('Erro ao salvar garantia:', error);
      showInfoAlert(
        'Erro ao Salvar',
        'Não foi possível salvar os dados da garantia. Tente novamente.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.title}>Nova Garantia</Text>
            <Text style={styles.subtitle}>
              Registre os dados da compra e anexe a foto da nota fiscal ou do produto.
            </Text>
          </View>

          {successMessage ? (
            <View style={styles.successBanner}>
              <Ionicons name="checkmark-circle" size={22} color={COLORS.success} />
              <View style={styles.successTextContainer}>
                <Text style={styles.successBannerTitle}>Salvo no Acervo!</Text>
                <Text style={styles.successBannerText}>{successMessage}</Text>
              </View>
            </View>
          ) : null}

          <View style={styles.card}>
            <CustomInput
              label="Nome do Produto *"
              placeholder="Ex: Smart TV Samsung 50 4K"
              iconName="cube-outline"
              value={productName}
              onChangeText={(text) => {
                setProductName(text);
                if (successMessage) setSuccessMessage('');
                if (errors.productName) {
                  setErrors((prev) => ({ ...prev, productName: undefined }));
                }
              }}
              error={errors.productName}
            />

            <CustomInput
              label="Loja / Estabelecimento *"
              placeholder="Ex: Amazon, Kabum, Loja Física"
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
              placeholder="DD/MM/AAAA"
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
              placeholder="DD/MM/AAAA"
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

            <View style={styles.quickPresetsRow}>
              <Text style={styles.quickPresetsLabel}>Atalhos:</Text>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyQuickExpirationMonths(3)}
              >
                <Text style={styles.presetChipText}>+3 meses</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyQuickExpirationMonths(12)}
              >
                <Text style={styles.presetChipText}>+1 ano</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.presetChip}
                onPress={() => applyQuickExpirationMonths(24)}
              >
                <Text style={styles.presetChipText}>+2 anos</Text>
              </TouchableOpacity>
            </View>

            <ImageAttachmentPicker
              imageUri={imageUri}
              onChangeImage={setImageUri}
            />

            <CustomInput
              label="Observações (Opcional)"
              placeholder="Número de série, protocolo, condições de troca..."
              iconName="document-text-outline"
              multiline
              value={notes}
              onChangeText={setNotes}
            />

            <TouchableOpacity
              style={[styles.saveButton, isSaving && styles.buttonDisabled]}
              onPress={handleSaveWarranty}
              disabled={isSaving}
              activeOpacity={0.85}
            >
              {isSaving ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={20} color={COLORS.white} />
                  <Text style={styles.saveButtonText}>Salvar Garantia</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xl,
  },
  header: {
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    lineHeight: 19,
  },
  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.successSoft,
    borderWidth: 1,
    borderColor: COLORS.successBorder,
    borderRadius: RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    gap: 10,
  },
  successTextContainer: {
    flex: 1,
  },
  successBannerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.success,
  },
  successBannerText: {
    fontSize: 13,
    color: COLORS.textPrimary,
    marginTop: 2,
    lineHeight: 18,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  quickPresetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: -6,
    marginBottom: SPACING.md,
  },
  quickPresetsLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  presetChip: {
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  presetChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  saveButton: {
    backgroundColor: COLORS.primary,
    borderRadius: RADIUS.md,
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: SPACING.xs,
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  saveButtonText: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
});
