import { localeTag } from '../lib/i18n';
import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, SectionCard, Text } from '../components/ui';
import { FileCheck } from 'lucide-react-native';
import { useDeleteAccount, useExportMyData } from '../features/account/api';
import { useMyConsents, useRecordConsent } from '../features/kvkk/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** The statements and consents I gave (KVKK): when, which text version, and what I can do about each. */
const ROWS = [
  { kind: 'terms', doc: 'terms' },
  { kind: 'privacy_notice', doc: 'privacy_notice' },
  { kind: 'age_confirmation', doc: null },
  { kind: 'cross_border_transfer', doc: 'cross_border_transfer' },
] as const;


export default function Consents() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium' });
  const consents = useMyConsents();
  const record = useRecordConsent();
  const exportData = useExportMyData();
  const deleteAccount = useDeleteAccount();
  if (consents.isPending) return <LoadingState />;
  if (consents.isError) return <ErrorState messageKey={errorKey(consents.error)} onRetry={() => void consents.refetch()} />;

  const withdrawTransfer = () =>
    Alert.alert(tr('kvkk.consents.withdrawTitle'), tr('kvkk.consents.withdrawBody'), [
      { text: tr('common.cancel'), style: 'cancel' },
      { text: tr('account.exportFirst'), onPress: () => exportData.mutate() },
      {
        text: tr('account.deleteContinue'),
        style: 'destructive',
        onPress: () =>
          Alert.alert(tr('account.deleteFinalTitle'), tr('account.deleteFinalBody'), [
            { text: tr('common.cancel'), style: 'cancel' },
            { text: tr('account.deleteFinal'), style: 'destructive', onPress: () => deleteAccount.mutate() },
          ]),
      },
    ]);

  return (
    <Screen>
      <Text tone="secondary">{tr('kvkk.consents.intro')}</Text>
      {record.error ? <InlineMessage tone="danger" text={tr(errorKey(record.error))} /> : null}
      {exportData.error ? <InlineMessage tone="danger" text={tr(errorKey(exportData.error))} /> : null}
      {deleteAccount.error ? <InlineMessage tone="danger" text={tr(errorKey(deleteAccount.error))} /> : null}
      {ROWS.map((row) => {
        const active = consents.data.find((c) => c.consent_type === row.kind && !c.revoked_at);
        return (
          <SectionCard key={row.kind} dense icon={FileCheck} tint={active ? 1 : 3} title={tr(`kvkk.consents.kinds.${row.kind}`)}>
            <Text variant="caption" tone="secondary">
              {active
                ? tr('kvkk.consents.given', { date: fmt.format(new Date(active.granted_at)), version: active.version })
                : tr('kvkk.consents.missing')}
            </Text>
            <Text variant="caption" tone="secondary">
              {tr(`kvkk.consents.about.${row.kind}`)}
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
              {row.doc ? (
                <Button variant="ghost" fullWidth={false} label={tr('auth.signUp.readDocument')} onPress={() => router.push({ pathname: '/legal/[doc]', params: { doc: row.doc } })} />
              ) : null}
              {row.kind === 'age_confirmation' && !active ? (
                <Button variant="secondary" fullWidth={false} label={tr('auth.signUp.consentAge')} loading={record.isPending} onPress={() => record.mutate('age_confirmation')} />
              ) : null}
              {row.kind === 'cross_border_transfer' && active ? (
                <Button variant="ghost" fullWidth={false} label={tr('kvkk.consents.withdraw')} loading={deleteAccount.isPending} onPress={withdrawTransfer} />
              ) : null}
            </View>
          </SectionCard>
        );
      })}
    </Screen>
  );
}
