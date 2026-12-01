import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { commandToScript, parseMapEvent, type MapCommand, type MapEvent, type UserLocation } from './bridge';
import { MAP_USER_AGENT_SUFFIX } from './config';
import { buildMapHtml } from './mapHtml';

/**
 * react-native-webview's cross-platform typing declares a FunctionComponent without `ref`,
 * while the platform implementations forward a ref exposing `injectJavaScript`.
 */
interface WebViewImperative {
  injectJavaScript: (script: string) => void;
}
const RefWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewImperative> }>;

export interface MapViewHandle {
  flyTo: (center: [number, number], zoom: number) => void;
  zoomBy: (delta: number) => void;
  reload: () => void;
}

export interface MapViewProps {
  ref?: Ref<MapViewHandle>;
  styleUrl: string;
  initialCenter: [number, number];
  initialZoom: number;
  background: string;
  userDotColor: string;
  language: string;
  userLocation: UserLocation | null;
  onReady?: () => void;
  onError?: (event: Extract<MapEvent, { type: 'error' }>) => void;
  onCameraChange?: (center: [number, number], zoom: number) => void;
}

/** Map rendered by MapLibre GL JS inside a WebView (interim renderer, see config.ts). */
export function MapView({
  ref,
  styleUrl,
  initialCenter,
  initialZoom,
  background,
  userDotColor,
  language,
  userLocation,
  onReady,
  onError,
  onCameraChange,
}: MapViewProps) {
  const webRef = useRef<WebViewImperative>(null);
  const [ready, setReady] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const loadedStyle = useRef(styleUrl);

  // The page is built once per (re)load; later changes go through commands so the map is not reset.
  const [initial] = useState(() => ({ styleUrl, initialCenter, initialZoom, background, userDotColor, language }));
  const html = useMemo(
    () =>
      buildMapHtml({
        styleUrl: initial.styleUrl,
        center: initial.initialCenter,
        zoom: initial.initialZoom,
        background: initial.background,
        userDotColor: initial.userDotColor,
        language: initial.language,
      }),
    [initial],
  );

  const send = useCallback((cmd: MapCommand) => {
    webRef.current?.injectJavaScript(commandToScript(cmd));
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      flyTo: (center, zoom) => send({ type: 'flyTo', center, zoom }),
      zoomBy: (delta) => send({ type: 'zoomBy', delta }),
      reload: () => {
        setReady(false);
        setReloadKey((k) => k + 1);
      },
    }),
    [send],
  );

  // Theme change → switch map style.
  useEffect(() => {
    if (!ready || loadedStyle.current === styleUrl) return;
    loadedStyle.current = styleUrl;
    send({ type: 'setStyle', styleUrl });
  }, [ready, styleUrl, send]);

  useEffect(() => {
    if (ready) send({ type: 'setUserLocation', location: userLocation });
  }, [ready, userLocation, send]);

  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      const event = parseMapEvent(e.nativeEvent.data);
      if (!event) return;
      if (event.type === 'ready') {
        setReady(true);
        onReady?.();
      } else if (event.type === 'camera') onCameraChange?.(event.center, event.zoom);
      else onError?.(event);
    },
    [onReady, onError, onCameraChange],
  );

  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: background }]}>
      <RefWebView
        key={reloadKey}
        ref={webRef}
        source={{ html, baseUrl: 'https://gezgin.app/' }}
        originWhitelist={['https://*']}
        onMessage={onMessage}
        javaScriptEnabled
        domStorageEnabled
        setSupportMultipleWindows={false}
        allowFileAccess={false}
        applicationNameForUserAgent={MAP_USER_AGENT_SUFFIX}
        bounces={false}
        overScrollMode="never"
        scrollEnabled={false}
        style={{ backgroundColor: background }}
        onError={() => onError?.({ type: 'error', code: 'library', message: 'webview load error' })}
        onContentProcessDidTerminate={() => setReloadKey((k) => k + 1)}
        onRenderProcessGone={() => setReloadKey((k) => k + 1)}
      />
    </View>
  );
}
