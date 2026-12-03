import { Archive } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { EmptyState, ErrorState, LoadingState, Text, useRefreshControl, READABLE } from '../components/ui';
import { useConversations } from '../features/messages/api';
import { ConversationRow } from '../features/messages/ConversationRow';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Chats I archived; opening one offers "Arşivden çıkar" in its menu. A new message brings a chat back by itself. */
export default function ArchivedChats() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const list = useConversations();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const archived = list.data.filter((c) => !c.is_request && c.archived);
  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, flexGrow: 1 }, READABLE]}
      refreshControl={refreshControl}
      data={archived}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        <Text variant="caption" tone="secondary" style={{ marginBottom: t.spacing.sm }}>
          {tr('chat.archivedNote')}
        </Text>
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
      renderItem={({ item }) => <ConversationRow c={item} />}
      ListEmptyComponent={<EmptyState icon={Archive} title={tr('chat.archivedTitle')} body={tr('chat.archivedEmpty')} />}
    />
  );
}
