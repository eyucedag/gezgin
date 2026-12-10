import { GuestPrompt } from "../../features/auth/GuestPrompt";
import { useIsGuest } from "../../features/auth/authStore";
import { ModeIcon } from "../../features/routes/ModeIcon";
import { router } from "expo-router";
import { Navigation, Route } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { useMemo } from "react";
import { Alert, FlatList, Pressable, View } from "react-native";
import {
  Button,
  EmptyState,
  ErrorState,
  LoadingState,
  SectionTitle,
  Text,
  useRefreshControl,
  cardShadow,
  READABLE,
  Hero,
} from "../../components/ui";
import { useActiveRouteIds } from "../../features/routes/live";
import { requireSupabase } from "../../lib/supabase";
import { useDeleteRoute, useMyRoutes } from "../../features/routes/api";
import { useLeaveRoute } from "../../features/routes/members";
import { sortRoutesByDate } from "../../features/routes/sortByDate";
import { RouteInvites } from "../../features/routes/RouteInvites";
import { useAuthStore } from "../../features/auth/authStore";
import { useJourneys } from "../../features/journeys/store";
import { emptyDraft, useRouteDraft } from "../../features/routes/draftStore";
import { errorKey } from "../../lib/errors";
import { useTheme } from "../../theme";
import { modesLabel, modesOf } from "../../features/routes/modes";

export default function RoutesTab() {
  const guest = useIsGuest();
  if (guest) return <GuestPrompt />;
  return <RoutesTabSigned />;
}

function RoutesTabSigned() {
  const t = useTheme();
  const refreshControl = useRefreshControl();
  const { t: tr } = useTranslation();
  const routes = useMyRoutes();
  const del = useDeleteRoute();
  const leave = useLeaveRoute();
  const activeIds = useActiveRouteIds();
  const activeKey = [...activeIds].sort().join(",");
  const sorted = useMemo(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const all = sortRoutesByDate(routes.data ?? [], today);
    const act = new Set(activeKey ? activeKey.split(",") : []);
    // Routes someone is travelling now come first, under "Aktif rotalar".
    return [
      ...all.filter((r) => act.has(r.id)),
      ...all.filter((r) => !act.has(r.id)),
    ];
  }, [routes.data, activeKey]);
  const isActive = (id: string) => activeIds.has(id);
  const fmtDate = useMemo(
    () =>
      new Intl.DateTimeFormat("tr-TR", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    [],
  );
  const confirmDelete = (id: string, title: string) =>
    Alert.alert(tr("routes.deleteConfirm"), title, [
      { text: tr("common.cancel"), style: "cancel" },
      {
        text: tr("routes.delete"),
        style: "destructive",
        onPress: () => del.mutate(id),
      },
    ]);
  // The owner leaving: hand the route to an accepted member (on the route page) or delete it.
  const ownerLeave = async (id: string, title: string) => {
    const { data } = await requireSupabase().rpc("route_people", {
      p_route: id,
    });
    const shared = (data ?? []).some((p) => p.role === "accepted");
    Alert.alert(
      tr("routes.ownerLeaveTitle"),
      `${title}\n\n${tr(shared ? "routes.ownerLeaveBody" : "routes.ownerLeaveBodyAlone")}`,
      [
        { text: tr("common.cancel"), style: "cancel" },
        ...(shared
          ? [
              {
                text: tr("routes.transferOwner"),
                onPress: () =>
                  router.push({ pathname: "/route/[id]", params: { id } }),
              },
            ]
          : []),
        {
          text: tr("routes.delete"),
          style: "destructive" as const,
          onPress: () => confirmDelete(id, title),
        },
      ],
    );
  };
  const confirmLeave = (id: string, title: string) =>
    Alert.alert(
      tr("routes.removeForMeTitle"),
      `${title}\n\n${tr("routes.people.leaveBody")}`,
      [
        { text: tr("common.cancel"), style: "cancel" },
        {
          text: tr("routes.removeForMe"),
          style: "destructive",
          onPress: () => leave.mutate(id),
        },
      ],
    );
  const me = useAuthStore((s) => s.session?.user.id);
  const start = useRouteDraft((s) => s.start);
  const active = useJourneys((s) => s.active);
  const newRoute = () => {
    start(emptyDraft());
    router.push("/route-edit");
  };
  if (routes.isPending) return <LoadingState />;
  if (routes.isError)
    return (
      <ErrorState
        messageKey={errorKey(routes.error)}
        onRetry={() => void routes.refetch()}
      />
    );
  return (
    <View style={{ flex: 1, backgroundColor: t.colors.background }}>
      <Hero
        title={tr("hero.routesTitle")}
        subtitle={tr("hero.routesSub", { count: routes.data.length })}
      />
      <FlatList
        refreshControl={refreshControl}
        style={{ flex: 1 }}
        contentContainerStyle={[
          { padding: t.spacing.md, gap: t.spacing.sm },
          READABLE,
        ]}
        data={sorted}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={
          <View style={{ gap: t.spacing.sm }}>
            {active ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push("/journey")}
                style={{
                  padding: t.spacing.md,
                  borderRadius: t.radius.card,
                  backgroundColor: t.colors.primary,
                }}
              >
                <Text
                  variant="bodyStrong"
                  style={{ color: t.colors.textOnPrimary }}
                >
                  {tr(
                    active.status === "paused"
                      ? "journeys.bannerPaused"
                      : "journeys.bannerActive",
                    { name: active.routeTitle ?? tr("journeys.free") },
                  )}
                </Text>
              </Pressable>
            ) : null}
            <RouteInvites />
            <Button label={tr("routes.new")} onPress={newRoute} />
            {!active ? (
              <Button
                label={tr("journeys.startFree")}
                variant="secondary"
                onPress={() => router.push("/journey-start")}
              />
            ) : null}
            <Button
              label={tr("journeys.historyTitle")}
              variant="secondary"
              onPress={() => router.push("/journeys")}
            />
          </View>
        }
        ListEmptyComponent={
          <EmptyState
            icon={Route}
            title={tr("routes.emptyTitle")}
            body={tr("routes.emptyBody")}
          />
        }
        renderItem={({ item, index }) => (
          <View style={{ gap: t.spacing.sm }}>
            {index === 0 && isActive(item.id) ? (
              <SectionTitle
                icon={Navigation}
                title={tr("routes.activeTitle")}
                tint={1}
              />
            ) : null}
            {!isActive(item.id) &&
            index > 0 &&
            isActive(sorted[index - 1]?.id ?? "") ? (
              <SectionTitle
                icon={Route}
                title={tr("routes.allTitle")}
                tint={2}
              />
            ) : null}
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: "/route/[id]",
                  params: { id: item.id },
                })
              }
              onLongPress={() =>
                item.owner_id === me
                  ? void ownerLeave(item.id, item.title)
                  : confirmLeave(item.id, item.title)
              }
              accessibilityHint={tr(
                item.owner_id === me
                  ? "routes.longPressDelete"
                  : "routes.longPressRemove",
              )}
              style={({ pressed }) => [
                {
                  flexDirection: "row",
                  alignItems: "center",
                  gap: t.spacing.sm,
                  padding: t.spacing.md,
                  borderRadius: t.radius.card,
                  backgroundColor: t.colors.surface,
                  opacity: pressed ? 0.85 : 1,
                },
                cardShadow(t.scheme),
              ]}
            >
              <ModeIcon mode={modesOf(item)[0]} />
              <View style={{ flex: 1, gap: t.spacing.xxs }}>
                <Text variant="bodyStrong">{item.title}</Text>
                <View
                  style={{
                    flexDirection: "row",
                    flexWrap: "wrap",
                    gap: t.spacing.xs,
                  }}
                >
                  <Text variant="caption" tone="secondary">
                    {[
                      isActive(item.id) ? tr("routes.activeBadge") : null,
                      [item.starts_on, item.ends_on]
                        .filter((d): d is string => !!d)
                        .map((d) => fmtDate.format(new Date(`${d}T12:00:00`)))
                        .join(" – ") || null,
                      item.owner_id !== me ? tr("routes.people.shared") : null,
                      modesLabel(modesOf(item), tr),
                      tr("routes.stopCount", {
                        count: item.route_stops.length,
                      }),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </Text>
                </View>
              </View>
            </Pressable>
          </View>
        )}
      />
    </View>
  );
}
