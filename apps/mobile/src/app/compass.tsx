import { Screen } from '../components/ui';
import { LocationGate } from '../features/tools/LocationGate';
import { Compass } from '../features/tools/SensorCards';

export default function CompassScreen() {
  return (
    <Screen>
      <LocationGate>
        <Compass />
      </LocationGate>
    </Screen>
  );
}
