import { localeTag } from '../lib/i18n';
import { LIMITS, usernameSchema } from '@gezgin/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, useSavedNotice } from '../components/ui';
import { isUsernameAvailable, useMyProfile } from '../features/profile/api';
import { errorKey } from '../lib/errors';
import { requireSupabase } from '../lib/supabase';
import { useDebouncedValue } from '../lib/useDebouncedValue';

const COOLDOWN_DAYS = 10;

/** Change the username, at most once every 10 days (checked again on the server). */
export default function UsernameChange() {
  const { t: tr, i18n } = useTranslation();
  const qc = useQueryClient();
  const profile = useMyProfile();
  const [text, setText] = useState('');
  const parsed = usernameSchema.safeParse(text);
  const candidate = parsed.success ? parsed.data : null;
  const debounced = useDebouncedValue(candidate, 400);
  const available = useQuery({
    queryKey: ['username-available', debounced],
    enabled: debounced !== null && debounced === candidate,
    queryFn: () => isUsernameAvailable(debounced ?? ''),
  });
  const { notice, markSaved } = useSavedNotice(text.length > 0);
  const save = useMutation({
    mutationFn: async (name: string) => {
      const { error } = await requireSupabase().rpc('change_username', { p_new: name });
      if (error) throw error;
    },
    onSuccess: async () => {
      await qc.invalidateQueries();
      // Stay on this screen: show the new name and the waiting period.
      setText('');
      markSaved();
    },
  });
  if (profile.isPending) return <LoadingState />;
  if (profile.isError || !profile.data) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  const last = profile.data.username_changed_at ? new Date(profile.data.username_changed_at) : null;
  const next = last ? new Date(last.getTime() + COOLDOWN_DAYS * 86_400_000) : null;
  const waiting = next !== null && next > new Date();
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });
  const status =
    candidate === null || candidate === profile.data.username
      ? undefined
      : available.isFetching || debounced !== candidate
        ? tr('profile.fields.usernameChecking')
        : available.data === true
          ? tr('profile.fields.usernameAvailable')
          : undefined;
  const taken = candidate !== null && debounced === candidate && available.data === false;

  return (
    <Screen>
      <Text tone="secondary">{tr('usernameChange.current', { username: profile.data.username })}</Text>
      <Text tone="secondary">{tr('usernameChange.rule', { days: COOLDOWN_DAYS })}</Text>
      {waiting && next ? <InlineMessage tone="secondary" text={tr('usernameChange.waitUntil', { date: fmt.format(next) })} /> : null}
      <TextField
        label={tr('usernameChange.new')}
        value={text}
        onChangeText={setText}
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={LIMITS.usernameMax}
        hint={tr('profile.fields.usernameHint')}
        status={status}
        error={text.length > 0 && !parsed.success ? parsed.error.issues[0]?.message : taken ? 'errors.usernameTaken' : undefined}
        editable={!waiting}
      />
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      {notice}
      <Button
        label={tr('usernameChange.save')}
        disabled={waiting || candidate === null || candidate === profile.data.username || available.data !== true}
        loading={save.isPending}
        onPress={() => candidate && save.mutate(candidate)}
      />
    </Screen>
  );
}
