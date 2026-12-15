import { X } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ZoomableImage } from './ZoomableImage';
import { FlatList, Linking, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { Text } from './Text';

export interface GalleryItem {
  key: string;
  uri: string;
  caption?: string | null | undefined;
  /** Commons file page of an imported photo; opened from the credit line. */
  sourceUrl?: string | null | undefined;
}

/** Full-screen photo gallery: swipe left/right between photos, "3 / 7" counter, close button. `index` null = closed. */
export function PhotoGallery({ items, index, onClose }: { items: readonly GalleryItem[]; index: number | null; onClose: () => void }) {
  const open = index !== null && items.length > 0;
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onClose}>
      {open ? <Gallery items={items} start={Math.min(Math.max(index, 0), items.length - 1)} onClose={onClose} /> : null}
    </Modal>
  );
}

function Gallery({ items, start, onClose }: { items: readonly GalleryItem[]; start: number; onClose: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const [current, setCurrent] = useState(start);
  const caption = items[current]?.caption;
  const sourceUrl = items[current]?.sourceUrl;
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.mediaBackdrop }}>
      <FlatList
        data={items}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        initialScrollIndex={start}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        keyExtractor={(it) => it.key}
        onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
        renderItem={({ item }) => (
          <View style={{ width, flex: 1 }}>
            <ZoomableImage uri={item.uri} />
          </View>
        )}
      />
      {caption ? (
        <View style={{ padding: t.spacing.md, paddingBottom: t.spacing.md + insets.bottom, gap: t.spacing.xs }}>
          <Text style={{ color: t.colors.onMedia }}>{caption}</Text>
          {sourceUrl ? (
            <Pressable accessibilityRole="link" onPress={() => void Linking.openURL(sourceUrl)} hitSlop={8}>
              <Text variant="caption" style={{ color: t.colors.onMedia, textDecorationLine: 'underline' }}>{tr('photos.source')}</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <View style={{ height: insets.bottom }} />
      )}
      {items.length > 1 ? (
        <View
          style={{
            position: 'absolute',
            top: insets.top + t.spacing.xs,
            left: t.spacing.sm,
            height: 44,
            paddingHorizontal: t.spacing.sm,
            borderRadius: 22,
            backgroundColor: t.colors.mediaControl,
            justifyContent: 'center',
          }}
        >
          <Text accessibilityLiveRegion="polite" style={{ color: t.colors.onMedia }}>
            {tr('photos.counter', { current: current + 1, total: items.length })}
          </Text>
        </View>
      ) : null}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tr('common.close')}
        onPress={onClose}
        hitSlop={4}
        style={{
          position: 'absolute',
          top: insets.top + t.spacing.xs,
          right: t.spacing.sm,
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: t.colors.mediaControl,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <X size={24} color={t.colors.onMedia} />
      </Pressable>
    </View>
  );
}
