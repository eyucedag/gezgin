import type { TFunction } from 'i18next';
import { Alert } from 'react-native';

/**
 * The two-step "delete my account" questions (Settings and the legal update screen).
 * "Download my data first" only starts the download; the user taps delete again when ready.
 */
export function confirmDeleteAccount(tr: TFunction, actions: { exportData: () => void; deleteAccount: () => void }) {
  Alert.alert(tr('account.deleteConfirmTitle'), tr('account.deleteConfirmBody'), [
    { text: tr('common.cancel'), style: 'cancel' },
    { text: tr('account.exportFirst'), onPress: actions.exportData },
    {
      text: tr('account.deleteContinue'),
      style: 'destructive',
      onPress: () =>
        Alert.alert(tr('account.deleteFinalTitle'), tr('account.deleteFinalBody'), [
          { text: tr('common.cancel'), style: 'cancel' },
          { text: tr('account.deleteFinal'), style: 'destructive', onPress: actions.deleteAccount },
        ]),
    },
  ]);
}
