import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { Backpack, Footprints, Lightbulb, MapPinned, Pencil, ShieldCheck, type LucideIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text } from '../../components/ui';
import { useAccountStatus } from '../../features/reports/api';
import { useIsAdmin } from '../../features/places/api';
import { useMyProfile } from '../../features/profile/api';
import { useFollowRequests, useProfileView } from '../../features/social/api';
import { ProfileHeader } from '../../features/social/ProfileHeader';
import { ProfileTabs } from '../../features/social/ProfileTabs';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** My profile: the same header others see, plus my own shortcuts. */
export default function ProfileTab() {
  const guest = useIsGuest();
  if (guest) return <GuestPrompt />;
  return <ProfileTabSigned />;
}

function ProfileTabSigned() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const profile = useMyProfile();
  const view = useProfileView(profile.data?.username);
  const requests = useFollowRequests();
  const isAdmin = useIsAdmin();
  const status = useAccountStatus();
  if (profile.isPending || view.isPending) return <LoadingState />;
  if (profile.isError || view.isError || !view.data)
    return <ErrorState messageKey={errorKey(profile.error ?? view.error)} onRetry={() => void view.refetch()} />;
  const pending = requests.data?.length ?? 0;
  return (
    <Screen edges={[]}>
      <ProfileHeader view={view.data} />
      {status.data?.suspended ? (
        <InlineMessage tone="danger" text={tr('report.suspendedBanner')} />
      ) : status.data?.restrictedUntil ? (
        <InlineMessage tone="danger" text={tr('report.restrictedBanner', { date: new Date(status.data.restrictedUntil).toLocaleString('tr-TR', { dateStyle: 'medium', timeStyle: 'short' }) })} />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around', rowGap: t.spacing.sm }}>
        <QuickAction icon={Pencil} tint={0} label={tr('profile.quick.edit')} onPress={() => router.push('/profile-edit')} />
        <QuickAction icon={Footprints} tint={1} label={tr('profile.quick.journeys')} onPress={() => router.push('/journeys')} />
        <QuickAction icon={Backpack} tint={5} label={tr('profile.quick.equipment')} onPress={() => router.push('/equipment')} />
        <QuickAction icon={MapPinned} tint={2} label={tr('profile.quick.sharing')} onPress={() => router.push('/location-sharing')} />
        <QuickAction icon={Lightbulb} tint={3} label={tr('profile.quick.submissions')} onPress={() => router.push('/submissions')} />
        {isAdmin ? <QuickAction icon={ShieldCheck} tint={4} label={tr('profile.quick.admin')} onPress={() => router.push('/admin')} /> : null}
      </View>
      {pending > 0 ? <Button label={tr('profile.requests.button', { count: pending })} fullWidth={false} onPress={() => router.push('/follow-requests')} /> : null}
      <ProfileTabs view={view.data} />
    </Screen>
  );
}

/** Round icon with a short label underneath (profile quick actions). */
function QuickAction({ icon: Icon, label, tint, onPress }: { icon: LucideIcon; label: string; tint: number; onPress: () => void }) {
  const t = useTheme();
  const c = t.colors.tints[tint % t.colors.tints.length] ?? { bg: t.colors.primarySoft, fg: t.colors.primary };
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ alignItems: 'center', gap: t.spacing.xxs, minWidth: 54, opacity: pressed ? 0.6 : 1 })}>
      <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.bg }}>
        <Icon size={20} color={c.fg} />
      </View>
      <Text variant="caption" tone="secondary" numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
