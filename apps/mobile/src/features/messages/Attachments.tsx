import { Image } from "expo-image";
import { MapPin, Route } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, View } from "react-native";
import { PhotoViewer, Text } from "../../components/ui";
import { useTheme } from "../../theme";
import type { RouteSnapshot } from "./api";
import { modesLabel, modesOf } from "../routes/modes";

/** Photo inside a bubble; tap opens it full screen. `uri` is null while the signed URL loads. */
export function PhotoAttachment({
  uri,
  width,
  height,
}: {
  uri: string | null;
  width: number | null;
  height: number | null;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const [open, setOpen] = useState(false);
  const ratio =
    width && height ? Math.min(Math.max(width / height, 0.6), 1.8) : 4 / 3;
  return (
    <>
      <Pressable
        accessibilityRole="imagebutton"
        accessibilityLabel={tr("chat.photoOpen")}
        disabled={!uri}
        onPress={() => setOpen(true)}
      >
        {uri ? (
          <Image
            source={{ uri }}
            style={{
              width: 220,
              aspectRatio: ratio,
              borderRadius: t.radius.button,
            }}
            contentFit="cover"
          />
        ) : (
          <View
            style={{
              width: 220,
              aspectRatio: ratio,
              borderRadius: t.radius.button,
              backgroundColor: t.colors.surfaceMuted,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ActivityIndicator color={t.colors.primary} />
          </View>
        )}
      </Pressable>
      <PhotoViewer
        uri={open && uri ? uri : null}
        onClose={() => setOpen(false)}
      />
    </>
  );
}

/** Location card: place name or "Konum" + coordinates; tap shows it on the map. */
export function LocationAttachment({
  label,
  lng,
  lat,
  mine,
  onOpen,
}: {
  label: string | null;
  lng: number;
  lat: number;
  mine: boolean;
  onOpen: () => void;
}) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const num = new Intl.NumberFormat(
    i18n.language === "tr" ? "tr-TR" : i18n.language,
    { minimumFractionDigits: 5, maximumFractionDigits: 5 },
  );
  const fg = mine ? t.colors.textOnPrimary : t.colors.primary;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label ?? tr("chat.location")}, ${tr("chat.openOnMap")}`}
      onPress={onOpen}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: t.spacing.xs,
        minHeight: 44,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <MapPin size={22} color={fg} />
      <View style={{ flexShrink: 1 }}>
        <Text
          variant="bodyStrong"
          tone={mine ? "onPrimary" : "primary"}
          numberOfLines={2}
        >
          {label ?? tr("chat.location")}
        </Text>
        <Text variant="caption" tone={mine ? "onPrimary" : "secondary"}>
          {`${num.format(lat)}; ${num.format(lng)}`}
        </Text>
        <Text
          variant="caption"
          tone={mine ? "onPrimary" : "brand"}
          style={{ textDecorationLine: "underline" }}
        >
          {tr("chat.openOnMap")}
        </Text>
      </View>
    </Pressable>
  );
}

/** Route card: title, travel mode and stop count; tap opens the sent copy. */
export function RouteAttachment({
  snapshot,
  mine,
  onOpen,
}: {
  snapshot: RouteSnapshot;
  mine: boolean;
  onOpen: () => void;
}) {
  const t = useTheme();
  const { t: tr } = useTranslation();
  const fg = mine ? t.colors.textOnPrimary : t.colors.primary;
  const ms = modesOf(snapshot);
  const mode = ms.length > 0 ? modesLabel(ms, tr) : null;
  const meta = [mode, tr("chat.routeStops", { count: snapshot.stops.length })]
    .filter(Boolean)
    .join(" · ");
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${tr("chat.route")}: ${snapshot.title}, ${meta}, ${tr("chat.openRoute")}`}
      onPress={onOpen}
      style={({ pressed }) => ({
        flexDirection: "row",
        alignItems: "center",
        gap: t.spacing.xs,
        minHeight: 44,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <Route size={22} color={fg} />
      <View style={{ flexShrink: 1 }}>
        <Text
          variant="bodyStrong"
          tone={mine ? "onPrimary" : "primary"}
          numberOfLines={2}
        >
          {snapshot.title}
        </Text>
        <Text variant="caption" tone={mine ? "onPrimary" : "secondary"}>
          {meta}
        </Text>
        <Text
          variant="caption"
          tone={mine ? "onPrimary" : "brand"}
          style={{ textDecorationLine: "underline" }}
        >
          {tr("chat.openRoute")}
        </Text>
      </View>
    </Pressable>
  );
}
