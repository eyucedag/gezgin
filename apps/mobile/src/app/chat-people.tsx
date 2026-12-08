import { router, useLocalSearchParams } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, View } from 'react-native';
import { Avatar, ErrorState, LoadingState, READABLE, Text } from '../components/ui';
import { useAuthStore } from '../features/auth/authStore';
import { useConversationPeople } from '../features/messages/api';
import { avatarPublicUrl } from '../features/profile/api';
import { errorKey } from '../lib/errors';
import { useTheme } from '../theme';

/** Who is in a route's group chat; tapping a person opens their profile. */
export default function ChatPeople() {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useAuthStore((s) => s.session?.user.id);
  const people = useConversationPeople(id, true);
  if (people.isPending) return <LoadingState />;
  if (people.isError) return <ErrorState messageKey={errorKey(people.error)} onRetry={() => void people.refetch()} />;
  const list = [...people.data].sort((a, b) => a.display_name.localeCompare(b.display_name, 'tr-TR'));
  return (
    <FlatList
      style={{ flex: 1, backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md, gap: t.spacing.xs }, READABLE]}
      data={list}
      keyExtractor={(p) => p.user_id}
      ListHeaderComponent={<Text tone="secondary">{tr('chat.peopleCount', { count: list.length })}</Text>}
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/u/[username]', params: { username: item.username } })}
          style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 56, opacity: pressed ? 0.7 : 1 })}
        >
          <Avatar uri={avatarPublicUrl(item.avatar_path)} name={item.display_name} size={44} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1}>{item.user_id === me ? tr('chat.peopleMe', { name: item.display_name }) : item.display_name}</Text>
            <Text variant="caption" tone="secondary">
              @{item.username}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}
