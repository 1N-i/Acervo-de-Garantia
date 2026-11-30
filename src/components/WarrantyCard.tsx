import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Warranty } from '@/src/types';
import {
  formatRemainingDaysLabel,
  getWarrantyStatus,
  isoToBrDate,
} from '@/src/utils/dateUtils';
import { StatusBadge } from '@/src/components/StatusBadge';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

interface WarrantyCardProps {
  warranty: Warranty;
  onPress: (warrantyId: string) => void;
}

export function WarrantyCard({ warranty, onPress }: WarrantyCardProps) {
  const status = getWarrantyStatus(warranty.expirationDate);
  const remainingLabel = formatRemainingDaysLabel(warranty.expirationDate);

  return (
    <TouchableOpacity
      style={styles.card}
      onPress={() => onPress(warranty.id)}
      activeOpacity={0.75}
    >
      <View style={styles.topRow}>
        {warranty.imageUri ? (
          <Image source={{ uri: warranty.imageUri }} style={styles.thumbnail} />
        ) : (
          <View style={styles.placeholderThumbnail}>
            <Ionicons name="receipt-outline" size={24} color={COLORS.primary} />
          </View>
        )}

        <View style={styles.infoColumn}>
          <Text style={styles.productName} numberOfLines={1}>
            {warranty.productName}
          </Text>
          <View style={styles.storeRow}>
            <Ionicons name="storefront-outline" size={14} color={COLORS.textSecondary} />
            <Text style={styles.storeName} numberOfLines={1}>
              {warranty.storeName}
            </Text>
          </View>
          <Text style={styles.expirationDate}>
            Válida até: <Text style={styles.boldDate}>{isoToBrDate(warranty.expirationDate)}</Text>
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
      </View>

      <View style={styles.footerRow}>
        <StatusBadge status={status} />
        <Text style={styles.remainingText}>{remainingLabel}</Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.sm + 4,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 4,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surfaceMuted,
  },
  placeholderThumbnail: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoColumn: {
    flex: 1,
    gap: 3,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  storeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  storeName: {
    fontSize: 13,
    color: COLORS.textSecondary,
    flex: 1,
  },
  expirationDate: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  boldDate: {
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm + 4,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  remainingText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
});
