import { Image } from 'expo-image';
import { useMemo, useRef } from 'react';
import { Animated, PanResponder, type GestureResponderEvent, View } from 'react-native';

export const MAX_ZOOM = 4;

const dist = (e: GestureResponderEvent) => {
  const [a, b] = e.nativeEvent.touches;
  return a && b ? Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY) : 0;
};

/** Clamp a zoom factor to 1…MAX_ZOOM. */
export function clampZoom(z: number): number {
  return Math.min(MAX_ZOOM, Math.max(1, z));
}

/**
 * A photo that zooms with two fingers, pans while zoomed and resets on a double tap. Built on PanResponder
 * (no gesture library). A single tap while not zoomed calls `onTap`.
 */
export function ZoomableImage({ uri, onTap }: { uri: string; onTap?: () => void }) {
  const scale = useRef(new Animated.Value(1)).current;
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;
  const s = useRef({ zoom: 1, x: 0, y: 0, startDist: 0, startZoom: 1, startX: 0, startY: 0, lastTap: 0, pinched: false });

  const responder = useMemo(() => {
    const reset = () => {
      Object.assign(s.current, { zoom: 1, x: 0, y: 0 });
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true }),
        Animated.spring(tx, { toValue: 0, useNativeDriver: true }),
        Animated.spring(ty, { toValue: 0, useNativeDriver: true }),
      ]).start();
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (e) => {
        const c = s.current;
        c.pinched = false;
        c.startX = c.x;
        c.startY = c.y;
        c.startZoom = c.zoom;
        c.startDist = dist(e);
      },
      onPanResponderMove: (e, g) => {
        const c = s.current;
        if (e.nativeEvent.touches.length >= 2) {
          const d = dist(e);
          if (c.startDist === 0) {
            c.startDist = d;
            c.startZoom = c.zoom;
            return;
          }
          c.pinched = true;
          c.zoom = clampZoom((c.startZoom * d) / c.startDist);
          scale.setValue(c.zoom);
          return;
        }
        c.startDist = 0;
        if (c.zoom > 1) {
          c.x = c.startX + g.dx / c.zoom;
          c.y = c.startY + g.dy / c.zoom;
          tx.setValue(c.x);
          ty.setValue(c.y);
        }
      },
      onPanResponderRelease: (_e, g) => {
        const c = s.current;
        c.startDist = 0;
        const tap = !c.pinched && Math.abs(g.dx) < 6 && Math.abs(g.dy) < 6;
        if (!tap) {
          if (c.zoom <= 1.02) reset();
          return;
        }
        const now = Date.now();
        if (now - c.lastTap < 300) {
          c.lastTap = 0;
          if (c.zoom > 1) reset();
          else {
            c.zoom = 2;
            Animated.spring(scale, { toValue: 2, useNativeDriver: true }).start();
          }
          return;
        }
        c.lastTap = now;
        if (c.zoom === 1 && onTap) setTimeout(() => s.current.lastTap === now && onTap(), 300);
      },
      // Inside a paging list, a one-finger swipe on an unzoomed photo still turns the page.
      onPanResponderTerminationRequest: () => s.current.zoom === 1 && !s.current.pinched,
      onPanResponderTerminate: () => {
        s.current.startDist = 0;
      },
    });
  }, [scale, tx, ty, onTap]);

  return (
    <View style={{ flex: 1, overflow: 'hidden' }} {...responder.panHandlers}>
      <Animated.View style={{ flex: 1, transform: [{ scale }, { translateX: tx }, { translateY: ty }] }}>
        <Image source={{ uri }} style={{ flex: 1 }} contentFit="contain" />
      </Animated.View>
    </View>
  );
}
