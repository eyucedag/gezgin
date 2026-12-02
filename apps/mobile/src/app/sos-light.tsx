import { Screen } from '../components/ui';
import { SosLight } from '../features/tools/SosLight';

/** Opened from the emergency screen: only the flashlight and SOS light (the full set stays under Tools). */
export default function SosLightScreen() {
  return (
    <Screen>
      <SosLight />
    </Screen>
  );
}
