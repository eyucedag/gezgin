import { Inbox } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE } from '../components/ui';
import { useConversations } from '../features/messages/api';
import { ConversationRow } from '../features/messages/ConversationRow';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** First messages from people I do not follow mutually; opening one shows "Kabul et / Reddet". */
export default function MessageRequests() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const list = useConversations();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const requests = list.data.filter((c) => c.is_request);
  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, flexGrow: 1 }, READABLE]}
      refreshControl={refreshControl}
      data={requests}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <Text variant="caption" tone="secondary" style={{ marginBottom: t.spacing.sm }}>
          {tr('chat.requestsNote')}
        </Text>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
      renderItem={({ item }) => <ConversationRow c={item} />}
      ListEmptyComponent={<EmptyState icon={Inbox} title={tr('chat.requestsTitle')} body={tr('chat.requestsEmpty')} />}
    />
  );
}
