import { router } from 'expo-router';
import { Lock } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Avatar, Text, useRefreshControl, READABLE } from '../../components/ui';
import { useTheme } from '../../theme';
import { avatarPublicUrl } from '../profile/api';
import type { PersonRow } from './api';

/** List of people; tapping opens their profile. `right` renders actions (accept, unblock …). */
export function PersonList({ people, right, header, empty }: { people: PersonRow[]; right?: (p: PersonRow) => ReactNode; header?: ReactNode; empty?: ReactNode }) {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  return (
    <FlatList
      refreshControl={refreshControl}
      style={{ backgroundColor: t.colors.background }}
      contentContainerStyle={[{ padding: t.spacing.md }, READABLE]}
      ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: t.colors.border }} />}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      keyboardDismissMode="on-drag"
      data={people}
      keyExtractor={(p) => p.id}
      ListHeaderComponent={header ? <View style={{ marginBottom: t.spacing.sm }}>{header}</View> : undefined}
      ListEmptyComponent={empty ? <>{empty}</> : undefined}
      renderItem={({ item }) => <PersonItem item={item} right={right} />}
    />
  );
}

/** One person row: avatar, name, @username; tapping opens the profile. */
export function PersonItem({ item, right }: { item: PersonRow; right?: ((p: PersonRow) => ReactNode) | undefined }) {
  const t = useTheme();
  return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push({ pathname: '/u/[username]', params: { username: item.username } })}
            style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: t.spacing.sm, minHeight: 56, opacity: pressed ? 0.85 : 1 })}
          >
            <Avatar uri={avatarPublicUrl(item.avatar_path)} name={item.display_name} size={44} />
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong" numberOfLines={1}>
                {item.display_name}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: t.spacing.xxs }}>
                <Text variant="caption" tone="secondary" numberOfLines={1}>
                  @{item.username}
                </Text>
                {item.is_private ? <Lock size={12} color={t.colors.textSecondary} /> : null}
              </View>
            </View>
          </Pressable>
          {right?.(item)}
        </View>
  );
}
