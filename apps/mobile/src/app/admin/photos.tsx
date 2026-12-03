import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Images } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, useWindowDimensions } from 'react-native';
import { EmptyState, ErrorState, LoadingState, useRefreshControl, READABLE } from '../../components/ui';
import { usePendingPhotos } from '../../features/photos/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

export default function PendingPhotos() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr } = useTranslation();
  const { width } = useWindowDimensions();
  const list = usePendingPhotos();
  const cols = 3;
  const size = Math.floor((width - t.spacing.md * 2 - t.spacing.xs * (cols - 1)) / cols);

  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  if (list.data.length === 0) return <EmptyState icon={Images} title={tr('admin.photosPending')} body={tr('admin.queueEmpty')} />;

  return (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.xs }, READABLE]}
      columnWrapperStyle={{ gap: t.spacing.xs }}
      numColumns={cols}
      data={list.data}
      keyExtractor={(p) => p.id}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="imagebutton"
          accessibilityLabel={tr('photos.open')}
          onPress={() => router.push({ pathname: '/admin/photo/[id]', params: { id: item.id } })}
          style={{ width: size, height: size, borderRadius: t.radius.button, overflow: 'hidden', backgroundColor: t.colors.surfaceMuted }}
        >
          {item.thumbUrl ? <Image source={{ uri: item.thumbUrl }} style={{ width: size, height: size }} contentFit="cover" /> : null}
        </Pressable>
      )}
    />
  );
}
