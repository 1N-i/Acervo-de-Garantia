import { Alert, Platform } from 'react-native';

/**
 * Exibe um diálogo de confirmação compatível com Android, iOS e Web.
 */
export function showConfirmDialog(
  title: string,
  message: string,
  onConfirm: () => void | Promise<void>,
  confirmText = 'Confirmar'
): void {
  if (Platform.OS === 'web') {
    const confirmed = window.confirm(`${title}\n\n${message}`);
    if (confirmed) {
      void onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    {
      text: confirmText,
      style: 'destructive',
      onPress: () => {
        void onConfirm();
      },
    },
  ]);
}

/**
 * Exibe um alerta informativo compatível com Android, iOS e Web.
 */
export function showInfoAlert(
  title: string,
  message: string,
  onOk?: () => void
): void {
  if (Platform.OS === 'web') {
    window.alert(`${title}\n\n${message}`);
    if (onOk) {
      onOk();
    }
    return;
  }

  Alert.alert(title, message, [
    {
      text: 'OK',
      onPress: onOk,
    },
  ]);
}
