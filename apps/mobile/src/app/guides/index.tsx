import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, View } from 'react-native';
import { READABLE, Text, cardShadow } from '../../components/ui';
import { GUIDES } from '../../features/guides/guides';
import { useTheme } from '../../theme';

/** Built-in guides and tips; readable offline. */
export default function GuidesList() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.colors.background }} contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE]}>
      <Text tone="secondary">{tr('guides.intro')}</Text>
      {GUIDES.map(({ id, icon: Icon }, i) => {
        const tint = t.colors.tints[i % t.colors.tints.length];
        return (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/guides/[id]', params: { id } })}
            style={({ pressed }) => [{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.md, borderRadius: t.radius.card, backgroundColor: t.colors.surface, opacity: pressed ? 0.85 : 1 }, cardShadow(t.scheme)]}
          >
            <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: tint?.bg }}>
              <Icon size={20} color={tint?.fg} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="bodyStrong">{tr(`guides.items.${id}.title`)}</Text>
              <Text variant="caption" tone="secondary">{tr(`guides.items.${id}.intro`)}</Text>
            </View>
          </Pressable>
        );
      })}
      <Text variant="caption" tone="secondary">{tr('guides.disclaimer')}</Text>
    </ScrollView>
  );
}
