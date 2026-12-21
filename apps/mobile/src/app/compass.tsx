import { Screen } from '../components/ui';
import { LocationGate } from '../features/tools/LocationGate';
import { Compass } from '../features/tools/SensorCards';
import { SensorHelp } from '../features/tools/SensorHelp';

export default function CompassScreen() {
  return (
    <Screen>
      <LocationGate>
        <Compass />
        <SensorHelp kind="compass" />
      </LocationGate>
    </Screen>
  );
}
