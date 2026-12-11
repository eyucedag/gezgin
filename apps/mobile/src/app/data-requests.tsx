import { localeTag } from '../lib/i18n';
import { DATA_REQUEST_KINDS } from '@gezgin/shared';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, View } from 'react-native';
import { Button, Chip, ErrorState, InlineMessage, LoadingState, Screen, SectionCard, Text, TextField } from '../components/ui';
import { Inbox } from 'lucide-react-native';
import { useMyDataRequests, useSubmitDataRequest, type DataRequest } from '../features/kvkk/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';


/** KVKK m.11 requests: send one (type + description) and follow the answer (due within 30 days). */
export default function DataRequests() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium' });
  const list = useMyDataRequests();
  const submit = useSubmitDataRequest();
  const [kind, setKind] = useState<DataRequest['kind']>('access');
  const [details, setDetails] = useState('');
  const tooShort = details.trim().length < 10;

  const send = () =>
    submit.mutate(
      { kind, details: details.trim() },
      {
        onSuccess: () => {
          setDetails('');
          Alert.alert(tr('kvkk.requests.sent'));
        },
      },
    );

  return (
    <Screen>
      <Text tone="secondary">{tr('kvkk.requests.intro')}</Text>
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="label" tone="secondary">
          {tr('kvkk.requests.kind')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {DATA_REQUEST_KINDS.map((k) => (
            <Chip key={k} label={tr(`kvkk.requests.kinds.${k}`)} selected={kind === k} onToggle={() => setKind(k)} />
          ))}
        </View>
        <Text variant="caption" tone="secondary">
          {tr(`kvkk.requests.hints.${kind}`)}
        </Text>
      </View>
      <TextField label={tr('kvkk.requests.details')} hint={tr('kvkk.requests.detailsHint')} value={details} onChangeText={setDetails} multiline maxLength={2000} />
      {submit.error ? <InlineMessage tone="danger" text={tr(errorKey(submit.error))} /> : null}
      <Button label={tr('kvkk.requests.submit')} disabled={tooShort} loading={submit.isPending} onPress={send} />

      <Text variant="heading" accessibilityRole="header">
        {tr('kvkk.requests.mine')}
      </Text>
      {list.isPending ? <LoadingState /> : null}
      {list.isError ? <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} /> : null}
      {list.data && list.data.length === 0 ? <Text tone="secondary">{tr('kvkk.requests.none')}</Text> : null}
      {list.data?.map((r) => (
        <SectionCard key={r.id} dense icon={Inbox} tint={r.status === 'answered' ? 1 : 3} title={tr(`kvkk.requests.kinds.${r.kind}`)}>
          <Text variant="caption" tone="secondary">
            {r.status === 'answered' && r.answered_at
              ? tr('kvkk.requests.answeredOn', { date: fmt.format(new Date(r.answered_at)) })
              : tr('kvkk.requests.openUntil', { sent: fmt.format(new Date(r.created_at)), due: fmt.format(new Date(r.due_at)) })}
          </Text>
          <Text numberOfLines={3}>{r.details}</Text>
          {r.answer ? (
            <View style={{ padding: t.spacing.sm, borderRadius: t.radius.button, backgroundColor: t.colors.primarySoft, gap: t.spacing.xxs }}>
              <Text variant="label" tone="secondary">
                {tr('kvkk.requests.answer')}
              </Text>
              <Text>{r.answer}</Text>
            </View>
          ) : null}
        </SectionCard>
      ))}
    </Screen>
  );
}
