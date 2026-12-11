import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { create } from 'zustand';
import i18n from '../../lib/i18n';
import { requireSupabase } from '../../lib/supabase';

const TOKEN_KEY = 'gezgin.pushToken';
export const PUSH_CARD_DISMISSED_KEY = 'gezgin.pushCardDismissed';

/** Expo Go on Android cannot receive remote notifications (since SDK 53); a development build can. */
export function pushSupported(): boolean {
  if (Platform.OS === 'ios') return true;
  if (Platform.OS === 'android') return Constants.executionEnvironment !== 'storeClient';
  return false;
}

export type PushPermission = 'granted' | 'denied' | 'undetermined';

export async function getPushPermission(): Promise<PushPermission> {
  const p = await Notifications.getPermissionsAsync();
  return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
}

/** Gets this phone's Expo push token and stores it on the server for the signed-in account. */
export async function registerThisDevice(): Promise<void> {
  const projectId: unknown = Constants.expoConfig?.extra?.eas?.projectId;
  if (typeof projectId !== 'string') throw new Error('missing EAS projectId');
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  const { error } = await requireSupabase().rpc('register_push_token', { p_token: token, p_platform: Platform.OS === 'ios' ? 'ios' : 'android' });
  if (error) throw error;
  await AsyncStorage.setItem(TOKEN_KEY, token).catch(() => undefined);
  await syncPushLanguage(i18n.language);
}

/** Tells the server which language this phone's notifications should be written in (Turkish or English). */
export async function syncPushLanguage(language: string): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
  if (!token) return;
  const { error } = await requireSupabase().rpc('set_push_token_locale', { p_token: token, p_locale: language === 'tr' ? 'tr' : 'en' });
  if (error) throw error;
}

/** Asks for permission (iPhone shows its dialog only once) and registers the phone. */
export async function enablePush(): Promise<PushPermission> {
  const req = await Notifications.requestPermissionsAsync();
  const status: PushPermission = req.granted ? 'granted' : req.canAskAgain ? 'undetermined' : 'denied';
  if (status === 'granted') await registerThisDevice();
  return status;
}

/** Called before signing out, so the next account on this phone does not get this one's notifications. */
export async function unregisterThisDevice(): Promise<void> {
  const token = await AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
  if (!token) return;
  await requireSupabase().rpc('unregister_push_token', { p_token: token });
  await AsyncStorage.removeItem(TOKEN_KEY).catch(() => undefined);
}

/** The chat currently on screen: its message notifications are not shown as a banner. */
export const useOpenChat = create<{ conversationId: string | null; set: (id: string | null) => void }>()((set) => ({
  conversationId: null,
  set: (conversationId) => set({ conversationId }),
}));

/** Only app routes are followed from a notification (its data is not trusted). */
export function safePath(data: unknown): string | null {
  const path = data && typeof data === 'object' ? (data as { path?: unknown }).path : null;
  if (typeof path !== 'string') return null;
  return /^\/(chat\/[0-9a-f-]{36}|message-requests|notifications)$/.test(path) ? path : null;
}
