import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { RefreshControl } from 'react-native';
import { useTheme } from '../../theme';

/**
 * Pull-to-refresh for any scrollable screen: refetches every query the screen is showing.
 * Returns the element to pass as `refreshControl` (ScrollView / FlatList).
 */
export function useRefreshControl() {
  const t = useTheme();
  const qc = useQueryClient();
  const [refreshing, setRefreshing] = useState(false);
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void qc.refetchQueries({ type: 'active' }).finally(() => setRefreshing(false));
  }, [qc]);
  return <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.colors.primary} colors={[t.colors.primary]} />;
}
