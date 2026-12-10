import { Route } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import Svg, { Circle, Polyline } from "react-native-svg";
import { Text } from "../../components/ui";
import { useTheme } from "../../theme";
import { formatDuration } from "../journeys/track";
import { formatDistance } from "../places/geo";
import { linePoints, type RouteCard } from "./routeCard";
import { modesLabel, modesOf } from "../routes/modes";

const W = 300;
const H = 120;

/** The route part of a memory post: title, chosen details and the line through the stops. */
export function RouteMemoryCard({ card }: { card: RouteCard }) {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const locale = i18n.language === "tr" ? "tr-TR" : i18n.language;
  const fmt = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const date = (d: string) => fmt.format(new Date(`${d}T12:00:00`));
  const details = [
    card.starts_on || card.ends_on
      ? [card.starts_on, card.ends_on]
          .filter((d): d is string => !!d)
          .map(date)
          .join(" – ")
      : null,
    modesOf(card).length > 0 ? modesLabel(modesOf(card), tr) : null,
    card.stop_count !== undefined
      ? tr("routes.stopCount", { count: card.stop_count })
      : null,
    card.distance_m !== undefined
      ? formatDistance(card.distance_m, locale)
      : null,
    card.moving_s !== undefined
      ? formatDuration(card.moving_s, {
          h: tr("journeys.h"),
          m: tr("journeys.m"),
        })
      : null,
  ].filter(Boolean);
  const pts =
    card.line && card.line.length > 1 ? linePoints(card.line, W, H) : "";
  const ends = pts.split(" ");
  const [sx, sy] = (ends[0] ?? "0,0").split(",").map(Number);
  const [ex, ey] = (ends[ends.length - 1] ?? "0,0").split(",").map(Number);
  return (
    <View
      style={{
        gap: t.spacing.xs,
        padding: t.spacing.sm,
        borderRadius: t.radius.card,
        borderWidth: 1,
        borderColor: t.colors.border,
        backgroundColor: t.colors.surfaceMuted,
      }}
    >
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: t.spacing.xs,
        }}
      >
        <Route size={18} color={t.colors.primary} />
        <Text variant="bodyStrong" style={{ flex: 1 }} numberOfLines={2}>
          {card.title}
        </Text>
      </View>
      {details.length > 0 ? (
        <Text variant="caption" tone="secondary">
          {details.join(" · ")}
        </Text>
      ) : null}
      {pts ? (
        <Svg
          width="100%"
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          accessibilityLabel={tr("memory.lineLabel")}
        >
          <Polyline
            points={pts}
            fill="none"
            stroke={t.colors.primary}
            strokeWidth={3}
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          <Circle cx={sx} cy={sy} r={5} fill={t.colors.primary} />
          <Circle
            cx={ex}
            cy={ey}
            r={5}
            fill={t.colors.surface}
            stroke={t.colors.primary}
            strokeWidth={2}
          />
        </Svg>
      ) : null}
    </View>
  );
}
