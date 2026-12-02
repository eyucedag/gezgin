import { router } from 'expo-router';
import { MessageCircle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { FlatList, View } from 'react-native';
import { Button, EmptyState, ErrorState, LoadingState, useRefreshControl } from '../../components/ui';
import { useConversations } from '../../features/messages/api';
import { ConversationRow } from '../../features/messages/ConversationRow';
import { errorKey } from '../../lib/errors';
import { useTheme } from '../../theme';

/** Messages tab: my chats (newest first) and a link to pending message requests. */
export default function MessagesTab() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const refreshControl = useRefreshControl();
  const list = useConversations();
  if (list.isPending) return <LoadingState />;
  if (list.isError) return <ErrorState messageKey={errorKey(list.error)} onRetry={() => void list.refetch()} />;
  const requests = list.data.filter((c) => c.is_request);
  const chats = list.data.filter((c) => !c.is_request);
  return (
    <FlatList
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={{ padding: t.spacing.md, flexGrow: 1 }}
      refreshControl={refreshControl}
      data={chats}
      keyExtractor={(c) => c.id}
      ListHeaderComponent={
        requests.length > 0 ? (
          <View style={{ marginBottom: t.spacing.sm }}>
            <Button label={tr('chat.requests', { count: requests.length })} variant="secondary" onPress={() => router.push('/message-requests')} />
          </View>
        ) : undefined
      }
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
      renderItem={({ item }) => <ConversationRow c={item} />}
      ListEmptyComponent={<EmptyState icon={MessageCircle} title={tr('chat.listEmptyTitle')} body={tr('chat.listEmptyBody')} />}
    />
  );
}
