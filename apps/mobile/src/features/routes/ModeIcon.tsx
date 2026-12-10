import {
  Bike,
  Bus,
  Car,
  Caravan,
  Footprints,
  Hand,
  Mountain,
  Shuffle,
  type LucideIcon,
} from "lucide-react-native";
import { View } from "react-native";
import { useTheme } from "../../theme";

const MODES: Record<string, [LucideIcon, number]> = {
  walking: [Footprints, 0],
  hiking: [Mountain, 0],
  bicycle: [Bike, 1],
  motorcycle: [Bike, 2],
  car: [Car, 2],
  public_transport: [Bus, 3],
  mixed: [Shuffle, 4],
  caravan: [Caravan, 3],
  hitchhiking: [Hand, 4],
};

/** Coloured circle with the travel mode icon (routes and journeys lists). */
export function ModeIcon({ mode }: { mode: string | null | undefined }) {
  const t = useTheme();
  const [Icon, tint] = MODES[mode ?? ""] ?? [Footprints, 0];
  const c = t.colors.tints[tint];
  return (
    <View
      style={{
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: c?.bg,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={20} color={c?.fg} />
    </View>
  );
}
