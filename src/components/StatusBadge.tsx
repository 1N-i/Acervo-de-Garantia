import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WarrantyStatus } from '@/src/types';
import { COLORS, RADIUS, SPACING } from '@/src/constants/theme';

interface StatusBadgeProps {
  status: WarrantyStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = getStatusVisualConfig(status);

  return (
    <View
      style={[
        styles.badge,
        {
          backgroundColor: config.backgroundColor,
          borderColor: config.borderColor,
        },
      ]}
    >
      <Ionicons name={config.icon} size={14} color={config.textColor} />
      <Text style={[styles.label, { color: config.textColor }]}>{status}</Text>
    </View>
  );
}

function getStatusVisualConfig(status: WarrantyStatus) {
  switch (status) {
    case 'Ativa':
      return {
        backgroundColor: COLORS.successSoft,
        borderColor: COLORS.successBorder,
        textColor: COLORS.success,
        icon: 'checkmark-circle' as const,
      };
    case 'Vencendo em breve':
      return {
        backgroundColor: COLORS.warningSoft,
        borderColor: COLORS.warningBorder,
        textColor: COLORS.warning,
        icon: 'alert-circle' as const,
      };
    case 'Expirada':
      return {
        backgroundColor: COLORS.dangerSoft,
        borderColor: COLORS.dangerBorder,
        textColor: COLORS.danger,
        icon: 'close-circle' as const,
      };
  }
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: SPACING.xs,
    borderRadius: RADIUS.full,
    borderWidth: 1,
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
});
