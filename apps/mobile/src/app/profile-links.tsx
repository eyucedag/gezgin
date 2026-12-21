import { PROFILE_LINK_KINDS, PROFILE_LINKS_MAX, isValidProfileLink, type ProfileLink, type ProfileLinkKind } from '@gezgin/shared';
import { Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, View } from 'react-native';
import { Button, Chip, ErrorState, InlineMessage, LoadingState, Screen, Text, TextField, cardShadow, useSavedNotice, useUnsavedChanges } from '../components/ui';
import { useMyProfile } from '../features/profile/api';
import { myLinks, useSaveLinks } from '../features/profile/extras';
import { LINK_ICON } from '../features/profile/linkIcons';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Edit up to five social links shown on my profile. */
export default function ProfileLinks() {
  const profile = useMyProfile();
  if (profile.isPending) return <LoadingState />;
  if (profile.isError || !profile.data) return <ErrorState messageKey={errorKey(profile.error)} onRetry={() => void profile.refetch()} />;
  return <LinksForm initial={myLinks(profile.data.links)} />;
}

function LinksForm({ initial }: { initial: ProfileLink[] }) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const save = useSaveLinks();
  const [links, setLinks] = useState<ProfileLink[]>(initial);
  const [kind, setKind] = useState<ProfileLinkKind>('website');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [base, setBase] = useState<ProfileLink[]>(initial);
  const dirty = JSON.stringify(links) !== JSON.stringify(base);
  const { notice, markSaved } = useSavedNotice(dirty);

  const submit = () =>
    save.mutate(links, {
      onSuccess: () => {
        setBase(links);
        leave.afterSave(markSaved);
      },
    });
  const leave = useUnsavedChanges({ dirty, onSave: submit });

  const add = () => {
    let u = url.trim();
    if (u && !/^https?:\/\//i.test(u)) u = `https://${u}`;
    if (!isValidProfileLink(kind, u)) return setError(kind === 'website' ? 'profileLinks.invalidWebsite' : 'profileLinks.invalidKind');
    setError(null);
    setLinks((l) => [...l, { kind, url: u }]);
    setUrl('');
  };

  return (
    <Screen>
      <Text tone="secondary">{tr('profileLinks.intro', { max: PROFILE_LINKS_MAX })}</Text>
      {links.length === 0 ? <Text tone="secondary">{tr('profileLinks.empty')}</Text> : null}
      {links.map((l, i) => {
        const Icon = LINK_ICON[l.kind];
        return (
          <View key={`${l.url}-${i}`} style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, padding: t.spacing.sm, borderRadius: t.radius.card, backgroundColor: t.colors.surface, ...cardShadow(t.scheme) }}>
            <Icon size={20} color={t.colors.primary} />
            <View style={{ flex: 1 }}>
              <Text variant="label" tone="secondary">
                {tr(`profileLinks.kinds.${l.kind}`)}
              </Text>
              <Text numberOfLines={1}>{l.url}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={tr('profileLinks.remove')} hitSlop={6} style={{ padding: t.spacing.xs }} onPress={() => setLinks((x) => x.filter((_, j) => j !== i))}>
              <Trash2 size={20} color={t.colors.danger} />
            </Pressable>
          </View>
        );
      })}
      {links.length < PROFILE_LINKS_MAX ? (
        <View style={{ gap: t.spacing.xs }}>
          <Text variant="heading">{tr('profileLinks.add')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            {PROFILE_LINK_KINDS.map((k) => (
              <Chip key={k} label={tr(`profileLinks.kinds.${k}`)} selected={kind === k} onToggle={() => setKind(k)} />
            ))}
          </View>
          <TextField
            label={tr('profileLinks.url')}
            placeholder={tr(`profileLinks.placeholders.${kind}`)}
            value={url}
            onChangeText={setUrl}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            maxLength={200}
            error={error ?? undefined}
          />
          <Button label={tr('profileLinks.addButton')} variant="secondary" disabled={url.trim().length === 0} onPress={add} />
        </View>
      ) : (
        <Text tone="secondary">{tr('profileLinks.full', { max: PROFILE_LINKS_MAX })}</Text>
      )}
      {save.error ? <InlineMessage tone="danger" text={tr(errorKey(save.error))} /> : null}
      {notice}
      <Button label={tr('common.save')} disabled={!dirty} loading={save.isPending} onPress={submit} />
    </Screen>
  );
}
