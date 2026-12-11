import { localeTag } from '../../lib/i18n';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert, FlatList, Pressable, View } from 'react-native';
import { Button, Chip, EmptyState, ErrorState, InlineMessage, LoadingState, READABLE, Text, TextField, cardShadow, useRefreshControl } from '../../components/ui';
import { useContentReports, useModerate, type ContentReport, type ModerationAction } from '../../features/reports/api';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';
import { Flag } from 'lucide-react-native';

const FILTERS = ['open', 'resolved', 'dismissed', 'all'] as const;

/** Admin: reports about people, posts, comments and messages, with moderation actions. */
export default function ContentReports() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('open');
  const list = useContentReports(filter);
  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.sm, flexGrow: 1 }, READABLE]}
      refreshControl={refreshControl}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      data={list.data ?? []}
      keyExtractor={(r) => r.id}
      ListHeaderComponent={
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
          {FILTERS.map((f) => (
            <Chip key={f} label={tr(`admin.contentReports.filters.${f}`)} selected={filter === f} onToggle={() => setFilter(f)} />
          ))}
        </View>
      }
      ListEmptyComponent={
        list.isPending ? (
          <LoadingState />
        ) : list.isError ? (
          <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />
        ) : (
          <EmptyState icon={Flag} title={tr('admin.contentReports.title')} body={tr('admin.contentReports.empty')} />
        )
      }
      renderItem={({ item }) => <ReportCard r={item} />}
    />
  );
}

function ReportCard({ r }: { r: ContentReport }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const moderate = useModerate();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState('');
  const fmt = new Intl.DateTimeFormat(localeTag(i18n.language), { dateStyle: 'medium', timeStyle: 'short' });
  const snap = r.snapshot;
  const text = (k: string) => (typeof snap[k] === 'string' ? (snap[k] as string) : '');
  const content = r.target_kind === 'user' ? [text('display_name'), text('bio')].filter(Boolean).join(' — ') : [text('title'), text('body') || text('location_label')].filter(Boolean).join(' — ');
  const act = (action: ModerationAction, days?: number) =>
    Alert.alert(tr(`admin.contentReports.confirm.${action}`, { days }), undefined, [
      { text: tr('common.cancel'), style: 'cancel' },
      {
        text: tr('admin.contentReports.apply'),
        style: action === 'dismiss' ? 'default' : 'destructive',
        onPress: () => moderate.mutate({ kind: 'resolve', id: r.id, action, ...(days ? { days } : {}), ...(note.trim() ? { note: note.trim() } : {}) }),
      },
    ]);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => setOpen((v) => !v)}
      style={[{ padding: t.spacing.sm, gap: t.spacing.xs, borderRadius: t.radius.card, backgroundColor: t.colors.surface }, cardShadow(t.scheme)]}
    >
      <Text variant="bodyStrong">
        {tr(`report.kinds.${r.target_kind}`)} · {tr(`report.reasons.${r.reason}`)}
      </Text>
      <Text variant="caption" tone="secondary">
        @{r.target_username ?? '—'} · {tr('admin.contentReports.by', { username: r.reporter_username ?? '—' })} · {fmt.format(new Date(r.created_at))}
        {r.open_reports_on_user > 1 ? ` · ${tr('admin.contentReports.openOnUser', { count: r.open_reports_on_user })}` : ''}
      </Text>
      <Text numberOfLines={open ? undefined : 2}>{content || (text('photo_path') ? tr('chat.previewPhoto') : '—')}</Text>
      {r.details ? <Text variant="caption" tone="secondary">“{r.details}”</Text> : null}
      {r.target_suspended ? <InlineMessage tone="danger" text={tr('admin.contentReports.suspended')} /> : null}
      {r.target_restricted_until ? <InlineMessage tone="danger" text={tr('admin.contentReports.restrictedUntil', { date: fmt.format(new Date(r.target_restricted_until)) })} /> : null}
      {r.status !== 'open' ? (
        <Text variant="caption" tone="secondary">
          {tr(`admin.contentReports.filters.${r.status}`)} · {r.action ? tr(`admin.contentReports.actions.${r.action}`) : ''} {r.admin_note ? `· ${r.admin_note}` : ''}
        </Text>
      ) : null}
      {open && r.status === 'open' ? (
        <View style={{ gap: t.spacing.xs }}>
          <TextField label={tr('admin.contentReports.note')} hint={tr('admin.contentReports.noteHint')} value={note} onChangeText={setNote} maxLength={500} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: t.spacing.xs }}>
            {r.target_kind !== 'user' ? <Button label={tr('admin.contentReports.actions.hide')} variant="secondary" fullWidth={false} onPress={() => act('hide')} /> : null}
            <Button label={tr('admin.contentReports.actions.warn')} variant="secondary" fullWidth={false} onPress={() => act('warn')} />
            {[1, 7, 30].map((d) => (
              <Button key={d} label={tr('admin.contentReports.restrictDays', { days: d })} variant="secondary" fullWidth={false} onPress={() => act('restrict', d)} />
            ))}
            <Button label={tr('admin.contentReports.actions.suspend')} variant="danger" fullWidth={false} onPress={() => act('suspend')} />
            <Button label={tr('admin.contentReports.actions.dismiss')} variant="ghost" fullWidth={false} onPress={() => act('dismiss')} />
          </View>
        </View>
      ) : null}
      {open && r.target_user_id && (r.target_suspended || r.target_restricted_until) ? (
        <Button
          label={tr('admin.contentReports.reinstate')}
          variant="secondary"
          fullWidth={false}
          onPress={() => r.target_user_id && moderate.mutate({ kind: 'reinstate', userId: r.target_user_id })}
        />
      ) : null}
      {moderate.error ? <InlineMessage tone="danger" text={tr(errorKey(moderate.error))} /> : null}
    </Pressable>
  );
}
