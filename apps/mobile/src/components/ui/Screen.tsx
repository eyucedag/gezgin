import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { useRefreshControl } from './useRefreshControl';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  center?: boolean;
}

export function Screen({ children, scroll = true, edges = ['bottom'], center = false }: ScreenProps) {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const content = (
    <View style={[{ padding: t.spacing.md, gap: t.spacing.md }, center && styles.center, !scroll && styles.fill]}>
      {children}
    </View>
  );
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: t.colors.background }]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[center && styles.grow]}
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={refreshControl}
          >
            {content}
          </ScrollView>
        ) : (
          content
        )}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  grow: { flexGrow: 1 },
  center: { flex: 1, justifyContent: 'center' },
});
