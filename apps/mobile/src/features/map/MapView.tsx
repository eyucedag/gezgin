import { useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ComponentType, type Ref } from 'react';
import { StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent, type WebViewProps } from 'react-native-webview';
import { commandToScript, parseMapEvent, type MapCommand, type MapDensityPoint, type MapEvent, type MapFriend, type MapPlacePoint, type MapRoute, type UserLocation } from './bridge';
import { MAP_USER_AGENT_SUFFIX } from './config';
import { buildMapHtml } from './mapHtml';
import { buildMarkerImages } from './markers';
import { readPackageFile } from '../offline/packages';
import { OFFLINE_PATH } from '../offline/tiles';

/**
 * react-native-webview's cross-platform typing declares a FunctionComponent without `ref`,
 * while the platform implementations forward a ref exposing `injectJavaScript`.
 */
interface WebViewImperative {
  injectJavaScript: (script: string) => void;
}
const NO_FRIENDS: MapFriend[] = [];
const NO_DENSITY: MapDensityPoint[] = [];
const RefWebView = WebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewImperative> }>;

export interface MapViewHandle {
  flyTo: (center: [number, number], zoom: number) => void;
  zoomBy: (delta: number) => void;
  resetNorth: () => void;
  fitBounds: (bounds: [number, number, number, number], padding?: number) => void;
  reload: () => void;
}

const NO_HIGHLIGHTS: { id: string; lng: number; lat: number }[] = [];

export interface MapViewProps {
  ref?: Ref<MapViewHandle>;
  styleUrl: string;
  initialCenter: [number, number];
  initialZoom: number;
  background: string;
  userDotColor: string;
  clusterColor: string;
  /** colour of the temporary search pin (defaults to clusterColor) */
  pinColor?: string;
  /** colour of the light-bulb badge on today's picks (default: cluster colour) */
  pickColor?: string;
  /** temporary pin (a searched location) */
  pin?: { lng: number; lat: number } | null;
  /** places to ring on the map (today's picks) */
  highlights?: { id: string; lng: number; lat: number }[];
  language: string;
  userLocation: UserLocation | null;
  /** compass heading (degrees clockwise from north) drawn as a cone on the location dot */
  userHeading?: number | null;
  places: MapPlacePoint[];
  /** zoomed-out heat layer cells (empty when single places are shown) */
  density?: MapDensityPoint[];
  /** offline package (route id) to read the whole map from; fixed for the life of the view */
  offlineRouteId?: string | null;
  /** people sharing their location with me */
  friends?: MapFriend[];
  /** planned route (and recorded track) to draw */
  route?: MapRoute | null;
  longPressEnabled: boolean;
  onReady?: () => void;
  onError?: (event: Extract<MapEvent, { type: 'error' }>) => void;
  onCameraChange?: (camera: { center: [number, number]; zoom: number; bearing: number; bounds: [number, number, number, number] }) => void;
  onPlacePress?: (id: string) => void;
  onFriendPress?: (username: string) => void;
  onLongPress?: (lngLat: [number, number]) => void;
}

/** Map rendered by MapLibre GL JS inside a WebView (interim renderer, see config.ts). */
export function MapView({
  ref,
  styleUrl,
  initialCenter,
  initialZoom,
  background,
  userDotColor,
  clusterColor,
  pinColor,
  pickColor,
  pin = null,
  highlights = NO_HIGHLIGHTS,
  language,
  userLocation,
  userHeading = null,
  places,
  density = NO_DENSITY,
  route = null,
  friends = NO_FRIENDS,
  offlineRouteId = null,
  longPressEnabled,
  onReady,
  onError,
  onCameraChange,
  onPlacePress,
  onFriendPress,
  onLongPress,
}: MapViewProps) {
  const webRef = useRef<WebViewImperative>(null);
  const [ready, setReady] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // The page is built once per (re)load; later changes go through commands so the map is not reset.
  const [initial] = useState(() => ({ styleUrl, initialCenter, initialZoom, background, userDotColor, clusterColor, pinColor: pinColor ?? clusterColor, pickColor: pickColor ?? clusterColor, language, offlineRouteId }));
  const html = useMemo(
    () =>
      buildMapHtml({
        styleUrl: initial.offlineRouteId ? 'gzoff://style.json' : initial.styleUrl,
        offline: !!initial.offlineRouteId,
        center: initial.initialCenter,
        zoom: initial.initialZoom,
        background: initial.background,
        userDotColor: initial.userDotColor,
        language: initial.language,
        clusterColor: initial.clusterColor,
        pinColor: initial.pinColor,
        pickColor: initial.pickColor,
        markers: buildMarkerImages(),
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
      resetNorth: () => send({ type: 'resetNorth' }),
      fitBounds: (bounds, padding = 48) => send({ type: 'fitBounds', bounds, padding }),
      reload: () => {
        setReady(false);
        setReloadKey((k) => k + 1);
      },
    }),
    [send],
  );

  useEffect(() => {
    if (ready) send({ type: 'setUserLocation', location: userLocation });
  }, [ready, userLocation, send]);
  useEffect(() => {
    if (ready) send({ type: 'setUserHeading', heading: userHeading });
  }, [ready, userHeading, send]);

  useEffect(() => {
    if (ready) send({ type: 'setPlaces', places });
  }, [ready, places, send]);
  useEffect(() => {
    if (ready) send({ type: 'setDensity', points: density });
  }, [ready, density, send]);

  useEffect(() => {
    if (ready) send({ type: 'setFriends', friends });
  }, [ready, friends, send]);
  const pinLng = pin?.lng;
  const pinLat = pin?.lat;
  useEffect(() => {
    if (ready) send({ type: 'setPin', pin: pinLng !== undefined && pinLat !== undefined ? { lng: pinLng, lat: pinLat } : null });
  }, [ready, pinLng, pinLat, send]);

  useEffect(() => {
    if (ready) send({ type: 'setHighlights', points: highlights });
  }, [ready, highlights, send]);

  useEffect(() => {
    if (ready) send({ type: 'setRoute', route });
  }, [ready, route, send]);


  useEffect(() => {
    if (ready) send({ type: 'setLongPress', enabled: longPressEnabled });
  }, [ready, longPressEnabled, send]);

  const onMessage = useCallback(
    (e: WebViewMessageEvent) => {
      const event = parseMapEvent(e.nativeEvent.data);
      if (!event) return;
      if (event.type === 'ready') {
        setReady(true);
        onReady?.();
      } else if (event.type === 'camera') onCameraChange?.({ center: event.center, zoom: event.zoom, bearing: event.bearing ?? 0, bounds: event.bounds });
      else if (event.type === 'placePress') onPlacePress?.(event.id);
      else if (event.type === 'friendPress') onFriendPress?.(event.username);
      else if (event.type === 'longPress') onLongPress?.(event.lngLat);
      else if (event.type === 'offlineRequest') {
        const routeId = initial.offlineRouteId;
        const ok = routeId && OFFLINE_PATH.test(event.path);
        void (ok ? readPackageFile(routeId, event.path) : Promise.resolve(null))
          .catch(() => null)
          .then((data) => send({ type: 'offlineResponse', id: event.id, data }));
      }
      else onError?.(event);
    },
    [onReady, onError, onCameraChange, onPlacePress, onFriendPress, onLongPress, initial.offlineRouteId, send],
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
        // iOS: no text selection / link preview gestures — they cancel the map's long press.
        // (Do NOT pass `dataDetectorTypes` as a string: Android forwards it raw to a native prop that
        // expects an array and crashes — happened 2026-12-01.)
        textInteractionEnabled={false}
        allowsLinkPreview={false}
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
