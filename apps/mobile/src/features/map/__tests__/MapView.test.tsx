/**
 * Regression guard: props passed to the native WebView must match its native spec types on Android.
 * A string `dataDetectorTypes` crashed Expo Go on Android (native prop expects an array).
 */
import { render } from '@testing-library/react-native';
import { MapView } from '../MapView';

const captured: Record<string, unknown>[] = [];
jest.mock('react-native-webview', () => {
  const { View } = jest.requireActual('react-native');
  return {
    WebView: (props: Record<string, unknown>) => {
      captured.push(props);
      return <View />;
    },
  };
});

it('passes only native-safe props to the WebView', async () => {
  await render(
    <MapView
      styleUrl="https://tiles.openfreemap.org/styles/liberty"
      initialCenter={[35, 39]}
      initialZoom={5}
      background="#F7F5EF"
      userDotColor="#2F6690"
      clusterColor="#28483F"
      language="tr"
      userLocation={null}
      places={[]}
      longPressEnabled={false}
    />,
  );
  const props = captured.at(-1) ?? {};
  expect(props.dataDetectorTypes === undefined || Array.isArray(props.dataDetectorTypes)).toBe(true);
  for (const key of ['textInteractionEnabled', 'allowsLinkPreview', 'javaScriptEnabled', 'domStorageEnabled', 'allowFileAccess', 'scrollEnabled']) {
    if (key in props) expect(typeof props[key]).toBe('boolean');
  }
  expect(Array.isArray(props.originWhitelist)).toBe(true);
});
