import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect } from 'react';
import i18n from '../../lib/i18n';
import { getPushPermission, pushSupported, registerThisDevice, safePath, syncPushLanguage, useOpenChat } from './push';

export const pushKeys = { permission: ['push', 'permission'] as const };

/** Permission state for the Settings section and the Messages card ('unsupported' on Android Expo Go). */
export function usePushPermission() {
  return useQuery({
    queryKey: pushKeys.permission,
    queryFn: async () => (pushSupported() ? getPushPermission() : ('unsupported' as const)),
  });
}

export function useRefreshPushPermission() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: pushKeys.permission });
}

/**
 * Mounted once at the root while signed in: re-registers the phone when permission was already given (tokens can
 * change), shows banners in the foreground (except for the chat on screen) and opens the right screen on tap.
 */
export function usePushBootstrap(enabled: boolean) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled || !pushSupported()) return;
    Notifications.setNotificationHandler({
      handleNotification: async (n) => {
        const path = safePath(n.request.content.data);
        const open = useOpenChat.getState().conversationId;
        const hide = !!open && path === `/chat/${open}`;
        return { shouldShowBanner: !hide, shouldShowList: !hide, shouldPlaySound: !hide, shouldSetBadge: false };
      },
    });
    void getPushPermission()
      .then((p) => (p === 'granted' ? registerThisDevice() : undefined))
      .catch(() => undefined);
    const open = (r: Notifications.NotificationResponse) => {
      const path = safePath(r.notification.request.content.data);
      if (path) router.push(path as Parameters<typeof router.push>[0]);
    };
    // Opened by tapping a notification while the app was closed.
    void Notifications.getLastNotificationResponseAsync()
      .then((r) => {
        if (r) {
          open(r);
          void Notifications.clearLastNotificationResponseAsync();
        }
      })
      .catch(() => undefined);
    const sub = Notifications.addNotificationResponseReceivedListener(open);
    // Switching the app language (Settings) also switches the language of this phone's notifications.
    const onLanguage = (lng: string) => void syncPushLanguage(lng).catch(() => undefined);
    i18n.on('languageChanged', onLanguage);
    // A notification arriving while the app is open refreshes the unread counts (Messages tab badge, bell).
    const received = Notifications.addNotificationReceivedListener(() => {
      void qc.invalidateQueries({ queryKey: ['messages'] });
      void qc.invalidateQueries({ queryKey: ['notifications'] });
      void qc.invalidateQueries({ queryKey: ['routes', 'active-ids'] });
    });
    return () => {
      sub.remove();
      received.remove();
      i18n.off('languageChanged', onLanguage);
    };
  }, [enabled, qc]);
}
