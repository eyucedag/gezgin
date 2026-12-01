import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { InlineMessage, LoadingState, Screen } from '../../components/ui';
import { useRoles } from '../../features/places/api';
import { useTheme } from '../../theme';

/** Admin area. The server enforces permissions; this gate only avoids showing screens that would fail. */
export default function AdminLayout() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const roles = useRoles();
  if (roles.isPending) return <LoadingState />;
  if (!roles.data?.includes('admin'))
    return (
      <Screen>
        <InlineMessage tone="danger" text={tr('admin.notAdmin')} />
      </Screen>
    );
  return (
    <Stack
      screenOptions={{
        headerTitleStyle: { fontFamily: t.fontFamily.semibold },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: t.colors.background },
      }}
    >
      <Stack.Screen name="index" options={{ title: tr('admin.title') }} />
      <Stack.Screen name="submissions" options={{ title: tr('admin.pending') }} />
      <Stack.Screen name="submission/[id]" options={{ title: tr('admin.detail.title') }} />
      <Stack.Screen name="photos" options={{ title: tr('admin.photosPending') }} />
      <Stack.Screen name="photo/[id]" options={{ title: tr('admin.photoDetail.title') }} />
      <Stack.Screen name="feedback/index" options={{ title: tr('admin.feedbackAll') }} />
      <Stack.Screen name="feedback/[id]" options={{ title: tr('admin.feedbackDetail.title') }} />
      <Stack.Screen name="place-reports/index" options={{ title: tr('admin.placeReports.title') }} />
      <Stack.Screen name="place-reports/[id]" options={{ title: tr('admin.placeReports.detailTitle') }} />
    </Stack>
  );
}
