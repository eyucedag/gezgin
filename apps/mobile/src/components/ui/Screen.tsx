import { createContext, useCallback, useRef, type ComponentRef, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { READABLE } from './readable';

import { useRefreshControl } from './useRefreshControl';

/** Lets a text field ask the screen's scroll view to bring it above the keyboard. */
export const ScrollToInputContext = createContext<((node: ComponentRef<typeof View> | null) => void) | null>(null);

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  edges?: Edge[];
  center?: boolean;
}

export function Screen({ children, scroll = true, edges = ['bottom', 'left', 'right'], center = false }: ScreenProps) {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const contentRef = useRef<ComponentRef<typeof View>>(null);
  // After the keyboard has opened, scroll so the focused field sits near the top of the visible area.
  const scrollToInput = useCallback((node: ComponentRef<typeof View> | null) => {
    setTimeout(() => {
      const content = contentRef.current;
      if (!node || !content) return;
      node.measureLayout(content, (_x, y) => scrollRef.current?.scrollTo({ y: Math.max(0, y - 24), animated: true }));
    }, 350);
  }, []);
  const content = (
    <View ref={contentRef} style={[{ padding: t.spacing.md, gap: t.spacing.sm }, READABLE, center && styles.center, !scroll && styles.fill]}>
      {children}
    </View>
  );
  return (
    <SafeAreaView edges={edges} style={[styles.fill, { backgroundColor: t.colors.background }]}>
      {/* iOS: scrolling pages use the scroll view's own keyboard insets; fixed pages are pushed up. */}
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === 'ios' && !scroll ? 'padding' : undefined}>
        {scroll ? (
          <ScrollView
            ref={scrollRef}
            automaticallyAdjustKeyboardInsets
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            contentContainerStyle={[center && styles.grow]}
            contentInsetAdjustmentBehavior="automatic"
            refreshControl={refreshControl}
          >
            <ScrollToInputContext.Provider value={scrollToInput}>{content}</ScrollToInputContext.Provider>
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
