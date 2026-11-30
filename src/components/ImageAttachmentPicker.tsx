import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { showConfirmDialog, showInfoAlert } from '@/src/utils/alertUtils';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

interface ImageAttachmentPickerProps {
  imageUri?: string;
  onChangeImage: (uri: string | undefined) => void;
}

export function ImageAttachmentPicker({
  imageUri,
  onChangeImage,
}: ImageAttachmentPickerProps) {
  const [isPicking, setIsPicking] = useState(false);

  async function handleTakePhoto() {
    try {
      setIsPicking(true);

      if (Platform.OS === 'web') {
        showInfoAlert(
          'Câmera no Navegador',
          'Em navegadores desktop, o sistema abrirá o seletor de arquivos. No celular (Expo Go), a câmera nativa será aberta diretamente.',
          () => {
            void handlePickFromGallery();
          }
        );
        return;
      }

      const permission = await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        showInfoAlert(
          'Permissão Necessária',
          'Precisamos de acesso à câmera para fotografar a nota fiscal ou o produto.'
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        onChangeImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Erro ao abrir câmera:', error);
      showInfoAlert(
        'Erro na Câmera',
        'Não foi possível capturar a imagem. Verifique se o dispositivo possui câmera ativa.'
      );
    } finally {
      setIsPicking(false);
    }
  }

  async function handlePickFromGallery() {
    try {
      setIsPicking(true);

      if (Platform.OS !== 'web') {
        const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

        if (!permission.granted) {
          showInfoAlert(
            'Permissão Necessária',
            'Precisamos de acesso à galeria de fotos para anexar a imagem.'
          );
          return;
        }
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        quality: 0.8,
      });

      if (!result.canceled && result.assets.length > 0) {
        onChangeImage(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Erro ao abrir galeria:', error);
      showInfoAlert(
        'Erro na Galeria',
        'Não foi possível selecionar a imagem da galeria.'
      );
    } finally {
      setIsPicking(false);
    }
  }

  function handleRemoveImage() {
    showConfirmDialog(
      'Remover Anexo',
      'Deseja remover a foto da nota fiscal / produto?',
      () => onChangeImage(undefined),
      'Remover'
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Nota Fiscal ou Foto do Produto (Opcional)</Text>

      {isPicking ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="small" color={COLORS.primary} />
          <Text style={styles.loadingText}>Processando imagem...</Text>
        </View>
      ) : imageUri ? (
        <View style={styles.previewCard}>
          <Image source={{ uri: imageUri }} style={styles.previewImage} resizeMode="cover" />
          <View style={styles.previewActions}>
            <TouchableOpacity
              style={styles.secondaryActionBtn}
              onPress={handlePickFromGallery}
            >
              <Ionicons name="images-outline" size={16} color={COLORS.primary} />
              <Text style={styles.secondaryActionText}>Trocar Foto</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.removeActionBtn}
              onPress={handleRemoveImage}
            >
              <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
              <Text style={styles.removeActionText}>Remover</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View style={styles.buttonsRow}>
          <TouchableOpacity
            style={styles.pickerButton}
            onPress={handleTakePhoto}
            activeOpacity={0.8}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="camera-outline" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.pickerButtonTitle}>Tirar Foto</Text>
            <Text style={styles.pickerButtonSubtitle}>
              {Platform.OS === 'web' ? 'Câmera (Mobile)' : 'Usar câmera'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.pickerButton}
            onPress={handlePickFromGallery}
            activeOpacity={0.8}
          >
            <View style={styles.iconCircle}>
              <Ionicons name="image-outline" size={22} color={COLORS.primary} />
            </View>
            <Text style={styles.pickerButtonTitle}>Galeria</Text>
            <Text style={styles.pickerButtonSubtitle}>Escolher arquivo</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 8,
  },
  buttonsRow: {
    flexDirection: 'row',
    gap: SPACING.sm + 4,
  },
  pickerButton: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: COLORS.primaryLight,
    borderRadius: RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  pickerButtonTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  pickerButtonSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  loadingBox: {
    height: 110,
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  previewCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  previewImage: {
    width: '100%',
    height: 190,
    backgroundColor: COLORS.surfaceMuted,
  },
  previewActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.sm + 4,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: SPACING.sm,
  },
  secondaryActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.primarySoft,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 6,
  },
  secondaryActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  removeActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.dangerSoft,
    paddingVertical: 8,
    borderRadius: RADIUS.sm,
    gap: 6,
  },
  removeActionText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.danger,
  },
});
