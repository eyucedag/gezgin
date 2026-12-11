import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { InlineMessage, LoadingState, Screen } from '../../components/ui';
import { StaffCodeScreen } from '../../features/admin/StaffCodeScreen';
import { useSessionAal } from '../../features/admin/mfa';
import { useRoles } from '../../features/places/api';
import { headerBack } from '../../features/app/HeaderBack';
import { useStackScreenOptions } from '../../features/app/stackOptions';

/** Admin area. The server enforces permissions; this gate only avoids showing screens that would fail. */
export default function AdminLayout() {
  const screenOptions = useStackScreenOptions();
  const { t: tr } = useTranslation();
  const roles = useRoles();
  const aal = useSessionAal();
  if (roles.isPending || aal.isPending) return <LoadingState />;
  if (!roles.data?.includes('admin'))
    return (
      <Screen>
        <InlineMessage tone="danger" text={tr('admin.notAdmin')} />
      </Screen>
    );
  // Staff rights need a two-step verified session (the server enforces it too).
  if (aal.data !== 'aal2') return <StaffCodeScreen />;
  return (
    <Stack
      screenOptions={screenOptions}
    >
      <Stack.Screen name="index" options={{ title: tr('admin.title'), ...headerBack }} />
      <Stack.Screen name="submissions" options={{ title: tr('admin.pending') }} />
      <Stack.Screen name="submission/[id]" options={{ title: tr('admin.detail.title') }} />
      <Stack.Screen name="photos" options={{ title: tr('admin.photosPending') }} />
      <Stack.Screen name="photo/[id]" options={{ title: tr('admin.photoDetail.title') }} />
      <Stack.Screen name="feedback/index" options={{ title: tr('admin.feedbackAll') }} />
      <Stack.Screen name="feedback/[id]" options={{ title: tr('admin.feedbackDetail.title') }} />
      <Stack.Screen name="videos" options={{ title: tr('admin.videos.title') }} />
      <Stack.Screen name="add-place" options={{ title: tr('adminAddPlace.title') }} />
      <Stack.Screen name="content-reports" options={{ title: tr('admin.contentReports.title') }} />
      <Stack.Screen name="place-reports/index" options={{ title: tr('admin.placeReports.title') }} />
      <Stack.Screen name="place-reports/[id]" options={{ title: tr('admin.placeReports.detailTitle') }} />
    </Stack>
  );
}
