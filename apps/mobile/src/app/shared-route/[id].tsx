import { ROUTE_STOP_TYPES } from "@gezgin/shared";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useRef } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import {
  Button,
  ErrorState,
  InlineMessage,
  LoadingState,
  Screen,
  Text,
} from "../../components/ui";
import { useAuthStore } from "../../features/auth/authStore";
import { MapView, type MapViewHandle } from "../../features/map/MapView";
import { MAP_STYLE_URL } from "../../features/map/config";
import { useConversationDetail, useMessage } from "../../features/messages/api";
import { useRoute } from "../../features/routes/api";
import { boundsOf, toMapRoute } from "../../features/routes/routeGeo";
import { errorKey } from "../../lib/errors";
import { useTheme } from "../../theme";
import { modesLabel, modesOf } from "../../features/routes/modes";

const known = (list: readonly string[], v: string) => list.includes(v);

/** A route sent in a chat: the read-only copy stored in the message (map, stops, distances). */
export default function SharedRoute() {
  const t = useTheme();
  const { t: tr, i18n } = useTranslation();
  const { id } = useLocalSearchParams<{ id: string }>();
  const me = useAuthStore((s) => s.session?.user.id);
  const message = useMessage(id);
  const m = message.data;
  const detail = useConversationDetail(m?.conversation_id);
  // The live route opens only for its owner and accepted members (RLS returns nothing to anyone else).
  const live = useRoute(m?.route_id ?? undefined);
  const mapRef = useRef<MapViewHandle>(null);
  const stops = useMemo(() => m?.route_snapshot?.stops ?? [], [m]);
  const mapRoute = useMemo(() => toMapRoute(stops), [stops]);
  const locale = i18n.language === "tr" ? "tr-TR" : i18n.language;

  if (message.isPending) return <LoadingState />;
  if (message.isError)
    return (
      <ErrorState
        messageKey={errorKey(message.error)}
        onRetry={() => void message.refetch()}
      />
    );
  const snap = m?.route_snapshot;
  if (!m || !snap || m.deleted_at)
    return (
      <Screen>
        <InlineMessage tone="secondary" text={tr("sharedRoute.gone")} />
      </Screen>
    );
  const fmtDate = new Intl.DateTimeFormat(locale, { dateStyle: "medium" });
  const bounds = boundsOf(stops);
  const dates = [snap.starts_on, snap.ends_on]
    .filter((d): d is string => !!d)
    .map((d) => fmtDate.format(new Date(`${d}T12:00:00`)));
  const sentOn = fmtDate.format(new Date(m.created_at));
  const mine = m.sender_id === me;

  return (
    <Screen>
      <Text variant="heading">{snap.title}</Text>
      <Text tone="secondary">
        {mine
          ? tr("sharedRoute.noteMine", { date: sentOn })
          : tr("sharedRoute.note", {
              name: detail.data?.other_name ?? "",
              date: sentOn,
            })}
      </Text>
      {stops.length > 0 ? (
        <View
          style={{
            height: 260,
            borderRadius: t.radius.card,
            overflow: "hidden",
            borderWidth: 1,
            borderColor: t.colors.border,
          }}
        >
          <MapView
            ref={mapRef}
            styleUrl={MAP_STYLE_URL}
            initialCenter={stops[0] ? [stops[0].lng, stops[0].lat] : [35, 39]}
            initialZoom={10}
            background={t.colors.background}
            userDotColor={t.colors.info}
            clusterColor={t.colors.primary}
            language={i18n.language}
            userLocation={null}
            places={[]}
            route={mapRoute}
            longPressEnabled={false}
            onReady={() => {
              if (bounds) mapRef.current?.fitBounds(bounds, 40);
            }}
          />
        </View>
      ) : null}
      <Text tone="secondary">
        {[
          modesOf(snap).length > 0 ? modesLabel(modesOf(snap), tr) : null,
          dates.join(" – "),
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>
      <View style={{ gap: t.spacing.xs }}>
        <Text variant="heading">{tr("routes.stops")}</Text>
        {stops.length === 0 ? (
          <Text tone="secondary">{tr("routes.noStops")}</Text>
        ) : null}
        {stops.map((s, i) => (
          <View
            key={`${i}:${s.name}`}
            style={{
              flexDirection: "row",
              gap: t.spacing.sm,
              paddingVertical: t.spacing.xxs,
            }}
          >
            <Text variant="bodyStrong" style={{ width: 24 }}>
              {i + 1}
            </Text>
            <View style={{ flex: 1 }}>
              <Text variant="bodyStrong">{s.name}</Text>
              <Text variant="caption" tone="secondary">
                {[
                  known(ROUTE_STOP_TYPES, s.stop_type)
                    ? tr(`routes.stopTypes.${s.stop_type}`)
                    : null,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </Text>
            </View>
          </View>
        ))}
        {stops.length > 1 ? (
          <Text variant="caption" tone="secondary">
            {tr("routes.straightLineNote")}
          </Text>
        ) : null}
      </View>
      {live.data ? (
        <Button
          label={tr("sharedRoute.openLive")}
          variant="secondary"
          onPress={() =>
            router.push({
              pathname: "/route/[id]",
              params: { id: live.data?.id ?? "" },
            })
          }
        />
      ) : null}
    </Screen>
  );
}
