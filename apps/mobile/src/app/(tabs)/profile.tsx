import { localeTag } from '../../lib/i18n';
import { GuestPrompt } from '../../features/auth/GuestPrompt';
import { useIsGuest } from '../../features/auth/authStore';
import { Backpack, BookOpen, Footprints, Lightbulb, MapPinned, Pencil, ShieldCheck, Target, type LucideIcon } from 'lucide-react-native';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text } from '../../components/ui';
import { useAccountStatus } from '../../features/reports/api';
import { useHasAdminRole } from '../../features/places/api';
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
  const isAdmin = useHasAdminRole();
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
        <InlineMessage tone="danger" text={tr('report.restrictedBanner', { date: new Date(status.data.restrictedUntil).toLocaleString(localeTag(), { dateStyle: 'medium', timeStyle: 'short' }) })} />
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -t.spacing.md, flexGrow: 0 }} contentContainerStyle={{ gap: t.spacing.xs, paddingHorizontal: t.spacing.md }}>
        <QuickAction icon={Pencil} tint={0} label={tr('profile.quick.edit')} onPress={() => router.push('/profile-edit')} />
        <QuickAction icon={Footprints} tint={1} label={tr('profile.quick.journeys')} onPress={() => router.push('/journeys')} />
        <QuickAction icon={Backpack} tint={5} label={tr('profile.quick.equipment')} onPress={() => router.push('/equipment')} />
        <QuickAction icon={Target} tint={7} label={tr('profile.quick.goals')} onPress={() => router.push('/goals')} />
        <QuickAction icon={BookOpen} tint={6} label={tr('profile.quick.guides')} onPress={() => router.push('/guides')} />
        <QuickAction icon={MapPinned} tint={2} label={tr('profile.quick.sharing')} onPress={() => router.push('/location-sharing')} />
        <QuickAction icon={Lightbulb} tint={3} label={tr('profile.quick.submissions')} onPress={() => router.push('/submissions')} />
        {isAdmin ? <QuickAction icon={ShieldCheck} tint={4} label={tr('profile.quick.admin')} onPress={() => router.push('/admin')} /> : null}
      </ScrollView>
      {pending > 0 ? <Button label={tr('profile.requests.button', { count: pending })} fullWidth={false} onPress={() => router.push('/follow-requests')} /> : null}
      <ProfileTabs view={view.data} />
    </Screen>
  );
}

/** Small tinted pill with icon + label (profile quick actions, one scrollable row). */
function QuickAction({ icon: Icon, label, tint, onPress }: { icon: LucideIcon; label: string; tint: number; onPress: () => void }) {
  const t = useTheme();
  const c = t.colors.tints[tint % t.colors.tints.length] ?? { bg: t.colors.primarySoft, fg: t.colors.primary };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={{ top: 4, bottom: 4 }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: t.spacing.xxs,
        minHeight: 36,
        paddingHorizontal: t.spacing.sm,
        borderRadius: t.radius.chip,
        backgroundColor: c.bg,
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Icon size={16} color={c.fg} />
      <Text variant="caption" style={{ color: c.fg }} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
