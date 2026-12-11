import { Map, Route, Siren, UsersRound, type LucideIcon } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { useTranslation } from 'react-i18next';
import { ScrollView, StyleSheet, useWindowDimensions, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '../../components/ui';
import { READABLE } from '../../components/ui/readable';
import { useTheme } from '../../theme';

const PAGES: { key: 'map' | 'routes' | 'safety' | 'community'; icon: LucideIcon }[] = [
  { key: 'map', icon: Map },
  { key: 'routes', icon: Route },
  { key: 'safety', icon: Siren },
  { key: 'community', icon: UsersRound },
];

/** First-launch intro: swipeable pages, "Skip" on top, "Next" / "Start" below. */
export function IntroPager({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { width } = useWindowDimensions();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [index, setIndex] = useState(0);
  const last = index === PAGES.length - 1;

  const onScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / Math.max(1, width));
    setIndex(Math.min(PAGES.length - 1, Math.max(0, i)));
  };
  const next = () => {
    if (last) return onDone();
    scroll.current?.scrollTo({ x: (index + 1) * width, animated: true });
    // Set here too: onMomentumScrollEnd does not fire for programmatic scrolls on every platform.
    setIndex(index + 1);
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={[styles.fill, { backgroundColor: t.colors.background }]}>
      <View style={[styles.top, { paddingHorizontal: t.spacing.md }]}>
        {!last && <Button label={tr('intro.skip')} variant="ghost" fullWidth={false} onPress={onDone} />}
      </View>
      <ScrollView
        ref={scroll}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        style={styles.fill}
      >
        {PAGES.map(({ key, icon: Icon }, i) => (
          <View
            key={key}
            style={{ width, padding: t.spacing.xl, justifyContent: 'center', gap: t.spacing.md }}
            // Screen readers only read the visible page.
            importantForAccessibility={i === index ? 'auto' : 'no-hide-descendants'}
            accessibilityElementsHidden={i !== index}
          >
            <View style={[READABLE, { gap: t.spacing.md }]}>
              <View
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: t.radius.card,
                  backgroundColor: t.colors.primary,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Icon size={40} color={t.colors.textOnPrimary} />
              </View>
              <Text variant="display" accessibilityRole="header">
                {tr(`intro.${key}.title`)}
              </Text>
              <Text tone="secondary">{tr(`intro.${key}.body`)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[READABLE, { padding: t.spacing.md, gap: t.spacing.md }]}>
        <View
          style={styles.dots}
          accessible
          accessibilityLabel={tr('intro.page', { current: index + 1, total: PAGES.length })}
        >
          {PAGES.map(({ key }, i) => (
            <View
              key={key}
              style={{
                width: i === index ? 20 : 8,
                height: 8,
                borderRadius: 4,
                backgroundColor: i === index ? t.colors.primary : t.colors.border,
              }}
            />
          ))}
        </View>
        <Button label={tr(last ? 'intro.start' : 'intro.next')} onPress={next} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { minHeight: 48, flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6 },
});
