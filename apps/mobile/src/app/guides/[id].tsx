import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ScrollView, View } from 'react-native';
import { ErrorState, READABLE, Text } from '../../components/ui';
import { isGuideId, sectionCount } from '../../features/guides/guides';
import { useTheme } from '../../theme';

/** One guide: intro, a few short sections and the disclaimer. */
export default function GuideDetail() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  if (!isGuideId(id)) return <ErrorState messageKey="guides.notFound" />;
  const count = sectionCount((k) => i18n.exists(k), id);
  return (
    <ScrollView style={{ flex: 1, backgroundColor: t.colors.background }} contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.md }, READABLE]}>
      <Stack.Screen options={{ title: tr(`guides.items.${id}.title`) }} />
      <Text variant="heading">{tr(`guides.items.${id}.intro`)}</Text>
      {Array.from({ length: count }, (_, i) => (
        <View key={i} style={{ gap: t.spacing.xxs }}>
          <Text variant="bodyStrong">{tr(`guides.items.${id}.h${i + 1}`)}</Text>
          <Text>{tr(`guides.items.${id}.p${i + 1}`)}</Text>
        </View>
      ))}
      <Text variant="caption" tone="secondary">{tr('guides.disclaimer')}</Text>
    </ScrollView>
  );
}
