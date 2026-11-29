import { Stack, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { InlineMessage, Screen, Text } from '../../components/ui';

const DOCS = ['terms', 'privacy_notice', 'cross_border_transfer'] as const;
type Doc = (typeof DOCS)[number];

export default function LegalDocument() {
  const { t } = useTranslation();
  const { doc } = useLocalSearchParams<{ doc: string }>();
  const key: Doc = (DOCS as readonly string[]).includes(doc) ? (doc as Doc) : 'terms';
  return (
    <Screen>
      <Stack.Screen options={{ title: t(`legal.${key}.title`) }} />
      <InlineMessage tone="secondary" text={t('legal.draftNotice')} />
      <Text>{t(`legal.${key}.body`)}</Text>
    </Screen>
  );
}
